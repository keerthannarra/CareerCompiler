'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Button } from '../../../../components/Button';
import { authenticatedFetch } from '../../../../lib/api';

type Scalar = string | { value?: string } | null;
type Bullet = { text?: string };
type Entry = {
  id?: string;
  title?: string;
  organization?: string;
  location?: string;
  dates?: { start?: string; end?: string };
  bullets?: Bullet[];
};
type Section = { id?: string; name?: string; normalized_name?: string; entries?: Entry[] };
type SkillGroup = { id?: string; category?: string; items?: Array<{ name?: string }> };
type Profile = {
  contact?: Record<string, Scalar>;
  sections?: Section[];
  skills?: SkillGroup[];
};
type ResumeDetail = {
  id: string;
  display_name: string;
  canonical_profile?: {
    status: string;
    contact?: Record<string, Scalar>;
    sections?: Section[];
    skills?: SkillGroup[];
  } | null;
};

const scalarValue = (value: Scalar) => typeof value === 'string' ? value : value?.value || '';

export default function ResumeEditor({ params }: { params: Promise<{ resumeId: string }> }) {
  const [resumeId, setResumeId] = useState<string | null>(null);
  const [resume, setResume] = useState<ResumeDetail | null>(null);
  const [profile, setProfile] = useState<Profile>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedAt, setSavedAt] = useState<string | null>(null);

  useEffect(() => { params.then((value) => setResumeId(value.resumeId)); }, [params]);

  useEffect(() => {
    if (!resumeId) return;
    authenticatedFetch(`/api/master-resumes/${resumeId}`)
      .then(async (response) => {
        if (!response.ok) throw new Error('Unable to load this resume.');
        const data: ResumeDetail = await response.json();
        setResume(data);
        setProfile({
          contact: data.canonical_profile?.contact || {},
          sections: data.canonical_profile?.sections || [],
          skills: data.canonical_profile?.skills || [],
        });
      })
      .catch((cause) => {
        console.error(cause);
        setError('We could not load this resume for editing.');
      })
      .finally(() => setLoading(false));
  }, [resumeId]);

  const contact = profile.contact || {};
  const sections = useMemo(() => profile.sections || [], [profile.sections]);
  const skills = useMemo(() => profile.skills || [], [profile.skills]);
  const sectionCount = sections.length;

  const previewName = scalarValue(contact.name) || resume?.display_name || 'Resume';

  const saveProfile = async () => {
    if (!resumeId || saving) return;
    setSaving(true);
    setError(null);
    try {
      const response = await authenticatedFetch(`/api/master-resumes/${resumeId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ profile_json: profile }),
      });
      if (!response.ok) throw new Error('Save failed');
      setSavedAt(new Date().toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' }));
    } catch (cause) {
      console.error(cause);
      setError('We could not save your changes. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const updateContact = (key: string, value: string) => {
    setProfile((current) => ({ ...current, contact: { ...(current.contact || {}), [key]: value } }));
  };

  const updateSection = (index: number, patch: Partial<Section>) => {
    setProfile((current) => ({
      ...current,
      sections: (current.sections || []).map((section, sectionIndex) => sectionIndex === index ? { ...section, ...patch } : section),
    }));
  };

  const updateEntry = (sectionIndex: number, entryIndex: number, patch: Partial<Entry>) => {
    setProfile((current) => ({
      ...current,
      sections: (current.sections || []).map((section, index) => index === sectionIndex ? {
        ...section,
        entries: (section.entries || []).map((entry, index) => index === entryIndex ? { ...entry, ...patch } : entry),
      } : section),
    }));
  };

  const addBullet = (sectionIndex: number, entryIndex: number) => {
    setProfile((current) => ({
      ...current,
      sections: (current.sections || []).map((section, index) => index === sectionIndex ? {
        ...section,
        entries: (section.entries || []).map((entry, index) => index === entryIndex ? {
          ...entry,
          bullets: [...(entry.bullets || []), { text: '' }],
        } : entry),
      } : section),
    }));
  };

  const updateBullet = (sectionIndex: number, entryIndex: number, bulletIndex: number, text: string) => {
    setProfile((current) => ({
      ...current,
      sections: (current.sections || []).map((section, index) => index === sectionIndex ? {
        ...section,
        entries: (section.entries || []).map((entry, index) => index === entryIndex ? {
          ...entry,
          bullets: (entry.bullets || []).map((bullet, index) => index === bulletIndex ? { ...bullet, text } : bullet),
        } : entry),
      } : section),
    }));
  };

  const addSection = () => {
    setProfile((current) => ({
      ...current,
      sections: [...(current.sections || []), { name: 'New section', entries: [] }],
    }));
  };

  const removeSection = (index: number) => {
    setProfile((current) => ({
      ...current,
      sections: (current.sections || []).filter((_, sectionIndex) => sectionIndex !== index),
    }));
  };

  const previewSections = useMemo(() => sections.filter((section) => section.name), [sections]);

  if (loading) {
    return <div className="resume-editor-loading" aria-label="Loading resume editor"><span /><span /><span /></div>;
  }

  if (error && !resume) {
    return (
      <div className="resume-editor-error" role="alert">
        <h1>Resume unavailable</h1>
        <p>{error}</p>
        <Link href="/resumes">Back to resumes</Link>
      </div>
    );
  }

  return (
    <div className="resume-editor">
      <header className="resume-editor-header">
        <div>
          <Link href="/resumes" className="resume-editor-back">← Resume library</Link>
          <h1>{resume?.display_name || 'Resume editor'}</h1>
          <p>{sectionCount} section{sectionCount === 1 ? '' : 's'} · Canonical profile editing</p>
        </div>
        <div className="resume-editor-save-state">
          {savedAt && <span>Saved {savedAt}</span>}
          <Button onClick={saveProfile} isLoading={saving} disabled={saving}>Save changes</Button>
        </div>
      </header>

      {error && <div className="inline-error" role="alert">{error}</div>}

      <div className="resume-editor-layout">
        <section className="resume-editor-controls" aria-label="Resume sections">
          <div className="resume-editor-section-card">
            <h2>Personal information</h2>
            <div className="resume-editor-fields">
              {['name', 'email', 'phone', 'location', 'linkedin', 'website'].map((key) => (
                <label key={key}>
                  <span>{key.charAt(0).toUpperCase() + key.slice(1)}</span>
                  <input value={scalarValue(contact[key])} onChange={(event) => updateContact(key, event.target.value)} />
                </label>
              ))}
            </div>
          </div>

          {sections.map((section, sectionIndex) => (
            <section className="resume-editor-section-card" key={section.id || sectionIndex}>
              <div className="resume-editor-section-title">
                <label>
                  <span>Section name</span>
                  <input value={section.name || ''} onChange={(event) => updateSection(sectionIndex, { name: event.target.value })} />
                </label>
                <button type="button" onClick={() => removeSection(sectionIndex)} aria-label={`Remove ${section.name || 'section'}`}>Remove</button>
              </div>
              {(section.entries || []).map((entry, entryIndex) => (
                <div className="resume-editor-entry" key={entry.id || entryIndex}>
                  <div className="resume-editor-fields">
                    <label>
                      <span>Title</span>
                      <input value={entry.title || ''} onChange={(event) => updateEntry(sectionIndex, entryIndex, { title: event.target.value })} />
                    </label>
                    <label>
                      <span>Organization</span>
                      <input value={entry.organization || ''} onChange={(event) => updateEntry(sectionIndex, entryIndex, { organization: event.target.value })} />
                    </label>
                    <label>
                      <span>Location</span>
                      <input value={entry.location || ''} onChange={(event) => updateEntry(sectionIndex, entryIndex, { location: event.target.value })} />
                    </label>
                    <label>
                      <span>Start</span>
                      <input value={entry.dates?.start || ''} onChange={(event) => updateEntry(sectionIndex, entryIndex, { dates: { ...entry.dates, start: event.target.value } })} />
                    </label>
                    <label>
                      <span>End</span>
                      <input value={entry.dates?.end || ''} onChange={(event) => updateEntry(sectionIndex, entryIndex, { dates: { ...entry.dates, end: event.target.value } })} />
                    </label>
                  </div>
                  <div className="resume-editor-bullets">
                    <span>Details</span>
                    {(entry.bullets || []).map((bullet, bulletIndex) => (
                      <textarea
                        key={bulletIndex}
                        value={bullet.text || ''}
                        onChange={(event) => updateBullet(sectionIndex, entryIndex, bulletIndex, event.target.value)}
                        rows={2}
                      />
                    ))}
                    <button type="button" onClick={() => addBullet(sectionIndex, entryIndex)}>+ Add detail</button>
                  </div>
                </div>
              ))}
            </section>
          ))}

          <button type="button" className="resume-editor-add-section" onClick={addSection}>+ Add section</button>
        </section>

        <aside className="resume-preview-column" aria-label="Live resume preview">
          <div className="resume-preview-toolbar">
            <div>
              <strong>Document preview</strong>
              <span>Live client-side preview</span>
            </div>
            <span>Page 1</span>
          </div>
          <div className="resume-preview-page">
            <header>
              <h2>{previewName}</h2>
              <p>{[scalarValue(contact.email), scalarValue(contact.phone), scalarValue(contact.location)].filter(Boolean).join(' · ')}</p>
            </header>
            {previewSections.map((section, sectionIndex) => (
              <section key={section.id || sectionIndex}>
                <h3>{section.name}</h3>
                {(section.entries || []).map((entry, entryIndex) => (
                  <article key={entry.id || entryIndex}>
                    <div>
                      <strong>{entry.title || entry.organization}</strong>
                      <span>{[entry.dates?.start, entry.dates?.end].filter(Boolean).join(' – ')}</span>
                    </div>
                    <p>{entry.organization}{entry.organization && entry.location ? ' · ' : ''}{entry.location}</p>
                    {(entry.bullets || []).filter((bullet) => bullet.text).map((bullet, bulletIndex) => (
                      <div className="resume-preview-bullet" key={bulletIndex}>{bullet.text}</div>
                    ))}
                  </article>
                ))}
              </section>
            ))}
            {skills.length > 0 && (
              <section>
                <h3>Skills</h3>
                {skills.map((group, index) => (
                  <p key={group.id || index}><strong>{group.category}</strong>{group.category ? ': ' : ''}{(group.items || []).map((item) => item.name).filter(Boolean).join(', ')}</p>
                ))}
              </section>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
