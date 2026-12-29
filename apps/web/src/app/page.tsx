'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Dropzone } from '../components/Dropzone';
import { Button } from '../components/Button';
import { WorkflowNav } from '../components/WorkflowNav';

export default function Home() {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [jobText, setJobText] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resumeError, setResumeError] = useState<string | null>(null);
  const [jobError, setJobError] = useState<string | null>(null);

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
    setResumeError(file ? null : 'Add a resume to continue.');
    setJobError(jobText.trim() ? null : 'Paste a job description to continue.');
    if (!file || !jobText.trim() || isSubmitting) return;
    if (!validateFile(file)) return;

    setIsSubmitting(true);
    setIsUploading(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append('pdf_file', file);
      formData.append('display_name', file.name);

      const resumeResponse = await fetch('/api/master-resumes', {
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
      const jobResponse = await fetch('/api/job-descriptions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ raw_text: jobText, display_name: 'Target Role' }),
      });
      if (!jobResponse.ok) throw new Error('Could not save the job description.');

      const job = await jobResponse.json();
      router.push(`/tailor/${resume.id}/${job.id}`);
    } catch (err: any) {
      setError(err.message || 'Could not start optimization.');
      setIsSubmitting(false);
      setIsUploading(false);
    }
  };

  return (
    <div className="container workflow-page">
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
            {file ? (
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
            <Button onClick={handleOptimize} isLoading={isSubmitting} disabled={!file || !jobText.trim() || isSubmitting}>
              Optimize My Resume
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
