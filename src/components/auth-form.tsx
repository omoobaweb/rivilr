"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { GoogleAuthProvider, createUserWithEmailAndPassword, sendEmailVerification, sendPasswordResetEmail, signInWithEmailAndPassword, signInWithPopup, updateProfile } from "firebase/auth";
import { getFirebaseAuth } from "@/lib/firebase/client";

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
    if (!response.ok) throw new Error(result.error ?? "Could not establish your session.");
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
      const message = cause instanceof Error ? cause.message : "Something went wrong. Please try again.";
      setError(message.replace(/^Firebase: /, "").replace(/ \(auth\/[\w-]+\)\.?$/, ""));
    } finally { setBusy(false); }
  }

  async function googleSignIn() {
    setError(""); setBusy(true);
    try {
      const credential = await signInWithPopup(getFirebaseAuth(), new GoogleAuthProvider());
      await establishSession(credential.user);
      router.replace("/workspace"); router.refresh();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Google sign-in is unavailable."); setBusy(false); }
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
      <button className="auth-google" type="button" disabled={busy} onClick={googleSignIn}><strong>G</strong> Continue with Google</button>
    </>}
  </form>;
}