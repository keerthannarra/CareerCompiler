"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { getAuthErrorMessage, getAuthState, googleSignIn } from "../../lib/firebase";

export default function LoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get("redirect") || "/dashboard";
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (getAuthState()) router.replace(redirectTo);
  }, [redirectTo, router]);

  const handleSignIn = async () => {
    setLoading(true);
    setError(null);
    try {
      await googleSignIn();
      router.replace(redirectTo);
      router.refresh();
    } catch (err) {
      const code = err instanceof Error && "code" in err ? String(err.code) : "unknown";
      setError(getAuthErrorMessage(code));
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-page">
      <section className="auth-card">
        <div className="auth-brand">CC</div>
        <h1>Welcome to CareerCompiler</h1>
        <p>Sign in to continue to your private resume workspace.</p>
        {error && <div className="auth-error" role="alert">{error}</div>}
        <button className="auth-google-button" onClick={handleSignIn} disabled={loading}>
          {loading ? "Signing in..." : "Continue with Google"}
        </button>
      </section>
    </main>
  );
}
