'use client';

import React, { useEffect, useState } from 'react';
import { authenticatedDownload, authenticatedFetch } from '../../lib/api';
import Link from 'next/link';
import { Button } from '../../components/Button';

type MasterResume = {
  id: string;
  display_name: string;
  created_at: string;
  profile_status: string;
};

type Document = {
  id: string;
  master_resume_id: string | null;
  job_id: string | null;
  job_title: string;
  master_resume_title: string;
  status: string;
  created_at: string;
  ats_score: number | null;
  has_pdf: boolean;
};

function DocumentIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <path d="M14 2v6h6M8 13h8M8 17h6" />
    </svg>
  );
}

export default function DashboardPage() {
  const [masters, setMasters] = useState<MasterResume[]>([]);
  const [documents, setDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const fetchDashboard = async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [mastersResponse, documentsResponse] = await Promise.all([
        authenticatedFetch('/api/master-resumes'),
        authenticatedFetch('/api/documents'),
      ]);
      if (!mastersResponse.ok || !documentsResponse.ok) throw new Error('Unable to load dashboard data.');
      setMasters(await mastersResponse.json());
      setDocuments(await documentsResponse.json());
    } catch (error) {
      console.error('Failed to load dashboard', error);
      setLoadError('We could not load your workspace. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchDashboard(); }, []);

  const recentDocuments = [...documents]
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .slice(0, 4);
  const readyCount = documents.filter((document) => document.has_pdf).length;
  const recentResume = [...masters].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())[0];

  return (
    <div className="dashboard-content">
      <header className="dashboard-welcome">
        <div>
          <span className="section-kicker">Your workspace</span>
          <h1>Build a stronger resume for every role.</h1>
          <p>Keep your source resumes organized, tailor a version for a target job, and export a polished PDF.</p>
        </div>
        <div className="dashboard-welcome-actions">
          <Link href="/resumes" className="dashboard-secondary-action">View resumes</Link>
          <Link href="/"><Button>Optimize resume</Button></Link>
        </div>
      </header>

      {loadError ? (
        <section className="dashboard-error" role="alert">
          <h2>Workspace unavailable</h2>
          <p>{loadError}</p>
          <Button variant="secondary" onClick={fetchDashboard}>Try again</Button>
        </section>
      ) : loading ? (
        <section className="dashboard-skeleton" aria-label="Loading workspace">
          <div className="dashboard-skeleton-hero" />
          <div className="dashboard-skeleton-grid">
            <div /><div /><div />
          </div>
          <div className="dashboard-skeleton-panel" />
        </section>
      ) : (
        <>
          <section className="dashboard-summary" aria-label="Workspace overview">
            <div className="dashboard-summary-card">
              <span className="dashboard-summary-icon"><DocumentIcon /></span>
              <span>Master resumes</span>
              <strong>{masters.length}</strong>
              <Link href="/resumes">Manage library</Link>
            </div>
            <div className="dashboard-summary-card">
              <span className="dashboard-summary-icon dashboard-summary-icon-alt">✦</span>
              <span>Tailored applications</span>
              <strong>{documents.length}</strong>
              <Link href="/resumes/history">View history</Link>
            </div>
            <div className="dashboard-summary-card">
              <span className="dashboard-summary-icon">↓</span>
              <span>Ready to export</span>
              <strong>{readyCount}</strong>
              <span className="dashboard-summary-detail">Completed PDF documents</span>
            </div>
          </section>

          <section className="dashboard-main-grid">
            <div className="dashboard-panel dashboard-quick-actions">
              <div className="dashboard-panel-heading">
                <div>
                  <h2>Quick actions</h2>
                  <p>Start from a source resume or continue a recent workflow.</p>
                </div>
              </div>
              <div className="dashboard-action-list">
                <Link href="/" className="dashboard-action-item">
                  <span className="dashboard-action-icon"><DocumentIcon /></span>
                  <div><strong>Create a tailored resume</strong><span>Upload a resume and add a target job description.</span></div>
                  <span aria-hidden="true">→</span>
                </Link>
                <Link href="/resumes" className="dashboard-action-item">
                  <span className="dashboard-action-icon dashboard-action-icon-secondary">▤</span>
                  <div><strong>Open resume library</strong><span>{masters.length === 0 ? 'Add your first source resume.' : 'Manage and select a source resume.'}</span></div>
                  <span aria-hidden="true">→</span>
                </Link>
              </div>
            </div>

            <div className="dashboard-panel dashboard-resume-focus">
              <div className="dashboard-panel-heading">
                <div>
                  <h2>Resume overview</h2>
                  <p>Your most recently added source resume.</p>
                </div>
                <Link href="/resumes">View all</Link>
              </div>
              {recentResume ? (
                <div className="dashboard-document-preview">
                  <div className="dashboard-mini-document" aria-hidden="true">
                    <div className="dashboard-mini-heading" />
                    <div className="dashboard-mini-rule" />
                    <div className="dashboard-mini-line" /><div className="dashboard-mini-line short" />
                    <div className="dashboard-mini-block" /><div className="dashboard-mini-block" />
                  </div>
                  <div>
                    <strong>{recentResume.display_name}</strong>
                    <span>PDF resume</span>
                    <span className={`status-pill ${recentResume.profile_status}`}>{recentResume.profile_status}</span>
                    <Link href={`/jobs/${recentResume.id}`}>Use for optimization</Link>
                  </div>
                </div>
              ) : (
                <div className="dashboard-mini-empty">
                  <DocumentIcon />
                  <strong>No resumes yet</strong>
                  <span>Upload a PDF to begin your first optimization.</span>
                  <Link href="/resumes">Upload resume</Link>
                </div>
              )}
            </div>
          </section>

          <section className="dashboard-panel dashboard-recent-panel">
            <div className="dashboard-panel-heading">
              <div>
                <h2>Recent optimization activity</h2>
                <p>Your latest tailored applications and export status.</p>
              </div>
              <Link href="/resumes/history">View history</Link>
            </div>
            {recentDocuments.length === 0 ? (
              <div className="dashboard-recent-empty">
                <strong>Your optimization history will appear here.</strong>
                <span>Choose a source resume and target job to create your first tailored document.</span>
                <Link href="/">Start optimizing</Link>
              </div>
            ) : (
              <div className="dashboard-activity-list">
                {recentDocuments.map((document) => (
                  <div className="dashboard-activity-row" key={document.id}>
                    <span className="dashboard-activity-icon"><DocumentIcon /></span>
                    <div className="dashboard-activity-name">
                      <strong>{document.job_title || 'Target role'}</strong>
                      <span>{document.master_resume_title}</span>
                    </div>
                    <span className="dashboard-activity-date">
                      {new Date(document.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                    </span>
                    <span className={`status-pill ${document.status}`}>{document.status}</span>
                    <div className="dashboard-activity-actions">
                      {document.has_pdf && <button type="button" onClick={() => authenticatedDownload(`/api/documents/${document.id}/download`, 'tailored_resume.pdf').catch(console.error)}>Download</button>}
                      <Link href={document.master_resume_id && document.job_id ? `/tailor/${document.master_resume_id}/${document.job_id}` : '/resumes/history'}>Open</Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
