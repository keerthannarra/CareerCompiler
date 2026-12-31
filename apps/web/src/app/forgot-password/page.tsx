"use client";

import React, { useState } from "react";
import Link from "next/link";
import { getAuthErrorMessage, resetPassword } from "../../lib/firebase";
import { AuthAlert, AuthShell, extractAuthErrorCode } from "../../components/AuthShell";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      setError("Please enter the email address associated with your account.");
      return;
    }

    setLoading(true);
    setError(null);
    try {
      await resetPassword(email);
      setSentTo(email.trim());
    } catch (err) {
      setError(getAuthErrorMessage(extractAuthErrorCode(err)));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Reset your password"
      subtitle="Enter your account email and we will send you a secure link to choose a new password."
      topAction={{ label: "Back to sign in", href: "/login" }}
      footer={
        <span>
          Remembered your password? <Link href="/login">Sign in</Link>
        </span>
      }
    >
      {error && <AuthAlert variant="error" message={error} />}

      {sentTo ? (
        <div className="resumora-auth-form">
          <AuthAlert
            variant="success"
            message={`Password reset instructions were sent to ${sentTo}. Check your inbox and spam folder.`}
          />
          <Link href="/login" className="resumora-primary-btn">
            Return to sign in
          </Link>
          <button
            type="button"
            className="resumora-secondary-btn"
            onClick={() => {
              setSentTo(null);
              setError(null);
            }}
          >
            Try a different email
          </button>
        </div>
      ) : (
        <form className="resumora-auth-form" onSubmit={handleSubmit} noValidate>
          <div className="resumora-field">
            <label htmlFor="reset-email" className="resumora-field-label">
              Email address
            </label>
            <input
              id="reset-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.com"
              autoComplete="email"
              required
              disabled={loading}
              className="resumora-input"
            />
          </div>

          <button type="submit" className="resumora-primary-btn" disabled={loading}>
            {loading && <span className="resumora-spinner" aria-hidden="true" />}
            <span>{loading ? "Sending reset link..." : "Send reset link"}</span>
          </button>
        </form>
      )}
    </AuthShell>
  );
}
