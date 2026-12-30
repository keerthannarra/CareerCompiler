'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button } from '../../../components/Button';
import { WorkflowNav } from '../../../components/WorkflowNav';
import { authenticatedFetch } from '../../../lib/api';

export default function JobContextPage({ params }: { params: Promise<{ resumeId: string }> }) {
  const router = useRouter();
  const [jobText, setJobText] = useState('');
  const [targetRole, setTargetRole] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async () => {
    if (!targetRole.trim()) {
      setError('Enter the target role to continue.');
      return;
    }
    if (!jobText.trim()) {
      setError('Paste a job description to continue.');
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const { resumeId } = await params;
      const response = await authenticatedFetch('/api/job-descriptions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ raw_text: jobText, display_name: targetRole.trim() }),
      });
      if (!response.ok) throw new Error('Could not save the job description.');
      const job = await response.json();
      router.push(`/tailor/${resumeId}/${job.id}`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not continue.');
      setIsLoading(false);
    }
  };

  return (
    <div className="container workflow-page">
      <WorkflowNav activeStep={2} />
      <div className="workflow-layout">
        <section className="workflow-intro">
          <span className="section-kicker">Choose the role</span>
          <h1>Tell us what the employer is looking for.</h1>
          <p>Paste the complete posting so the analysis can prioritize the requirements that matter most.</p>
          <div className="guidance-block">
            <strong>For the best match</strong>
            <span>Include the title, responsibilities, required skills, and preferred qualifications.</span>
          </div>
        </section>

        <section className="workflow-panel">
          <div className="panel-heading">
            <h2>Target job description</h2>
            <p>Paste the text from the posting.</p>
          </div>
          <label className="field-label" htmlFor="target-role">Target role</label>
          <input
            id="target-role"
            className="target-role-input"
            placeholder="e.g. Senior Software Engineer"
            value={targetRole}
            onChange={(event) => setTargetRole(event.target.value)}
            disabled={isLoading}
          />
          <label className="field-label" htmlFor="job-description">Job description</label>
          <textarea
            id="job-description"
            className="job-textarea"
            placeholder="Paste the job description here..."
            value={jobText}
            onChange={(event) => setJobText(event.target.value)}
            disabled={isLoading}
          />
          <div className="field-meta">
            <span>{jobText.trim() ? `${jobText.trim().length.toLocaleString()} characters` : 'No text added'}</span>
            <span>Complete posting recommended</span>
          </div>
          {error && <div className="inline-error" role="alert">{error}</div>}
          <div className="panel-actions">
            <Link href="/" className="text-button">Start over</Link>
            <Button onClick={handleSubmit} isLoading={isLoading}>Analyze & optimize</Button>
          </div>
        </section>
      </div>
    </div>
  );
}
