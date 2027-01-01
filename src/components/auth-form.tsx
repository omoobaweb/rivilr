"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { GoogleAuthProvider, createUserWithEmailAndPassword, sendEmailVerification, sendPasswordResetEmail, signInWithEmailAndPassword, signInWithPopup, updateProfile } from "firebase/auth";
import { getFirebaseAuth } from "@/lib/firebase/client";
import { formatFirebaseAuthError } from "@/lib/firebase/auth-errors.mjs";

type Mode = "login" | "signup" | "forgot";

export function AuthForm({ mode }: { mode: Mode }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function establishSession(user: import("firebase/auth").User) {
    const idToken = await user.getIdToken(true);
    const response = await fetch("/api/auth/session", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ idToken }) });
    const result = await response.json();
    if (!response.ok) {
      const detail = typeof result.error === "string" ? result.error : "The server rejected the sign-in session.";
      throw new Error(`Your Firebase sign-in succeeded, but RIVILR could not create your workspace session (HTTP ${response.status}). ${detail}`);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(""); setNotice("");
    if (!email.trim()) return setError("Enter your email address.");
    if ((mode === "login" || mode === "signup") && password.length < 8) return setError("Password must be at least 8 characters.");
    setBusy(true);
    try {
      const auth = getFirebaseAuth();
      if (mode === "signup") {
        const credential = await createUserWithEmailAndPassword(auth, email.trim(), password);
        if (name.trim()) await updateProfile(credential.user, { displayName: name.trim() });
        await sendEmailVerification(credential.user);
        await establishSession(credential.user);
        router.replace("/workspace"); router.refresh();
      } else if (mode === "login") {
        const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
        await establishSession(credential.user);
        router.replace("/workspace"); router.refresh();
      } else {
        await sendPasswordResetEmail(auth, email.trim(), { url: window.location.origin + "/login", handleCodeInApp: false });
        setNotice("If an account exists for that address, a password reset email has been sent. Follow the secure link in the email to choose a new password.");
      }
    } catch (cause) {
      setError(formatFirebaseAuthError(cause));
    } finally { setBusy(false); }
  }

  async function googleSignIn() {
    setError(""); setBusy(true);
    try {
      const credential = await signInWithPopup(getFirebaseAuth(), new GoogleAuthProvider());
      await establishSession(credential.user);
      router.replace("/workspace"); router.refresh();
    } catch (cause) {
      setError(formatFirebaseAuthError(cause));
    } finally { setBusy(false); }
  }

  const isForgot = mode === "forgot";
  const isSignup = mode === "signup";
  return <form className="auth-form" onSubmit={submit}>
    {isSignup && <label>Full name<input autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} placeholder="Your name" required maxLength={100}/></label>}
    <label>Email address<input type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" required/></label>
    {!isForgot && <label>Password<input type="password" autoComplete={isSignup ? "new-password" : "current-password"} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 8 characters" minLength={8} required/></label>}
    {mode === "login" && <div className="auth-form-meta"><span>Secure sign-in</span><Link href="/forgot-password">Forgot password?</Link></div>}
    {error && <p className="auth-message error" role="alert">{error}</p>}
    {notice && <p className="auth-message success" role="status">{notice}</p>}
    <button className="auth-submit" disabled={busy}>{busy ? "Please wait…" : isSignup ? "Create account" : isForgot ? "Send reset link" : "Sign in"}</button>
    {(mode === "login" || mode === "signup") && <>
      <div className="auth-divider"><span>or continue with</span></div>
      <button className="auth-google" type="button" disabled={busy} onClick={googleSignIn}><svg className="google-logo" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.74 7.18l7.26 5.64c4.24-3.92 6.68-9.7 6.68-17.29Z"/><path fill="#FBBC05" d="M10.53 28.59A14.4 14.4 0 0 1 9.75 24c0-1.59.28-3.13.78-4.59l-7.98-6.19A23.9 23.9 0 0 0 0 24c0 3.87.93 7.54 2.56 10.78l7.97-6.19Z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.91-5.79l-7.26-5.64c-2.01 1.35-4.6 2.15-8.65 2.15-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 43.62 14.62 48 24 48Z"/></svg> Continue with Google</button>
    </>}
  </form>;
}
