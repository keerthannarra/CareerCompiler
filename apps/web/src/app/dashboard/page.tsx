'use client';

import React, { useEffect, useState } from 'react';
import { Button } from '../../components/Button';

type MasterResume = {
  id: string;
  display_name: string;
  created_at: string;
  profile_status: string;
};

type Document = {
  id: string;
  job_title: string;
  master_resume_title: string;
  status: string;
  created_at: string;
  ats_score: number | null;
  has_pdf: boolean;
};

export default function DashboardPage() {
  const [masters, setMasters] = useState<MasterResume[]>([]);
  const [documents, setDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch('/api/master-resumes'),
      fetch('/api/documents'),
    ]).then(async ([mastersResponse, documentsResponse]) => {
      if (mastersResponse.ok) setMasters(await mastersResponse.json());
      if (documentsResponse.ok) setDocuments(await documentsResponse.json());
    }).catch((error) => console.error('Failed to load dashboard', error))
      .finally(() => setLoading(false));
  }, []);

  const recentDocuments = [...documents]
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .slice(0, 5);

  const readyCount = documents.filter((document) => document.has_pdf).length;

  return (
    <div className="dashboard-content">
      <header className="dashboard-heading">
        <div>
          <span className="section-kicker">Dashboard</span>
          <h1>Welcome to CareerCompiler</h1>
          <p>Optimize a resume for a specific role, review the match, and export a polished PDF.</p>
        </div>
        <a href="/"><Button>Optimize resume</Button></a>
      </header>

      {loading ? (
        <section className="dashboard-loading" aria-label="Loading dashboard">
          <div className="loading-line wide" />
          <div className="loading-line" />
          <div className="loading-line" />
        </section>
      ) : documents.length === 0 ? (
        <section className="dashboard-empty">
          <div className="empty-icon" aria-hidden="true">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
              <line x1="12" y1="11" x2="12" y2="17" />
              <line x1="9" y1="14" x2="15" y2="14" />
            </svg>
          </div>
          <h2>Optimize your first resume</h2>
          <p>Start with your master resume, then add a job description to create your first tailored application.</p>
          <a href="/"><Button>Upload a resume</Button></a>
          <span>PDF resume · 3 simple steps · ATS-ready output</span>
        </section>
      ) : (
        <section className="dashboard-recent">
          <div className="section-heading">
            <div>
              <h2>Recent optimization activity</h2>
              <p>Your latest tailored applications and export status.</p>
            </div>
            <a href="/resumes">View all</a>
          </div>

          <div className="activity-table" role="table" aria-label="Recent optimization activity">
            <div className="activity-row activity-header" role="row">
              <span role="columnheader">Application</span>
              <span role="columnheader">Master resume</span>
              <span role="columnheader">Match</span>
              <span role="columnheader">Status</span>
              <span role="columnheader" />
            </div>
            {recentDocuments.map((document) => (
              <div className="activity-row" role="row" key={document.id}>
                <div role="cell">
                  <strong>{document.job_title || 'Target role'}</strong>
                  <small>{new Date(document.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}</small>
                </div>
                <span role="cell">{document.master_resume_title}</span>
                <span role="cell">{document.ats_score === null ? '—' : `${document.ats_score}%`}</span>
                <span role="cell"><span className={`status-pill ${document.status}`}>{document.status}</span></span>
                <span role="cell" className="activity-action">
                  {document.has_pdf && <a href={`/api/documents/${document.id}/download`} download>Download</a>}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {!loading && (
        <div className="dashboard-overview">
          <div>
            <span>Master resumes</span>
            <strong>{masters.length}</strong>
            <a href="/resumes">Manage resumes</a>
          </div>
          <div>
            <span>Tailored applications</span>
            <strong>{documents.length}</strong>
            <a href="/resumes">View history</a>
          </div>
          <div>
            <span>Ready to export</span>
            <strong>{readyCount}</strong>
            <span>Completed PDF documents</span>
          </div>
        </div>
      )}
    </div>
  );
}
