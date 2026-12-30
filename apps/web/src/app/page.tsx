'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Dropzone } from '../components/Dropzone';
import { Button } from '../components/Button';
import { WorkflowNav } from '../components/WorkflowNav';
import { AppShell } from '../components/AppShell';
import { AuthGuard } from '../components/AuthGuard';
import { authenticatedFetch } from '../lib/api';

type MasterResume = {
  id: string;
  display_name: string;
  profile_status: string;
};

function Home() {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [jobText, setJobText] = useState('');
  const [targetRole, setTargetRole] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resumeError, setResumeError] = useState<string | null>(null);
  const [jobError, setJobError] = useState<string | null>(null);
  const [existingResumes, setExistingResumes] = useState<MasterResume[]>([]);
  const [selectedResumeId, setSelectedResumeId] = useState<string | null>(null);
  const [resumeMode, setResumeMode] = useState<'upload' | 'existing'>('upload');
  const [loadingResumes, setLoadingResumes] = useState(true);

  useEffect(() => {
    authenticatedFetch('/api/master-resumes')
      .then(async (response) => {
        if (!response.ok) throw new Error('Unable to load saved resumes.');
        const resumes: MasterResume[] = await response.json();
        setExistingResumes(resumes);
        if (resumes.length > 0) setResumeMode('existing');
      })
      .catch((error) => console.error(error))
      .finally(() => setLoadingResumes(false));
  }, []);

  const validateFile = (candidate: File) => {
    if (!candidate.name.toLowerCase().endsWith('.pdf')) {
      setResumeError('Choose a PDF resume.');
      return false;
    }

    if (candidate.size > 50 * 1024 * 1024) {
      setResumeError('This resume exceeds the 50 MB limit.');
      return false;
    }
    setResumeError(null);
    setFile(candidate);
    return true;
  };

  const handleOptimize = async () => {
    setError(null);
    setResumeError(resumeMode === 'existing'
      ? (selectedResumeId ? null : 'Select a saved resume to continue.')
      : (file ? null : 'Add a resume to continue.'));
    setJobError(jobText.trim() ? null : 'Paste a job description to continue.');
    if (resumeMode === 'upload' && !file) return;
    if (resumeMode === 'existing' && !selectedResumeId) {
      setResumeError('Select a saved resume to continue.');
      return;
    }
    if (!targetRole.trim()) {
      setError('Enter the target role to continue.');
      return;
    }
    if (!jobText.trim() || isSubmitting) return;
    if (resumeMode === 'upload' && file && !validateFile(file)) return;

    setIsSubmitting(true);
    setIsUploading(true);
    setError(null);

    try {
      let resumeId = selectedResumeId;
      if (resumeMode === 'upload' && file) {
        const formData = new FormData();
        formData.append('pdf_file', file);
        formData.append('display_name', file.name);

        const resumeResponse = await authenticatedFetch('/api/master-resumes', {
          method: 'POST',
          body: formData,
        });

        if (!resumeResponse.ok) {
          let message = `Resume upload failed (${resumeResponse.status})`;
          try {
            const details = await resumeResponse.json();
            if (details.detail) message = details.detail;
          } catch {}
          throw new Error(message);
        }

        const resume = await resumeResponse.json();
        resumeId = resume.id;
      }

      if (!resumeId) throw new Error('Select or upload a resume.');

      const jobResponse = await authenticatedFetch('/api/job-descriptions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ raw_text: jobText, display_name: targetRole.trim() }),
      });
      if (!jobResponse.ok) throw new Error('Could not save the job description.');

      const job = await jobResponse.json();
      router.push(`/tailor/${resumeId}/${job.id}`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not start optimization.');
      setIsSubmitting(false);
      setIsUploading(false);
    }
  };

  return (
    <>
      <header className="public-navbar">
        <nav aria-label="Primary navigation">
          <Link href="/" className="public-navbar-brand" aria-label="CareerCompiler home">
            <span className="public-navbar-mark" aria-hidden="true">CC</span>
            <span>Career<span>Compiler</span></span>
          </Link>
          <div className="public-navbar-links">
            <Link href="/dashboard">Home</Link>
            <Link href="/resumes">Resumes</Link>
            <Link href="/resumes/history">History</Link>
            <Link href="/docs">Documentation</Link>
          </div>
          <Link href="/dashboard" className="public-navbar-action">Open workspace</Link>
        </nav>
      </header>
      <main className="container workflow-page">
        <WorkflowNav activeStep={1} />
        <div className="workspace-shell">
        <section className="workflow-intro">
          <span className="section-kicker">Resume optimization</span>
          <h1>Optimize for the role you want.</h1>
          <p>Add your source resume and the target job. We will handle the matching and produce a reviewable, ATS-friendly result.</p>
        </section>

        <div className="workspace-form">
          <section className="workspace-section">
            <div className="workspace-section-heading">
              <span>1</span>
              <div>
                <h2>Resume</h2>
                <p>Use the most complete version of your resume.</p>
              </div>
            </div>
            {existingResumes.length > 0 && (
              <div className="resume-source-tabs" role="tablist" aria-label="Resume source">
                <button type="button" role="tab" aria-selected={resumeMode === 'existing'} className={resumeMode === 'existing' ? 'is-active' : ''} onClick={() => setResumeMode('existing')} disabled={isSubmitting}>Saved resume</button>
                <button type="button" role="tab" aria-selected={resumeMode === 'upload'} className={resumeMode === 'upload' ? 'is-active' : ''} onClick={() => setResumeMode('upload')} disabled={isSubmitting}>Upload new</button>
              </div>
            )}

            {resumeMode === 'existing' ? (
              loadingResumes ? (
                <div className="resume-source-loading">Loading saved resumes…</div>
              ) : (
                <div className="resume-source-list">
                  {existingResumes.map((resume) => (
                    <button type="button" key={resume.id} className={selectedResumeId === resume.id ? 'is-selected' : ''} onClick={() => { setSelectedResumeId(resume.id); setResumeError(null); }} disabled={isSubmitting}>
                      <span className="resume-source-icon">PDF</span>
                      <span><strong>{resume.display_name}</strong><small>{resume.profile_status}</small></span>
                      <span aria-hidden="true">{selectedResumeId === resume.id ? '✓' : ''}</span>
                    </button>
                  ))}
                </div>
              )
            ) : file ? (
              <div className="resume-file" aria-live="polite">
                <div className="resume-file-icon" aria-hidden="true">PDF</div>
                <div>
                  <strong>{file.name}</strong>
                  <span>{(file.size / 1024 / 1024).toFixed(2)} MB · Ready</span>
                </div>
                <div className="resume-file-actions">
                  <button type="button" onClick={() => document.getElementById('resume-replace')?.click()} disabled={isSubmitting}>Replace</button>
                  <button type="button" onClick={() => setFile(null)} disabled={isSubmitting}>Remove</button>
                </div>
              </div>
            ) : (
              <Dropzone onFileAccepted={validateFile} isLoading={isUploading} error={resumeError} />
            )}
            <input id="resume-replace" aria-label="Replace master resume" className="visually-hidden" type="file" accept="application/pdf" onChange={(event) => event.target.files?.[0] && validateFile(event.target.files[0])} disabled={isSubmitting} />
            {resumeError && <div className="inline-error" role="alert">{resumeError}</div>}
          </section>

          <section className="workspace-section">
            <div className="workspace-section-heading">
              <span>2</span>
              <div>
                <h2>Job Description</h2>
                <p>Paste the complete posting for the role you are targeting.</p>
              </div>
            </div>
            <label className="field-label" htmlFor="target-role">Target role</label>
            <input
              id="target-role"
              className="target-role-input"
              placeholder="e.g. Senior Software Engineer"
              value={targetRole}
              onChange={(event) => setTargetRole(event.target.value)}
              disabled={isSubmitting}
            />
            <label className="visually-hidden" htmlFor="job-description">Job Description</label>
            <textarea
              id="job-description"
              className={`job-textarea workspace-textarea ${jobError ? 'has-error' : ''}`}
              placeholder="Paste the job title, responsibilities, required skills, and preferred qualifications..."
              value={jobText}
              onChange={(event) => { setJobText(event.target.value); setJobError(null); }}
              disabled={isSubmitting}
            />
            <div className="field-meta">
              <span>{jobText.trim().length.toLocaleString()} characters</span>
              <span>Complete posting recommended</span>
            </div>
            {jobError && <div className="inline-error" role="alert">{jobError}</div>}
          </section>

          {error && <div className="inline-error" role="alert">{error}</div>}

          <div className="workspace-submit">
            <div>
              <strong>Ready when you are</strong>
              <span>{file && jobText.trim() ? 'Both inputs are complete.' : 'Add a resume and job description to continue.'}</span>
            </div>
            <Button onClick={handleOptimize} isLoading={isSubmitting} disabled={(resumeMode === 'upload' ? !file : !selectedResumeId) || !targetRole.trim() || !jobText.trim() || isSubmitting}>
              Optimize My Resume
            </Button>
          </div>
        </div>
        </div>
      </main>
    </>
  );
}

export default function ProtectedHome() {
  return (
    <AuthGuard>
      <AppShell>
        <Home />
      </AppShell>
    </AuthGuard>
  );
}
