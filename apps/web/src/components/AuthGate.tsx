"use client";

import { onAuthStateChanged, signInWithPopup, GoogleAuthProvider, signOut, User } from "firebase/auth";
import { useEffect, useState } from "react";
import { auth } from "../lib/firebase";

export function AuthGate({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const originalFetch = window.fetch.bind(window);

    window.fetch = async (input, init) => {
      const token = await auth.currentUser?.getIdToken();
      const headers = new Headers(init?.headers);
      if (token) headers.set("Authorization", `Bearer ${token}`);

      return originalFetch(input, { ...init, headers });
    };

    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setLoading(false);
    });

    return () => {
      window.fetch = originalFetch;
      unsubscribe();
    };
  }, []);

  if (loading) {
    return <main style={{ padding: "2rem" }}>Checking authentication...</main>;
  }

  if (!user) {
    return (
      <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: "2rem" }}>
        <section style={{ maxWidth: "28rem", textAlign: "center" }}>
          <h1>Sign in to CareerCompiler</h1>
          <p>Use your Google account to access your resume workspace.</p>
          <button onClick={() => signInWithPopup(auth, new GoogleAuthProvider())}>
            Continue with Google
          </button>
        </section>
      </main>
    );
  }

  return (
    <>
      <button
        onClick={() => signOut(auth)}
        style={{ position: "fixed", right: "1rem", top: "1rem", zIndex: 1000 }}
      >
        Sign out
      </button>
      {children}
    </>
  );
}
