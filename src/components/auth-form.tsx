"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

type Mode = "login" | "signup" | "forgot" | "reset";

export function AuthForm({ mode }: { mode: Mode }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");
    if (mode !== "forgot" && mode !== "reset" && !email.trim()) return setError("Enter your email address.");
    if ((mode === "login" || mode === "signup" || mode === "reset") && password.length < 8) return setError("Password must be at least 8 characters.");

    setBusy(true);
    try {
      const supabase = createClient();
      if (mode === "signup") {
        const { data, error: authError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: { full_name: name.trim() },
            emailRedirectTo: `${window.location.origin}/auth/callback`,
          },
        });
        if (authError) throw authError;
        if (data.session) router.replace("/workspace");
        else setNotice("Account created. Check your email to confirm your address, then sign in.");
      } else if (mode === "login") {
        const { error: authError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (authError) throw authError;
        router.replace("/workspace");
        router.refresh();
      } else if (mode === "forgot") {
        const { error: authError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
        });
        if (authError) throw authError;
        setNotice("If an account exists for that address, a password reset link has been sent.");
      } else {
        const { error: authError } = await supabase.auth.updateUser({ password });
        if (authError) throw authError;
        setNotice("Your password has been updated. You can continue to your workspace.");
        window.setTimeout(() => router.replace("/workspace"), 900);
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function googleSignIn() {
    setError("");
    setBusy(true);
    try {
      const supabase = createClient();
      const { error: authError } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: `${window.location.origin}/auth/callback` },
      });
      if (authError) throw authError;
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Google sign-in is unavailable.");
      setBusy(false);
    }
  }

  const isReset = mode === "reset";
  const isForgot = mode === "forgot";
  const isSignup = mode === "signup";

  return <form className="auth-form" onSubmit={submit}>
    {isSignup && <label>Full name<input autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} placeholder="Your name" required maxLength={100}/></label>}
    {!isReset && <label>Email address<input type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" required/></label>}
    {!isForgot && <label>{isReset ? "New password" : "Password"}<input type="password" autoComplete={isSignup ? "new-password" : isReset ? "new-password" : "current-password"} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 8 characters" minLength={8} required/></label>}
    {mode === "login" && <div className="auth-form-meta"><span>Secure sign-in</span><Link href="/forgot-password">Forgot password?</Link></div>}
    {error && <p className="auth-message error" role="alert">{error}</p>}
    {notice && <p className="auth-message success" role="status">{notice}</p>}
    <button className="auth-submit" disabled={busy}>{busy ? "Please wait…" : isSignup ? "Create account" : isForgot ? "Send reset link" : isReset ? "Update password" : "Sign in"}</button>
    {(mode === "login" || mode === "signup") && <>
      <div className="auth-divider"><span>or continue with</span></div>
      <button className="auth-google" type="button" disabled={busy} onClick={googleSignIn}><strong>G</strong> Continue with Google</button>
    </>}
  </form>;
}
