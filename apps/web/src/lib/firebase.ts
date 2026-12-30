"use client";

import {
  getAuth,
  signInWithPopup,
  GoogleAuthProvider,
  signOut,
  onAuthStateChanged,
  User,
  UserCredential,
  Auth,
} from "firebase/auth";
import { getApp, getApps, initializeApp, FirebaseApp } from "firebase/app";

// --- Firebase init --------------------------------------------------------

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

const hasValidConfig = firebaseConfig.apiKey &&
  firebaseConfig.authDomain &&
  firebaseConfig.projectId &&
  !firebaseConfig.apiKey.includes("your-");

let app: FirebaseApp | null = null;
let auth: Auth | null = null;

if (hasValidConfig) {
  try {
    app = getApps().length ? getApp() : initializeApp(firebaseConfig);
    auth = getAuth(app);
  } catch (e) {
    console.error("Firebase initialization failed:", e);
  }
} else {
  console.warn("Firebase not configured. Add credentials to .env.local");
}

// --- Auth state (single subscription, no per-route re-mount) -----------------

let authSub: ((user: User | null) => void) | null = null;

export function subscribeAuth(cb: (user: User | null) => void) {
  if (!auth) {
    // No auth available - call back with null immediately
    cb(null);
    return () => {};
  }

  // Only one subscription ever; the first to register wins
  if (authSub) {
    authSub = cb;
    return;
  }
  authSub = cb;
  const unsubscribe = onAuthStateChanged(auth, cb);
  return () => {
    unsubscribe();
    authSub = null;
  };
}

export function getAuthState(): User | null {
  return auth?.currentUser || null;
}

export async function getIdToken(): Promise<string | null> {
  return (await auth?.currentUser?.getIdToken()) ?? null;
}

// --- Cross-origin sign-in handler (no popup-blocking issues) -----------------

export async function googleSignIn(): Promise<UserCredential> {
  if (!auth) {
    throw new Error("Firebase Auth is not configured. Check .env.local");
  }
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({
    prompt: "select_account", // force account selection UI
  });
  return signInWithPopup(auth, provider);
}

export async function googleSignOut(): Promise<void> {
  if (!auth) {
    throw new Error("Firebase Auth is not configured. Check .env.local");
  }
  await signOut(auth);
}

// --- Error code helpers ----------------------------------------------------

export function getAuthErrorMessage(errorCode: string): string {
  switch (errorCode) {
    case "auth/popup-blocked":
      return "The sign-in popup was blocked. Please allow popups for this site and try again.";
    case "auth/popup-closed-by-user":
      return "Sign-in was cancelled.";
    case "auth/unauthorized-domain":
      return "This domain is not authorized for Firebase Auth. Contact an administrator.";
    case "auth/network-request-failed":
      return "Network error. Please check your connection and try again.";
    case "auth/operation-not-allowed":
      return "Google sign-in is not enabled for this Firebase project.";
    case "auth/account-exists-with-different-credential":
      return "An account already exists with a different credential. Sign in with the method you used to create your account.";
    case "auth/user-disabled":
      return "Your account has been disabled.";
    default:
      return "Sign in failed. Please try again.";
  }
}