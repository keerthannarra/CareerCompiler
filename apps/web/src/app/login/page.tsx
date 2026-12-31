"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  emailSignIn,
  getAuthErrorMessage,
  getAuthState,
  googleSignIn,
} from "../../lib/firebase";
import { useAuth } from "../../components/AuthContext";
import {
  AuthAlert,
  AuthShell,
  extractAuthErrorCode,
  GoogleAuthButton,
  PasswordField,
} from "../../components/AuthShell";

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get("redirect") || "/dashboard";
  const { status } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loadingMethod, setLoadingMethod] = useState<"email" | "google" | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (status === "signed-in" || getAuthState()) {
      router.replace(redirectTo);
    }
  }, [status, redirectTo, router]);

  const handleEmailSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError("Please enter both your email address and password.");
      return;
    }

    setLoadingMethod("email");
    setError(null);
    try {
      const credential = await emailSignIn(email, password);
      if (!credential.user.emailVerified) {
        const nextUrl =
          redirectTo !== "/dashboard"
            ? `/verify-email?redirect=${encodeURIComponent(redirectTo)}`
            : "/verify-email";
        router.replace(nextUrl);
        return;
      }
      router.replace(redirectTo);
      router.refresh();
    } catch (err) {
      setError(getAuthErrorMessage(extractAuthErrorCode(err)));
    } finally {
      setLoadingMethod(null);
    }
  };

  const handleGoogleSignIn = async () => {
    setLoadingMethod("google");
    setError(null);
    try {
      await googleSignIn();
      router.replace(redirectTo);
      router.refresh();
    } catch (err) {
      setError(getAuthErrorMessage(extractAuthErrorCode(err)));
    } finally {
      setLoadingMethod(null);
    }
  };

  const signupHref =
    redirectTo !== "/dashboard"
      ? `/signup?redirect=${encodeURIComponent(redirectTo)}`
      : "/signup";

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to your Resumora workspace to tailor resumes and track ATS match scores."
      footer={
        <span>
          Don&apos;t have an account? <Link href={signupHref}>Create an account</Link>
        </span>
      }
    >
      {error && <AuthAlert variant="error" message={error} />}

      <form className="resumora-auth-form" onSubmit={handleEmailSignIn} noValidate>
        <div className="resumora-field">
          <label htmlFor="login-email" className="resumora-field-label">
            Email address
          </label>
          <input
            id="login-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@company.com"
            autoComplete="email"
            required
            disabled={loadingMethod !== null}
            className="resumora-input"
          />
        </div>

        <PasswordField
          id="login-password"
          label="Password"
          value={password}
          onChange={setPassword}
          placeholder="Enter your password"
          autoComplete="current-password"
          disabled={loadingMethod !== null}
          rightAction={
            <Link href="/forgot-password" className="resumora-field-link">
              Forgot password?
            </Link>
          }
        />

        <button
          type="submit"
          className="resumora-primary-btn"
          disabled={loadingMethod !== null}
        >
          {loadingMethod === "email" && (
            <span className="resumora-spinner" aria-hidden="true" />
          )}
          <span>{loadingMethod === "email" ? "Signing in..." : "Sign in"}</span>
        </button>
      </form>

      <div className="resumora-divider">
        <span>or continue with</span>
      </div>

      <GoogleAuthButton
        label="Continue with Google"
        loadingLabel="Signing in with Google..."
        isLoading={loadingMethod === "google"}
        disabled={loadingMethod !== null}
        onClick={handleGoogleSignIn}
      />
    </AuthShell>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginContent />
    </Suspense>
  );
}
