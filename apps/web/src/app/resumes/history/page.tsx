'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Button } from '../../../components/Button';
import { authenticatedDownload, authenticatedFetch } from '../../../lib/api';

type DocumentItem = {
  id: string;
  status: string;
  created_at: string;
  master_resume_id: string | null;
  master_resume_title: string;
  job_id: string | null;
  job_title: string;
  ats_score: number | null;
  has_pdf: boolean;
};

export default function OptimizationHistoryPage() {
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [sort, setSort] = useState('newest');
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const fetchHistory = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await authenticatedFetch('/api/documents');
      if (!response.ok) throw new Error('History request failed.');
      setDocuments(await response.json());
    } catch (error) {
      console.error('Failed to load history', error);
      setError('We could not load your optimization history.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchHistory(); }, []);

  const visibleDocuments = useMemo(() => {
    const query = search.trim().toLowerCase();
    return [...documents]
      .filter((document) => {
        const matchesSearch = !query || [document.job_title, document.master_resume_title].some((value) => value?.toLowerCase().includes(query));
        return matchesSearch && (status === 'all' || document.status === status);
      })
      .sort((a, b) => {
        const difference = new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
        return sort === 'oldest' ? -difference : difference;
      });
  }, [documents, search, sort, status]);

  const deleteDocument = async (id: string) => {
    if (!confirm('Delete this optimization? This cannot be undone.')) return;
    setDeletingId(id);
    try {
      const response = await authenticatedFetch(`/api/documents/${id}`, { method: 'DELETE' });
      if (!response.ok) throw new Error('Delete failed');
      setDocuments((current) => current.filter((document) => document.id !== id));
    } catch (error) {
      console.error('Failed to delete optimization', error);
      alert('Could not delete this optimization.');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="container history-page">
      <header className="history-header">
        <div>
          <span className="section-kicker">Your workspace</span>
          <h1>Optimization History</h1>
          <p>Find, review, download, or manage previous resume optimizations.</p>
        </div>
        <Link href="/"><Button>New Optimization</Button></Link>
      </header>

      {error ? (
        <section className="history-state" role="alert"><h2>History unavailable</h2><p>{error}</p><Button variant="secondary" onClick={fetchHistory}>Try again</Button></section>
      ) : loading ? (
        <section className="history-loading" aria-label="Loading optimization history">{[1, 2, 3].map((item) => <div key={item}><span /><span /><span /></div>)}</section>
      ) : documents.length === 0 ? (
        <section className="history-state"><h2>Start your first optimization</h2><p>Upload a resume and add a target job to create your first tailored application.</p><Link href="/"><Button>New Optimization</Button></Link></section>
      ) : (
        <>
          <div className="history-controls">
            <label><span className="visually-hidden">Search optimizations</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search job or resume" /></label>
            <label><span>Status</span><select value={status} onChange={(event) => setStatus(event.target.value)}><option value="all">All statuses</option><option value="complete">Complete</option><option value="pending">Pending</option><option value="failed">Failed</option></select></label>
            <label><span>Sort</span><select value={sort} onChange={(event) => setSort(event.target.value)}><option value="newest">Newest first</option><option value="oldest">Oldest first</option></select></label>
          </div>
          {visibleDocuments.length === 0 ? (
            <section className="history-state compact"><h2>No matching optimizations</h2><p>Change your search or status filter to see more results.</p><Button variant="secondary" onClick={() => { setSearch(''); setStatus('all'); }}>Clear filters</Button></section>
          ) : (
            <section className="history-table" aria-label="Optimization history">
              <div className="history-row history-table-head" aria-hidden="true"><span>Target role</span><span>Resume</span><span>Date</span><span>Status</span><span>Match</span><span>Actions</span></div>
              {visibleDocuments.map((document) => (
                <article className="history-row" key={document.id}>
                  <div className="history-target"><strong>{document.job_title || 'Target role'}</strong><span>{document.master_resume_title}</span></div>
                  <span className="history-resume">{document.master_resume_title}</span>
                  <time dateTime={document.created_at}>{new Date(document.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}</time>
                  <span><span className={`status-pill ${document.status}`}>{document.status}</span></span>
                  <span>{document.ats_score === null ? '—' : `${document.ats_score}%`}</span>
                  <div className="history-actions">
                    {document.master_resume_id && document.job_id && <Link href={`/tailor/${document.master_resume_id}/${document.job_id}`}>Open</Link>}
                    {document.has_pdf && <button type="button" onClick={() => authenticatedDownload(`/api/documents/${document.id}/download`, 'tailored_resume.pdf').catch(console.error)}>Download</button>}
                    <button type="button" onClick={() => deleteDocument(document.id)} disabled={deletingId === document.id}>{deletingId === document.id ? 'Deleting…' : 'Delete'}</button>
                  </div>
                </article>
              ))}
            </section>
          )}
        </>
      )}
    </div>
  );
}
