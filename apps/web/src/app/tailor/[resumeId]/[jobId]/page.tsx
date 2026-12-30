'use client';

import React, { useEffect, useState, useRef } from 'react';
import { Button } from '../../../../components/Button';
import { ProgressSteps, StepStatus } from '../../../../components/ProgressSteps';
import { AtsScorecard, AtsEvaluation } from '../../../../components/AtsScorecard';
import { WorkflowNav } from '../../../../components/WorkflowNav';
import { authenticatedDownload, authenticatedFetch } from '../../../../lib/api';

type WorkflowStep = {
  id: string;
  label: string;
  status: StepStatus;
  description?: string;
};

type TailoringItem = {
  id?: string;
  status?: string;
  change_type?: string;
  section_name?: string;
  entry_title?: string;
  original_text?: string;
  proposed_text?: string;
  rationale?: string;
  evidence_text?: string;
};

export default function TailorDashboard({ params }: { params: Promise<{ resumeId: string, jobId: string }> }) {
  const [resumeId, setResumeId] = useState<string | null>(null);
  const [jobId, setJobId] = useState<string | null>(null);
  const [docId, setDocId] = useState<string | null>(null);
  const [isFailed, setIsFailed] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [evaluation, setEvaluation] = useState<AtsEvaluation | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!showPreview || !docId) return;
    let active = true;
    let objectUrl: string | null = null;
    authenticatedFetch(`/api/documents/${docId}/download`)
      .then(async (response) => {
        if (!response.ok) throw new Error('Unable to load PDF preview');
        objectUrl = URL.createObjectURL(await response.blob());
        if (active) setPreviewUrl(objectUrl);
        else URL.revokeObjectURL(objectUrl);
      })
      .catch(console.error);

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      setPreviewUrl(null);
    };
  }, [showPreview, docId]);
  const [jobTitle, setJobTitle] = useState<string | null>(null);
  const [tailoringItems, setTailoringItems] = useState<TailoringItem[]>([]);
  const [planId, setPlanId] = useState<string | null>(null);
  const [savingReview, setSavingReview] = useState(false);
  const [reviewSaved, setReviewSaved] = useState(false);
  
  // Ref to prevent strict mode double-execution issues with triggering APIs
  const planCreated = useRef(false);
  const docCreated = useRef(false);

  const [steps, setSteps] = useState<WorkflowStep[]>([
    { id: 'parse', label: 'Extracting Resume Profile', status: 'pending' },
    { id: 'job', label: 'Analyzing Job Context', status: 'pending' },
    { id: 'plan', label: 'Generating Tailoring Plan', status: 'pending' },
    { id: 'compile', label: 'Compiling PDF Document', status: 'pending' },
  ]);

  const updateStep = (id: string, status: StepStatus, description?: string) => {
    setSteps(prev => prev.map(s => s.id === id ? { ...s, status, description: description || s.description } : s));
  };

  useEffect(() => {
    params.then(p => {
      setResumeId(p.resumeId);
      setJobId(p.jobId);
    });
  }, [params]);

  useEffect(() => {
    if (!resumeId || !jobId || isFailed) return;

    let isMounted = true;
    let parseRetryStarted = false;

    const poll = async () => {
      try {
        // 1. Poll Job & Resume
        updateStep('parse', 'running', 'Using Groq LLM to structure PDF');
        updateStep('job', 'running', 'Extracting key requirements');

        let isResumeReady = false;
        let isJobReady = false;

        while ((!isResumeReady || !isJobReady) && isMounted) {
          const [resumeResponse, jobResponse] = await Promise.all([
            isResumeReady ? null : authenticatedFetch(`/api/master-resumes/${resumeId}`),
            isJobReady ? null : authenticatedFetch(`/api/job-descriptions/${jobId}`),
          ]);

          if (resumeResponse) {
            const data = await resumeResponse.json();
            const profileStatus = data.canonical_profile?.status;
            if (profileStatus === 'pending' && !parseRetryStarted) {
              parseRetryStarted = true;
              authenticatedFetch(`/api/master-resumes/${resumeId}/parse`, { method: 'POST' })
                .catch((error) => console.error('Failed to retry resume parsing', error));
            }
            if (profileStatus === 'complete') {
              isResumeReady = true;
              updateStep('parse', 'complete', 'Profile extracted successfully');
            } else if (profileStatus === 'failed') {
              throw new Error('Resume parsing failed');
            }
          }

          if (jobResponse) {
            const data = await jobResponse.json();
            if (data.status === 'complete') {
              isJobReady = true;
              updateStep('job', 'complete', 'Job requirements extracted');
            } else if (data.status === 'failed') {
              throw new Error('Job analysis failed');
            }
          }

          if (!isResumeReady || !isJobReady) {
            await new Promise(r => setTimeout(r, 2000));
          }
        }

        if (!isMounted) return;

        // 2. Trigger Tailoring Plan
        if (!planCreated.current) {
          planCreated.current = true;
          updateStep('plan', 'running', 'Mapping profile to requirements');
          
          const planRes = await authenticatedFetch('/api/tailoring-plans', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              master_resume_id: resumeId,
              job_id: jobId,
              mode: 'conservative'
            })
          });
          
          if (!planRes.ok) throw new Error('Failed to start tailoring plan');
          const planData = await planRes.json();
          const planId = planData.id;
          setPlanId(planId);
          const jobRes = await authenticatedFetch(`/api/job-descriptions/${jobId}`);
          if (jobRes.ok) {
            const jobData = await jobRes.json();
            setJobTitle(jobData.extracted_data?.title || jobData.display_name || null);
          }

          // Poll Tailoring Plan
          let isPlanReady = false;
          while (!isPlanReady && isMounted) {
            const res = await authenticatedFetch(`/api/tailoring-plans/${planId}`);
            const data = await res.json();
            if (data.status === 'complete') {
              isPlanReady = true;
              setTailoringItems(Array.isArray(data.items) ? data.items : []);
              updateStep('plan', 'complete', `Generated ${data.metadata?.total_proposed || 0} tailored bullet points`);
            } else if (data.status === 'failed') {
              throw new Error('Tailoring plan generation failed');
            } else {
              await new Promise(r => setTimeout(r, 3000));
            }
          }

          if (!isMounted) return;

          // 3. Trigger Compilation
          if (!docCreated.current) {
            docCreated.current = true;
            updateStep('compile', 'running', 'Applying changes and generating PDF');
            
            const docRes = await authenticatedFetch('/api/documents/compile', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                tailoring_plan_id: planId,
                user_id: 'test_user'
              })
            });

            if (!docRes.ok) throw new Error('Failed to start document compilation');
            const docData = await docRes.json();
            const compiledId = docData.id;

            // Poll Compilation
            let isDocReady = false;
            while (!isDocReady && isMounted) {
              const res = await authenticatedFetch(`/api/documents/${compiledId}`);
              const data = await res.json();
              if (data.status === 'complete') {
                isDocReady = true;
                setDocId(compiledId);
                updateStep('compile', 'complete', 'PDF generated successfully');

                // Fetch ATS Evaluation
                try {
                  const evalRes = await authenticatedFetch(`/api/documents/${compiledId}/evaluation`);
                  if (evalRes.ok) {
                    const evalData = await evalRes.json();
                    setEvaluation(evalData);
                  }
                } catch (e) {
                  console.error('Failed to load ATS evaluation', e);
                }

              } else if (data.status === 'failed') {
                const errMsg = data.validation_results?.compilation_error || 'PDF Compilation failed';
                throw new Error(errMsg);
              } else {
                await new Promise(r => setTimeout(r, 2000));
              }
            }
          }
        }
      } catch (err: unknown) {
        if (isMounted) {
          setIsFailed(true);
          setErrorMessage(err instanceof Error ? err.message : 'An unexpected error occurred');
          // Mark all running/pending as failed
          setSteps(prev => prev.map(s => (s.status === 'pending' || s.status === 'running') ? { ...s, status: 'failed' } : s));
        }
      }
    };

    poll();

    return () => {
      isMounted = false;
    };
  }, [resumeId, jobId, isFailed]);

  const isAllComplete = steps.every(s => s.status === 'complete');

  const updateTailoringItem = (index: number, status: string) => {
    setTailoringItems((items) => items.map((item, itemIndex) => itemIndex === index ? { ...item, status } : item));
    setReviewSaved(false);
  };

  const saveReview = async () => {
    if (!planId || savingReview) return;
    const items = tailoringItems
      .filter((item) => item.id)
      .map((item) => ({
        id: item.id,
        status: item.status === 'rejected' ? 'rejected' : item.status === 'edited' ? 'edited' : 'approved',
      }));
    if (items.length === 0) return;
    setSavingReview(true);
    try {
      const response = await authenticatedFetch(`/api/tailoring-plans/${planId}/items`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items }),
      });
      if (!response.ok) throw new Error('Could not save your review.');
      setReviewSaved(true);
    } catch (error) {
      console.error(error);
      setErrorMessage('We could not save your review. Please try again.');
    } finally {
      setSavingReview(false);
    }
  };

  return (
    <div className="container workflow-page animate-fade-in">
      <WorkflowNav activeStep={isAllComplete ? 4 : 3} />
      <div className="optimization-header">
        <div>
          <span className="section-kicker">{isAllComplete ? 'Optimization complete' : 'Resume optimization'}</span>
          <h1>{isAllComplete ? 'Your Resume Is Ready' : 'Building the strongest version of your resume.'}</h1>
          {isAllComplete && jobTitle && <p className="result-target">Optimized for <strong>{jobTitle}</strong></p>}
          <p>{isAllComplete ? 'Review the changes, understand the match, and export the finished PDF.' : 'We are matching your experience to the target role and preparing a clean, ATS-friendly document.'}</p>
        </div>
        {isAllComplete && docId && (
          <Button onClick={() => authenticatedDownload(`/api/documents/${docId}/download`, 'tailored_resume.pdf').catch(console.error)}>
            Download PDF
          </Button>
        )}
      </div>

      {!isAllComplete && (
        <section className="workflow-panel optimization-panel">
          <div className="panel-heading">
            <h2>Optimization progress</h2>
            <p>Keep this page open while CareerCompiler prepares your document.</p>
          </div>
          <ProgressSteps steps={steps} />
        </section>
      )}

      {isFailed && (
        <div className="inline-error" role="alert">
          <strong>Optimization stopped:</strong> {errorMessage}
        </div>
      )}

      {/* Action Buttons & PDF Downloads */}
      {isAllComplete && (
        <div className="results-layout animate-fade-in">
          <div className="results-primary">
            {tailoringItems.length > 0 && (
              <section className="change-review" aria-labelledby="changes-title">
                <div className="change-review-header">
                  <div>
                    <span className="section-kicker">Suggested improvements</span>
                    <h2 id="changes-title">What changed</h2>
                    <p>Review each grounded change before using the finished resume.</p>
                  </div>
                  <span>{tailoringItems.length} change{tailoringItems.length === 1 ? '' : 's'}</span>
                </div>
                <div className="change-list">
                  {tailoringItems.map((item, index) => (
                    <article className="change-item" key={item.id || index}>
                      <div className="change-meta">
                        <span>{item.section_name || 'Resume'}</span>
                        {item.entry_title && <strong>{item.entry_title}</strong>}
                        <span className={`change-review-status ${item.status || 'suggested'}`}>{item.status === 'rejected' ? 'Rejected' : item.status === 'approved' ? 'Approved' : 'Suggested'}</span>
                      </div>
                      <div className="change-comparison">
                        <div>
                          <span>Original</span>
                          <p>{item.original_text || 'No original text provided.'}</p>
                        </div>
                        <div>
                          <span>Optimized</span>
                          <p>{item.proposed_text || 'No proposed text provided.'}</p>
                        </div>
                      </div>
                      {item.rationale && <p className="change-rationale"><strong>Why:</strong> {item.rationale}</p>}
                      <div className="change-review-actions">
                        <button type="button" className={item.status === 'approved' ? 'is-active' : ''} onClick={() => updateTailoringItem(index, 'approved')}>Approve</button>
                        <button type="button" className={item.status === 'rejected' ? 'is-active is-rejected' : ''} onClick={() => updateTailoringItem(index, 'rejected')}>Reject</button>
                      </div>
                    </article>
                  ))}
                </div>
                <div className="change-review-footer">
                  <p>Suggestions are reviewable changes. The current PDF was compiled before this review was saved.</p>
                  <Button onClick={saveReview} isLoading={savingReview} disabled={savingReview || tailoringItems.length === 0}>
                    {reviewSaved ? 'Review saved' : 'Save review'}
                  </Button>
                </div>
              </section>
            )}
            {evaluation && <AtsScorecard evaluation={evaluation} />}
          </div>
          <aside className="results-actions">
            <h2>Next steps</h2>
            <p>Review the PDF and keep tailoring from the same master resume.</p>
            {docId && (
              <Button variant="secondary" onClick={() => setShowPreview(!showPreview)}>
                {showPreview ? 'Hide PDF preview' : 'Preview PDF'}
              </Button>
            )}
            {resumeId && <a href={`/jobs/${resumeId}`}><Button variant="outline">Tailor for another job</Button></a>}
            <a href="/resumes"><Button variant="outline">Open my workspace</Button></a>
          </aside>

          {/* Embedded PDF Preview */}
          {showPreview && docId && (
            <div className="pdf-preview-panel">
              <iframe src={previewUrl || undefined} title="Tailored Resume Preview" />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
