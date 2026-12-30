'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Button } from '../../components/Button';
import { Dropzone } from '../../components/Dropzone';
import { authenticatedFetch } from '../../lib/api';
import { getIdToken } from '../../lib/firebase';

type MasterResume = {
  id: string;
  display_name: string;
  created_at: string;
  profile_status: string;
};

type DocumentItem = {
  id: string;
  master_resume_id: string | null;
};

export default function ResumeManagementPage() {
  const [resumes, setResumes] = useState<MasterResume[]>([]);
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<'recent' | 'name'>('recent');

  const fetchResumes = async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [resumeResponse, documentResponse] = await Promise.all([
        authenticatedFetch('/api/master-resumes'),
        authenticatedFetch('/api/documents'),
      ]);
      if (!resumeResponse.ok || !documentResponse.ok) throw new Error('Unable to load resumes.');
      setResumes(await resumeResponse.json());
      setDocuments(await documentResponse.json());
    } catch (error) {
      console.error('Failed to load resumes', error);
      setLoadError('We could not load your resume library. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchResumes(); }, []);

  const optimizationCounts = useMemo(() => {
    return documents.reduce<Record<string, number>>((counts, document) => {
      if (document.master_resume_id) counts[document.master_resume_id] = (counts[document.master_resume_id] || 0) + 1;
      return counts;
    }, {});
  }, [documents]);

  const visibleResumes = useMemo(() => {
    const query = search.trim().toLowerCase();
    return [...resumes]
      .filter((resume) => !query || resume.display_name.toLowerCase().includes(query))
      .sort((a, b) => sort === 'name'
        ? a.display_name.localeCompare(b.display_name)
        : new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }, [resumes, search, sort]);

  const validateFile = (candidate: File) => {
    if (!candidate.name.toLowerCase().endsWith('.pdf')) {
      setUploadError('Choose a PDF resume.');
      return;
    }
    if (candidate.size > 50 * 1024 * 1024) {
      setUploadError('This resume exceeds the 50 MB limit.');
      return;
    }
    setUploadError(null);
    setFile(candidate);
  };

  const uploadResume = () => {
    if (!file || uploading) return;
    setUploading(true);
    setUploadProgress(0);
    setUploadError(null);

    const formData = new FormData();
    formData.append('pdf_file', file);
    formData.append('display_name', file.name);

    const request = new XMLHttpRequest();
    getIdToken().then((token) => {
      request.open('POST', '/api/master-resumes');
      if (token) request.setRequestHeader('Authorization', `Bearer ${token}`);
      request.send(formData);
    });
    request.upload.addEventListener('progress', (event) => {
      if (event.lengthComputable) setUploadProgress(Math.round((event.loaded / event.total) * 100));
    });
    request.addEventListener('load', () => {
      setUploading(false);
      if (request.status >= 200 && request.status < 300) {
        setUploadOpen(false);
        setFile(null);
        setUploadProgress(0);
        fetchResumes();
      } else {
        let message = 'Upload failed. Please try again.';
        try {
          const response = JSON.parse(request.responseText);
          if (response.detail) message = response.detail;
        } catch {}
        setUploadError(message);
      }
    });
    request.addEventListener('error', () => {
      setUploading(false);
      setUploadError('Upload failed. Check your connection and try again.');
    });
  };

  const deleteResume = async (resume: MasterResume) => {
    if (!confirm(`Delete "${resume.display_name}"? Its linked optimizations will also be deleted.`)) return;
    setDeletingId(resume.id);
    try {
      const response = await authenticatedFetch(`/api/master-resumes/${resume.id}`, { method: 'DELETE' });
      if (!response.ok) throw new Error('Delete failed');
      setResumes((current) => current.filter((item) => item.id !== resume.id));
    } catch (error) {
      console.error('Failed to delete resume', error);
      alert('Could not delete this resume. Please try again.');
    } finally {
      setDeletingId(null);
    }
  };

  const formatDate = (value: string) => new Date(value).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <div className="resume-management-page">
      <header className="resume-management-header">
        <div>
          <span className="section-kicker">Resume library</span>
          <h1>My Resumes</h1>
          <p>Store source PDFs once and reuse them when tailoring for a target role.</p>
        </div>
        <Button onClick={() => setUploadOpen(true)}>Upload resume</Button>
      </header>

      {loadError ? (
        <section className="resume-empty" role="alert">
          <h2>Resume library unavailable</h2>
          <p>{loadError}</p>
          <Button variant="secondary" onClick={fetchResumes}>Try again</Button>
        </section>
      ) : loading ? (
        <section className="resume-loading" aria-label="Loading resumes">
          {[1, 2, 3].map((item) => <div key={item}><span /><span /><span /></div>)}
        </section>
      ) : resumes.length === 0 ? (
        <section className="resume-empty resume-empty-hero">
          <div className="resume-empty-preview" aria-hidden="true">
            <div />
            <span />
            <span />
            <span />
          </div>
          <h2>Upload your first resume</h2>
          <p>Start with a PDF master resume. You can reuse it for every job-specific optimization.</p>
          <Button onClick={() => setUploadOpen(true)}>Upload your first resume</Button>
          <span>PDF only · Maximum 50 MB</span>
        </section>
      ) : (
        <>
          <div className="resume-library-toolbar">
            <label className="resume-search">
              <span className="sr-only">Search resumes</span>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" />
              </svg>
              <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search resumes" />
            </label>
            <label className="resume-sort">
              <span>Sort</span>
              <select value={sort} onChange={(event) => setSort(event.target.value as 'recent' | 'name')}>
                <option value="recent">Most recent</option>
                <option value="name">Name A–Z</option>
              </select>
            </label>
          </div>

          {visibleResumes.length === 0 ? (
            <section className="resume-empty resume-search-empty">
              <h2>No matching resumes</h2>
              <p>Try a different name or clear your search.</p>
              <Button variant="secondary" onClick={() => setSearch('')}>Clear search</Button>
            </section>
          ) : (
            <section className="resume-card-grid" aria-label="Uploaded resumes">
              {visibleResumes.map((resume) => (
                <article className="resume-card" key={resume.id}>
                  <div className="resume-card-preview" aria-hidden="true">
                    <div className="resume-card-paper">
                      <span className="resume-card-name" />
                      <span className="resume-card-rule" />
                      <span className="resume-card-line" />
                      <span className="resume-card-line short" />
                      <span className="resume-card-section" />
                      <span className="resume-card-line" />
                      <span className="resume-card-line short" />
                      <span className="resume-card-section" />
                      <span className="resume-card-line" />
                    </div>
                    <span className="resume-card-pdf">PDF</span>
                  </div>
                  <div className="resume-card-body">
                    <div className="resume-card-title">
                      <div>
                        <h2 title={resume.display_name}>{resume.display_name}</h2>
                        <span>Added {formatDate(resume.created_at)}</span>
                      </div>
                      <span className={`status-pill ${resume.profile_status}`}>{resume.profile_status}</span>
                    </div>
                    <div className="resume-card-meta">
                      <span>{optimizationCounts[resume.id] || 0} optimization{optimizationCounts[resume.id] === 1 ? '' : 's'}</span>
                      <span>Source resume</span>
                    </div>
                    <div className="resume-card-actions">
                      <Link href={`/jobs/${resume.id}`} className="resume-card-primary">Optimize</Link>
                      <Link href={`/resumes/${resume.id}/edit`}>Edit</Link>
                      <button type="button" onClick={() => deleteResume(resume)} disabled={deletingId === resume.id}>
                        {deletingId === resume.id ? 'Deleting…' : 'Delete'}
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </section>
          )}
        </>
      )}

      {uploadOpen && (
        <div className="modal-backdrop" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget && !uploading) setUploadOpen(false);
        }}>
          <section className="upload-modal" role="dialog" aria-modal="true" aria-labelledby="upload-title">
            <header>
              <div>
                <span className="section-kicker">Add to your library</span>
                <h2 id="upload-title">Upload Resume</h2>
              </div>
              <button type="button" onClick={() => setUploadOpen(false)} disabled={uploading} aria-label="Close upload dialog">×</button>
            </header>
            {!file ? (
              <Dropzone onFileAccepted={validateFile} isLoading={uploading} error={uploadError} />
            ) : (
              <div className="resume-file">
                <div className="resume-file-icon" aria-hidden="true">PDF</div>
                <div><strong>{file.name}</strong><span>{(file.size / 1024 / 1024).toFixed(2)} MB · PDF</span></div>
                <div className="resume-file-actions">
                  <button type="button" onClick={() => setFile(null)} disabled={uploading}>Remove</button>
                </div>
              </div>
            )}
            {uploading && (
              <div className="upload-progress" aria-label={`Upload progress ${uploadProgress}%`}>
                <div><span style={{ width: `${uploadProgress}%` }} /></div>
                <small>{uploadProgress}% uploaded</small>
              </div>
            )}
            {uploadError && <div className="inline-error" role="alert">{uploadError}</div>}
            <footer>
              <Button variant="secondary" onClick={() => setUploadOpen(false)} disabled={uploading}>Cancel</Button>
              <Button onClick={uploadResume} isLoading={uploading} disabled={!file || uploading}>Upload Resume</Button>
            </footer>
          </section>
        </div>
      )}
    </div>
  );
}
