'use client';

import React, { useState } from 'react';
import { Button } from '../../components/Button';

const templates = [
  { id: 'modern', name: 'Modern Editorial', category: 'Professional', tone: 'Clean typography with a structured left column.', accent: '#5b55d6' },
  { id: 'classic', name: 'Classic Executive', category: 'Traditional', tone: 'Timeless hierarchy for experienced candidates.', accent: '#263b5c' },
  { id: 'minimal', name: 'Minimal Focus', category: 'Minimal', tone: 'Quiet spacing that puts content first.', accent: '#16815f' },
];

export default function TemplatesPage() {
  const [selected, setSelected] = useState<string | null>(null);
  const [preview, setPreview] = useState<(typeof templates)[number] | null>(null);

  return (
    <div className="templates-page">
      <header className="templates-header">
        <div>
          <span className="section-kicker">Resume templates</span>
          <h1>Start with a polished foundation.</h1>
          <p>Browse original CareerCompiler layouts designed for clear hierarchy and readable, ATS-friendly resumes.</p>
        </div>
        <span className="templates-status">Preview only · Template persistence not yet available</span>
      </header>

      <div className="templates-grid">
        {templates.map((template) => (
          <article className={`template-card ${selected === template.id ? 'is-selected' : ''}`} key={template.id}>
            <button type="button" className="template-preview" onClick={() => setPreview(template)} aria-label={`Preview ${template.name}`}>
              <div className={`template-document template-document-${template.id}`} style={{ '--template-accent': template.accent } as React.CSSProperties}>
                <div className="template-document-header">
                  <span />
                  <span />
                </div>
                <div className="template-document-rule" />
                <div className="template-document-section" />
                <div className="template-document-line" />
                <div className="template-document-line short" />
                <div className="template-document-section" />
                <div className="template-document-line" />
                <div className="template-document-line" />
                <div className="template-document-line short" />
              </div>
              <span className="template-preview-label">Preview</span>
            </button>
            <div className="template-card-content">
              <div>
                <span>{template.category}</span>
                <h2>{template.name}</h2>
                <p>{template.tone}</p>
              </div>
              <div className="template-card-actions">
                <button type="button" onClick={() => setSelected(template.id)}>
                  {selected === template.id ? 'Selected' : 'Select'}
                </button>
                <span title="Template selection cannot yet be applied to generated documents">Use template unavailable</span>
              </div>
            </div>
          </article>
        ))}
      </div>

      {preview && (
        <div className="modal-backdrop" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setPreview(null);
        }}>
          <section className="template-preview-modal" role="dialog" aria-modal="true" aria-labelledby="template-preview-title">
            <header>
              <div>
                <span className="section-kicker">{preview.category}</span>
                <h2 id="template-preview-title">{preview.name}</h2>
              </div>
              <button type="button" onClick={() => setPreview(null)} aria-label="Close template preview">×</button>
            </header>
            <div className={`template-document template-document-large template-document-${preview.id}`} style={{ '--template-accent': preview.accent } as React.CSSProperties}>
              <div className="template-document-header"><span /><span /></div>
              <div className="template-document-rule" />
              <div className="template-document-section" />
              <div className="template-document-line" />
              <div className="template-document-line short" />
              <div className="template-document-section" />
              <div className="template-document-line" />
              <div className="template-document-line" />
              <div className="template-document-line short" />
            </div>
            <footer>
              <Button variant="secondary" onClick={() => setPreview(null)}>Close</Button>
              <Button disabled title="Template persistence is not implemented">Use template</Button>
            </footer>
          </section>
        </div>
      )}
    </div>
  );
}
