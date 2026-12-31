"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  getAuthErrorMessage,
  reloadCurrentUser,
  resendVerificationEmail,
} from "../../lib/firebase";
import { useAuth } from "../../components/AuthContext";
import { AuthAlert, AuthShell, extractAuthErrorCode } from "../../components/AuthShell";

function VerifyEmailContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get("redirect") || "/dashboard";
  const { status, user, signOut } = useAuth();

  const [checking, setChecking] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  useEffect(() => {
    if (user?.emailVerified) {
      router.replace(redirectTo);
    }
  }, [user, redirectTo, router]);

  const handleCheckVerification = async () => {
    setChecking(true);
    setError(null);
    setInfo(null);
    try {
      const updatedUser = await reloadCurrentUser();
      if (updatedUser?.emailVerified) {
        router.replace(redirectTo);
        router.refresh();
        return;
      }
      setInfo(
        "Your email is not verified yet. Please click the verification link in your inbox, then check again."
      );
    } catch (err) {
      setError(getAuthErrorMessage(extractAuthErrorCode(err)));
    } finally {
      setChecking(false);
    }
  };

  const handleResend = async () => {
    setResending(true);
    setError(null);
    setInfo(null);
    try {
      await resendVerificationEmail();
      setInfo("A new verification email has been sent. Please check your inbox and spam folder.");
    } catch (err) {
      setError(getAuthErrorMessage(extractAuthErrorCode(err)));
    } finally {
      setResending(false);
    }
  };

  const handleSwitchAccount = async () => {
    await signOut();
    router.replace("/login");
  };

  return (
    <AuthShell
      title="Verify your email"
      subtitle="Confirm your email address to activate your Resumora account and access your workspace."
      topAction={{ label: "Back to sign in", href: "/login" }}
      footer={
        <span>
          Need help? <Link href="/login">Return to sign in</Link>
        </span>
      }
    >
      {error && <AuthAlert variant="error" message={error} />}
      {info && <AuthAlert variant="info" message={info} />}

      {status === "checking" ? (
        <div className="resumora-verify-box">
          <span>Checking your session...</span>
        </div>
      ) : user ? (
        <div className="resumora-auth-form">
          <div className="resumora-verify-box">
            <span className="resumora-field-label">Verification link sent to</span>
            <span className="resumora-verify-email">{user.email}</span>
            <p className="resumora-auth-subtitle">
              Open the email from Resumora and click the verification link, then return here to
              continue.
            </p>
          </div>

          <button
            type="button"
            className="resumora-primary-btn"
            onClick={handleCheckVerification}
            disabled={checking || resending}
          >
            {checking && <span className="resumora-spinner" aria-hidden="true" />}
            <span>{checking ? "Checking status..." : "I've verified my email"}</span>
          </button>

          <button
            type="button"
            className="resumora-secondary-btn"
            onClick={handleResend}
            disabled={checking || resending}
          >
            {resending && (
              <span className="resumora-spinner resumora-spinner--dark" aria-hidden="true" />
            )}
            <span>{resending ? "Sending email..." : "Resend verification email"}</span>
          </button>

          <button
            type="button"
            className="resumora-secondary-btn"
            onClick={handleSwitchAccount}
            disabled={checking || resending}
          >
            Sign out &amp; use another account
          </button>
        </div>
      ) : (
        <div className="resumora-auth-form">
          <AuthAlert
            variant="info"
            message="Sign in to view your email verification status or request a new verification link."
          />
          <Link href="/login" className="resumora-primary-btn">
            Go to sign in
          </Link>
        </div>
      )}
    </AuthShell>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={null}>
      <VerifyEmailContent />
    </Suspense>
  );
}
