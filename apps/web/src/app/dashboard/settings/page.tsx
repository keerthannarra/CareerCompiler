'use client';

import React, { useEffect, useState } from 'react';
import { authenticatedFetch } from '../../../lib/api';

export default function SettingsPage() {
  const [profile, setProfile] = useState<{ name: string; email: string; role: string } | null>(null);

  useEffect(() => {
    authenticatedFetch('/api/users/me')
      .then(async (response) => {
        if (response.ok) setProfile(await response.json());
      })
      .catch((error) => console.error(error));
  }, []);

  return (
    <div className="container dashboard-content settings-page">
      <header className="settings-header">
        <span className="section-kicker">Workspace</span>
        <h1>Settings</h1>
        <p>CareerCompiler uses your signed-in workspace and local environment for account and integration settings.</p>
      </header>
      <section className="settings-section">
        <h2>Workspace</h2>
        <div>
          <span>Environment</span>
          <strong>Development workspace</strong>
        </div>
        <div>
          <span>Resume storage</span>
          <strong>Account-linked master resumes</strong>
        </div>
        {profile && (
          <>
            <div>
              <span>Account</span>
              <strong>{profile.name}</strong>
            </div>
            <div>
              <span>Email</span>
              <strong>{profile.email}</strong>
            </div>
          </>
        )}
      </section>
      <section className="settings-section settings-unavailable">
        <h2>Preferences</h2>
        <p>Notification, privacy, and product preferences are not yet backed by account settings. No preference controls are shown.</p>
      </section>
    </div>
  );
}
