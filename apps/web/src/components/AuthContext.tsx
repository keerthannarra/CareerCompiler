"use client";

import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { getAuthState, subscribeAuth, googleSignOut } from "../lib/firebase";
import { User } from "firebase/auth";

interface AuthContextValue {
  status: "checking" | "signed-in" | "signed-out";
  user: User | null;
  displayName: string;
  error: string | null;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<"checking" | "signed-in" | "signed-out">("checking");
  const [user, setUser] = useState<User | null>(null);
  const [displayName, setDisplayName] = useState<string>("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const cleanup = subscribeAuth((nextUser) => {
      setUser(nextUser);
      if (nextUser) {
        setStatus("signed-in");
        setError(null);
        if (nextUser.displayName) {
          setDisplayName(nextUser.displayName);
        } else if (nextUser.email) {
          setDisplayName(nextUser.email.split("@")[0]);
        }
      } else {
        setStatus("signed-out");
      }
    });

    return () => {
      cleanup?.();
    };
  }, []);

  // Initialize on mount
  useEffect(() => {
    const initialUser = getAuthState();
    if (initialUser) {
      setUser(initialUser);
      setStatus("signed-in");
      if (initialUser.displayName) {
        setDisplayName(initialUser.displayName);
      } else if (initialUser.email) {
        setDisplayName(initialUser.email.split("@")[0]);
      }
    }
  }, []);

  const handleSignOut = async () => {
    try {
      await googleSignOut();
      setUser(null);
      setStatus("signed-out");
    } catch {
      setError("Failed to sign out");
    }
  };

  const value = {
    status,
    user,
    displayName,
    error,
    signOut: handleSignOut,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}

export default AuthContext;