import React from 'react';

export default function SettingsPage() {
  return (
    <div className="dashboard-content settings-page">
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
      </section>
    </div>
  );
}
