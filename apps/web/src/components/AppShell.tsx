'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from "./AuthContext";

type NavItem = {
  label: string;
  href?: string;
  icon: 'home' | 'resumes' | 'templates' | 'optimize' | 'history' | 'profile' | 'settings';
};

const primaryNavigation: NavItem[] = [
  { label: 'Home', href: '/dashboard', icon: 'home' },
  { label: 'Resumes', href: '/resumes', icon: 'resumes' },
  { label: 'Templates', href: '/templates', icon: 'templates' },
  { label: 'Optimize', href: '/', icon: 'optimize' },
  { label: 'History', href: '/resumes/history', icon: 'history' },
];

function Icon({ name }: { name: NavItem['icon'] }) {
  const common = {
    width: 18,
    height: 18,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
  };

  const paths: Record<NavItem['icon'], React.ReactNode> = {
    home: <><path d="M3 10.5 12 3l9 7.5" /><path d="M5 9.5V21h14V9.5" /><path d="M9 21v-7h6v7" /></>,
    resumes: <><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><path d="M14 2v6h6" /><path d="M8 13h8M8 17h6" /></>,
    templates: <><rect x="3" y="3" width="18" height="18" rx="2" /><path d="M3 9h18M9 9v12" /></>,
    optimize: <><path d="m12 3 1.7 5.3L19 10l-5.3 1.7L12 17l-1.7-5.3L5 10l5.3-1.7L12 3Z" /><path d="m19 16 .8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16Z" /></>,
    history: <><path d="M3 12a9 9 0 1 0 3-6.7L3 8" /><path d="M3 3v5h5M12 7v5l3 2" /></>,
    profile: <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>,
    settings: <><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-1.8 1.8-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V20h-6v-.1a1.7 1.7 0 0 0-1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1-1.8-1.8.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H4v-3h.1a1.7 1.7 0 0 0 1.5-1 1.7 1.7 0 0 0-.3-1.9l-.1-.1L7 6.2l.1.1a1.7 1.7 0 0 0 1.9.3 1.7 1.7 0 0 0 1-1.5V5h3v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1 1.8 1.8-.1.1a1.7 1.7 0 0 0-.3 1.9 1.7 1.7 0 0 0 1.5 1h.1v3h-.1a1.7 1.7 0 0 0-1.5 1Z" /></>,
  };

  return <svg {...common}>{paths[name]}</svg>;
}

function getPageTitle(pathname: string) {
  if (pathname === '/dashboard') return 'Home';
  if (pathname.startsWith('/resumes/history')) return 'Optimization history';
  if (pathname.startsWith('/resumes')) return 'Resumes';
  if (pathname.startsWith('/templates')) return 'Templates';
  if (pathname.startsWith('/jobs')) return 'Add a job';
  if (pathname.startsWith('/tailor')) return 'Review & optimize';
  return 'Workspace';
}

function isActive(pathname: string, href?: string) {
  if (!href) return false;
  if (href === '/dashboard') return pathname === href;
  if (href === '/resumes') return pathname === href;
  if (href === '/resumes/history') return pathname.startsWith(href);
  if (href === '/') return pathname === href;
  return pathname.startsWith(href);
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { displayName, signOut } = useAuth();

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  const title = getPageTitle(pathname);

  const navigation = (items: NavItem[]) => items.map((item) => {
    const active = isActive(pathname, item.href);
    const content = (
      <>
        <Icon name={item.icon} />
        <span>{item.label}</span>
        {!item.href && <span className="app-nav-soon">Soon</span>}
      </>
    );

    return item.href ? (
      <Link
        key={item.label}
        href={item.href}
        className={`app-nav-link ${active ? 'is-active' : ''}`}
        aria-current={active ? 'page' : undefined}
      >
        {content}
      </Link>
    ) : (
      <span key={item.label} className="app-nav-link is-disabled" aria-disabled="true" title={`${item.label} is not available yet`}>
        {content}
      </span>
    );
  });

  return (
    <div className="app-shell">
      <button
        className={`app-mobile-overlay ${mobileOpen ? 'is-visible' : ''}`}
        type="button"
        aria-label="Close navigation"
        onClick={() => setMobileOpen(false)}
      />

      <aside className={`app-sidebar ${mobileOpen ? 'is-open' : ''}`}>
        <Link href="/dashboard" className="app-brand" aria-label="CareerCompiler home">
          <span className="app-brand-mark">CC</span>
          <span>Career<span>Compiler</span></span>
        </Link>

        <nav className="app-navigation" aria-label="Application navigation">
          <div className="app-nav-section">
            <span className="app-nav-label">Workspace</span>
            {navigation(primaryNavigation)}
          </div>
        </nav>

        <div className="app-sidebar-footer">
          <span className="app-sidebar-avatar" aria-hidden="true">CC</span>
          <div>
            <strong>CareerCompiler</strong>
            <span>Workspace</span>
          </div>
        </div>
      </aside>

      <div className="app-workspace">
        <header className="app-header">
          <div className="app-header-leading">
            <button
              className="app-menu-button"
              type="button"
              aria-label="Open navigation"
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen(true)}
            >
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M4 7h16M4 12h16M4 17h16" />
              </svg>
            </button>
            <div className="app-breadcrumb">
              <span>Workspace</span>
              <span aria-hidden="true">/</span>
              <strong>{title}</strong>
            </div>
          </div>

          <div className="app-header-actions">
            <Link href="/" className="app-header-action">Optimize resume</Link>
            <span className="app-header-avatar" title={displayName}>
              {displayName.charAt(0).toUpperCase()}
            </span>
            <button
              onClick={signOut}
              className="app-header-action app-signout-button"
              aria-label="Sign out"
              style={{
                padding: "0.5rem 1rem",
                background: "transparent",
                border: "none",
                color: "var(--color-text)",
                cursor: "pointer",
              }}
            >
              Sign Out
            </button>
          </div>
        </header>

        <main className="app-main">{children}</main>
      </div>
    </div>
  );
}
