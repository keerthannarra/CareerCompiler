'use client';

import React from 'react';
import { usePathname, useSearchParams } from 'next/navigation';

const links = [
  { label: 'Dashboard', href: '/dashboard', icon: 'grid' },
  { label: 'Resumes', href: '/resumes', icon: 'document' },
  { label: 'Optimization history', href: '/resumes?view=history', icon: 'history' },
  { label: 'Settings', href: '/dashboard/settings', icon: 'settings' },
];

function Icon({ name }: { name: string }) {
  if (name === 'grid') return <><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></>;
  if (name === 'document') return <><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /></>;
  if (name === 'history') return <><path d="M3 12a9 9 0 1 0 3-6.7L3 8" /><path d="M3 3v5h5" /><path d="M12 7v5l3 2" /></>;
  return <><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06-1.91 1.91-.06-.06A1.65 1.65 0 0 0 16 18.4a1.65 1.65 0 0 0-1 1.51V20h-2.7v-.09A1.65 1.65 0 0 0 11 18.4a1.65 1.65 0 0 0-1.82.33l-.06.06-1.91-1.91.06-.06A1.65 1.65 0 0 0 7.6 15a1.65 1.65 0 0 0-1.51-1H6v-2.7h.09A1.65 1.65 0 0 0 7.6 10a1.65 1.65 0 0 0-.33-1.82l-.06-.06L9.12 6.2l.06.06A1.65 1.65 0 0 0 11 6.6a1.65 1.65 0 0 0 1-1.51V5h2.7v.09A1.65 1.65 0 0 0 16 6.6a1.65 1.65 0 0 0 1.82-.33l.06-.06 1.91 1.91-.06.06A1.65 1.65 0 0 0 19.4 10a1.65 1.65 0 0 0 1.51 1H21v2.7h-.09A1.65 1.65 0 0 0 19.4 15Z" /></>;
}

export function DashboardSidebar() {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  return (
    <aside className="dashboard-sidebar">
      <a href="/dashboard" className="brand dashboard-brand">
        <span className="brand-mark" aria-hidden="true">CC</span>
        <span>Career<span className="text-gradient">Compiler</span></span>
      </a>

      <nav className="dashboard-nav" aria-label="Dashboard navigation">
        {links.map((link) => {
          const historyView = searchParams.get('view') === 'history';
          const active = link.href === '/dashboard/settings'
            ? pathname === link.href
            : link.href === '/resumes'
              ? pathname === '/resumes' && !historyView
              : link.href === '/resumes?view=history'
                ? pathname === '/resumes' && historyView
                : pathname === link.href;
          return (
            <a key={link.label} href={link.href} className={active ? 'active' : undefined} aria-current={active ? 'page' : undefined}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <Icon name={link.icon} />
              </svg>
              <span>{link.label}</span>
            </a>
          );
        })}
      </nav>

      <div className="dashboard-sidebar-footer">
        <a href="/" className="primary-sidebar-action">Optimize resume</a>
        <a href="/docs" className="sidebar-help">Help & documentation</a>
      </div>
    </aside>
  );
}
