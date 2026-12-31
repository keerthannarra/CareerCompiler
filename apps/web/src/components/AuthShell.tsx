"use client";

import React, { useId, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import resumoraLogo from "../app/icon.png";

export function extractAuthErrorCode(err: unknown): string {
  if (err && typeof err === "object" && "code" in err) {
    return String((err as { code: unknown }).code);
  }
  return "unknown";
}

interface AuthShellProps {
  title: string;
  subtitle: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  topAction?: {
    label: string;
    href: string;
  };
}

export function AuthShell({
  title,
  subtitle,
  children,
  footer,
  topAction = { label: "Back to home", href: "/" },
}: AuthShellProps) {
  return (
    <div className="resumora-auth-root">
      {/* Desktop Brand Showcase Panel */}
      <aside className="resumora-auth-showcase" aria-label="Resumora brand showcase">
        <div className="resumora-auth-glow resumora-auth-glow--primary" aria-hidden="true" />
        <div className="resumora-auth-glow resumora-auth-glow--lavender" aria-hidden="true" />
        <div className="resumora-auth-grid" aria-hidden="true" />

        <div className="resumora-auth-showcase-inner">
          <Link href="/" className="resumora-auth-brand" aria-label="Resumora home">
            <Image
              src={resumoraLogo}
              alt="Resumora logo"
              width={42}
              height={42}
              className="resumora-auth-logo"
              priority
            />
            <div className="resumora-auth-brand-text">
              <span className="resumora-auth-wordmark">Resumora</span>
              <span className="resumora-auth-tagline">Build Better. Get Hired.</span>
            </div>
          </Link>

          <div className="resumora-auth-hero">
            <span className="resumora-auth-pill">
              <span className="resumora-auth-pill-dot" aria-hidden="true" />
              Precision Resume Engineering
            </span>
            <h2 className="resumora-auth-hero-title">
              Tailor every application with confidence.
            </h2>
            <p className="resumora-auth-hero-copy">
              Transform your master resume into role-specific, ATS-aligned PDFs backed by
              transparent match scoring and clean editorial formatting.
            </p>

            {/* Minimalist SaaS Product Preview Card */}
            <div className="resumora-preview-card" aria-hidden="true">
              <div className="resumora-preview-header">
                <div>
                  <span className="resumora-preview-eyebrow">Target Role Match</span>
                  <div className="resumora-preview-role">Senior Product Engineer</div>
                </div>
                <span className="resumora-preview-score">96% ATS</span>
              </div>

              <div className="resumora-preview-bars">
                <div className="resumora-preview-bar-row">
                  <span>Role Keywords</span>
                  <div className="resumora-preview-track">
                    <div className="resumora-preview-fill" style={{ width: "94%" }} />
                  </div>
                </div>
                <div className="resumora-preview-bar-row">
                  <span>Impact Metrics</span>
                  <div className="resumora-preview-track">
                    <div className="resumora-preview-fill" style={{ width: "89%" }} />
                  </div>
                </div>
                <div className="resumora-preview-bar-row">
                  <span>Formatting &amp; Readability</span>
                  <div className="resumora-preview-track">
                    <div className="resumora-preview-fill" style={{ width: "98%" }} />
                  </div>
                </div>
              </div>

              <div className="resumora-preview-footer">
                <span className="resumora-preview-status">
                  <span className="resumora-preview-check">✓</span>
                  PDF variant compiled
                </span>
                <span className="resumora-preview-meta">Ready for review</span>
              </div>
            </div>
          </div>

          <div className="resumora-auth-showcase-footer">
            <span>AI-Tailored PDFs</span>
            <span aria-hidden="true">•</span>
            <span>ATS Scorecards</span>
            <span aria-hidden="true">•</span>
            <span>Version History</span>
          </div>
        </div>
      </aside>

      {/* Form Panel */}
      <main className="resumora-auth-main">
        {/* Compact Mobile / Tablet Brand Header */}
        <header className="resumora-auth-mobile-header">
          <Link href="/" className="resumora-auth-brand" aria-label="Resumora home">
            <Image
              src={resumoraLogo}
              alt="Resumora logo"
              width={36}
              height={36}
              className="resumora-auth-logo"
              priority
            />
            <div className="resumora-auth-brand-text">
              <span className="resumora-auth-wordmark">Resumora</span>
              <span className="resumora-auth-tagline">Build Better. Get Hired.</span>
            </div>
          </Link>
        </header>

        <div className="resumora-auth-topbar">
          <Link href={topAction.href} className="resumora-auth-backlink">
            <svg
              viewBox="0 0 24 24"
              width="16"
              height="16"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M19 12H5" />
              <path d="m12 19-7-7 7-7" />
            </svg>
            <span>{topAction.label}</span>
          </Link>
        </div>

        <div className="resumora-auth-form-wrap">
          <section className="resumora-auth-card" aria-labelledby="auth-heading">
            <div className="resumora-auth-heading-group">
              <h1 id="auth-heading" className="resumora-auth-title">
                {title}
              </h1>
              <p className="resumora-auth-subtitle">{subtitle}</p>
            </div>

            {children}

            {footer && <div className="resumora-auth-footer">{footer}</div>}
          </section>
        </div>
      </main>
    </div>
  );
}

interface AuthAlertProps {
  variant: "error" | "success" | "info";
  message: string;
}

export function AuthAlert({ variant, message }: AuthAlertProps) {
  const role = variant === "error" ? "alert" : "status";
  return (
    <div className={`resumora-auth-alert resumora-auth-alert--${variant}`} role={role}>
      <span className="resumora-auth-alert-icon" aria-hidden="true">
        {variant === "error" ? "!" : variant === "success" ? "✓" : "i"}
      </span>
      <span>{message}</span>
    </div>
  );
}

interface PasswordFieldProps {
  id?: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  autoComplete?: string;
  required?: boolean;
  disabled?: boolean;
  rightAction?: React.ReactNode;
  ariaDescribedBy?: string;
}

export function PasswordField({
  id,
  label,
  value,
  onChange,
  placeholder = "Enter your password",
  autoComplete = "current-password",
  required = true,
  disabled = false,
  rightAction,
  ariaDescribedBy,
}: PasswordFieldProps) {
  const generatedId = useId();
  const inputId = id || generatedId;
  const [visible, setVisible] = useState(false);

  return (
    <div className="resumora-field">
      <div className="resumora-field-label-row">
        <label htmlFor={inputId} className="resumora-field-label">
          {label}
        </label>
        {rightAction}
      </div>
      <div className="resumora-password-wrap">
        <input
          id={inputId}
          type={visible ? "text" : "password"}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          autoComplete={autoComplete}
          required={required}
          disabled={disabled}
          aria-describedby={ariaDescribedBy}
          className="resumora-input resumora-input--password"
        />
        <button
          type="button"
          className="resumora-password-toggle"
          onClick={() => setVisible((prev) => !prev)}
          aria-label={visible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
          aria-pressed={visible}
          disabled={disabled}
        >
          {visible ? (
            <svg
              viewBox="0 0 24 24"
              width="18"
              height="18"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
              <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
              <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
              <line x1="1" y1="1" x2="23" y2="23" />
            </svg>
          ) : (
            <svg
              viewBox="0 0 24 24"
              width="18"
              height="18"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8Z" />
              <circle cx="12" cy="12" r="3" />
            </svg>
          )}
        </button>
      </div>
    </div>
  );
}

interface GoogleAuthButtonProps {
  label: string;
  loadingLabel?: string;
  isLoading: boolean;
  disabled?: boolean;
  onClick: () => void;
}

export function GoogleAuthButton({
  label,
  loadingLabel = "Connecting to Google...",
  isLoading,
  disabled = false,
  onClick,
}: GoogleAuthButtonProps) {
  return (
    <button
      type="button"
      className="resumora-google-btn"
      onClick={onClick}
      disabled={disabled || isLoading}
    >
      {isLoading ? (
        <span className="resumora-spinner resumora-spinner--dark" aria-hidden="true" />
      ) : (
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
          <path
            fill="#4285F4"
            d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
          />
          <path
            fill="#34A853"
            d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
          />
          <path
            fill="#FBBC05"
            d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
          />
          <path
            fill="#EA4335"
            d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
          />
        </svg>
      )}
      <span>{isLoading ? loadingLabel : label}</span>
    </button>
  );
}
