"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  emailSignUp,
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

function SignupContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get("redirect") || "/dashboard";
  const { status } = useAuth();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loadingMethod, setLoadingMethod] = useState<"email" | "google" | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const currentUser = getAuthState();
    if ((status === "signed-in" || currentUser) && currentUser?.emailVerified) {
      router.replace(redirectTo);
    }
  }, [status, redirectTo, router]);

  const rules = useMemo(
    () => ({
      minLength: password.length >= 8,
      hasUpper: /[A-Z]/.test(password),
      hasNumber: /\d/.test(password),
      matches: password.length > 0 && password === confirmPassword,
    }),
    [password, confirmPassword]
  );

  const isPasswordValid =
    rules.minLength && rules.hasUpper && rules.hasNumber && rules.matches;

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) {
      setError("Please enter your full name.");
      return;
    }
    if (!email.trim()) {
      setError("Please enter a valid email address.");
      return;
    }
    if (!rules.minLength || !rules.hasUpper || !rules.hasNumber) {
      setError("Please meet all password requirements before continuing.");
      return;
    }
    if (!rules.matches) {
      setError("Passwords do not match. Please re-enter your confirmation password.");
      return;
    }

    setLoadingMethod("email");
    setError(null);
    try {
      await emailSignUp(fullName, email, password);
      const nextUrl =
        redirectTo !== "/dashboard"
          ? `/verify-email?redirect=${encodeURIComponent(redirectTo)}`
          : "/verify-email";
      router.replace(nextUrl);
    } catch (err) {
      setError(getAuthErrorMessage(extractAuthErrorCode(err)));
    } finally {
      setLoadingMethod(null);
    }
  };

  const handleGoogleSignUp = async () => {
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

  const loginHref =
    redirectTo !== "/dashboard"
      ? `/login?redirect=${encodeURIComponent(redirectTo)}`
      : "/login";

  return (
    <AuthShell
      title="Create your account"
      subtitle="Start building tailored, ATS-optimized resumes in minutes."
      footer={
        <span>
          Already have an account? <Link href={loginHref}>Sign in</Link>
        </span>
      }
    >
      {error && <AuthAlert variant="error" message={error} />}

      <form className="resumora-auth-form" onSubmit={handleSignUp} noValidate>
        <div className="resumora-field">
          <label htmlFor="signup-name" className="resumora-field-label">
            Full name
          </label>
          <input
            id="signup-name"
            type="text"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Alex Morgan"
            autoComplete="name"
            required
            disabled={loadingMethod !== null}
            className="resumora-input"
          />
        </div>

        <div className="resumora-field">
          <label htmlFor="signup-email" className="resumora-field-label">
            Email address
          </label>
          <input
            id="signup-email"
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
          id="signup-password"
          label="Password"
          value={password}
          onChange={setPassword}
          placeholder="Create a strong password"
          autoComplete="new-password"
          disabled={loadingMethod !== null}
          ariaDescribedBy="signup-password-rules"
        />

        <PasswordField
          id="signup-confirm-password"
          label="Confirm password"
          value={confirmPassword}
          onChange={setConfirmPassword}
          placeholder="Re-enter your password"
          autoComplete="new-password"
          disabled={loadingMethod !== null}
          ariaDescribedBy="signup-password-rules"
        />

        <div
          id="signup-password-rules"
          className="resumora-password-rules"
          aria-live="polite"
        >
          <span className={`resumora-password-rule ${rules.minLength ? "is-met" : ""}`}>
            <span className="resumora-password-rule-dot" aria-hidden="true" />
            At least 8 characters
          </span>
          <span className={`resumora-password-rule ${rules.hasUpper ? "is-met" : ""}`}>
            <span className="resumora-password-rule-dot" aria-hidden="true" />
            One uppercase letter
          </span>
          <span className={`resumora-password-rule ${rules.hasNumber ? "is-met" : ""}`}>
            <span className="resumora-password-rule-dot" aria-hidden="true" />
            One number
          </span>
          <span className={`resumora-password-rule ${rules.matches ? "is-met" : ""}`}>
            <span className="resumora-password-rule-dot" aria-hidden="true" />
            Passwords match
          </span>
        </div>

        <button
          type="submit"
          className="resumora-primary-btn"
          disabled={loadingMethod !== null || (password.length > 0 && !isPasswordValid)}
        >
          {loadingMethod === "email" && (
            <span className="resumora-spinner" aria-hidden="true" />
          )}
          <span>{loadingMethod === "email" ? "Creating account..." : "Create account"}</span>
        </button>
      </form>

      <div className="resumora-divider">
        <span>or continue with</span>
      </div>

      <GoogleAuthButton
        label="Sign up with Google"
        loadingLabel="Connecting to Google..."
        isLoading={loadingMethod === "google"}
        disabled={loadingMethod !== null}
        onClick={handleGoogleSignUp}
      />
    </AuthShell>
  );
}

export default function SignupPage() {
  return (
    <Suspense fallback={null}>
      <SignupContent />
    </Suspense>
  );
}
