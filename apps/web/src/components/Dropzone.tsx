'use client';

import React, { useState, useRef } from 'react';

interface DropzoneProps {
  onFileAccepted: (file: File) => void;
  isLoading?: boolean;
  error?: string | null;
}

export const Dropzone: React.FC<DropzoneProps> = ({ onFileAccepted, isLoading, error }) => {
  const [isDragActive, setIsDragActive] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setIsDragActive(true);
    } else if (e.type === 'dragleave') {
      setIsDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      onFileAccepted(e.dataTransfer.files[0]);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      onFileAccepted(e.target.files[0]);
    }
  };

  return (
    <div
      className={`dropzone ${isDragActive ? 'is-active' : ''} ${isLoading ? 'is-loading' : ''} ${error ? 'has-error' : ''}`}
      role="button"
      tabIndex={isLoading ? -1 : 0}
      aria-label="Upload master resume PDF"
      aria-disabled={isLoading}
      onDragEnter={handleDrag}
      onDragLeave={handleDrag}
      onDragOver={handleDrag}
      onDrop={handleDrop}
      onKeyDown={(e) => {
        if ((e.key === 'Enter' || e.key === ' ') && !isLoading) {
          e.preventDefault();
          inputRef.current?.click();
        }
      }}
      onClick={() => {
        if (!isLoading && inputRef.current) {
          inputRef.current.click();
        }
      }}
    >
      <input
        ref={inputRef}
        type="file"
        accept="application/pdf"
        style={{ display: 'none' }}
        onChange={handleChange}
        disabled={isLoading}
      />
      <div className="dropzone-icon" aria-hidden="true">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
          <polyline points="17 8 12 3 7 8" />
          <line x1="12" y1="3" x2="12" y2="15" />
        </svg>
      </div>
      <div>
        <h3 className="dropzone-title">
          {isDragActive ? 'Drop your PDF here' : 'Upload your resume'}
        </h3>
        <p className="dropzone-description">
          Drag and drop or <span>browse files</span>
        </p>
        <p className="dropzone-hint">PDF only · Maximum 50 MB</p>
      </div>
    </div>
  );
};
