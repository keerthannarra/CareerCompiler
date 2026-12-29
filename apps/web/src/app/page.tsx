'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Dropzone } from '../components/Dropzone';
import { Button } from '../components/Button';

export default function Home() {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleUpload = async () => {
    if (!file) return;

    if (!file.name.toLowerCase().endsWith('.pdf')) {
      setError('Please select a PDF file.');
      return;
    }
    
    setIsUploading(true);
    setError(null);
    
    try {
      const formData = new FormData();
      formData.append('pdf_file', file);
      formData.append('display_name', file.name || 'Master Resume');

      const response = await fetch('/api/master-resumes', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        let message = `Upload failed (${response.status})`;
        try {
          const details = await response.json();
          if (details.detail) message = details.detail;
        } catch {
          // Keep the status-based message when the API does not return JSON.
        }
        throw new Error(message);
      }

      const data = await response.json();
      const resumeId = data.id;
      
      // Navigate to the job context page
      router.push(`/jobs/${resumeId}`);
      
    } catch (err: any) {
      setError(err.message || 'An error occurred during upload');
      setIsUploading(false);
    }
  };

  return (
    <div className="container home-page animate-fade-in">
      <section className="home-content">
        <div className="eyebrow">AI-powered resume tailoring</div>
        <h1 className="home-title">
          Build a stronger resume for <span className="text-gradient">every role</span>
        </h1>
        <p className="home-description">
          Upload your master resume. CareerCompiler aligns it to a target job and produces a clear, ATS-friendly document grounded in your experience.
        </p>

        <div className="upload-panel">
        <Dropzone 
          onFileAccepted={setFile} 
          isLoading={isUploading} 
        />
        
        {file && (
          <div className="selected-file animate-fade-in">
            <div className="selected-file-details">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--color-primary)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
                <line x1="16" y1="13" x2="8" y2="13" />
                <line x1="16" y1="17" x2="8" y2="17" />
                <polyline points="10 9 9 9 8 9" />
              </svg>
              <div>
                <div className="selected-file-name">{file.name}</div>
                <div className="selected-file-size">{(file.size / 1024 / 1024).toFixed(2)} MB</div>
              </div>
            </div>
            <Button onClick={handleUpload} isLoading={isUploading}>
              Continue
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="5" y1="12" x2="19" y2="12" />
                <polyline points="12 5 19 12 12 19" />
              </svg>
            </Button>
          </div>
        )}
        
        {error && (
          <div style={{ marginTop: '1rem', color: 'var(--color-error)', textAlign: 'center', fontSize: '0.9rem' }}>
            {error}
          </div>
        )}
        </div>
      </section>
    </div>
  );
}
