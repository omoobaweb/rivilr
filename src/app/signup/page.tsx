import Link from "next/link";
import { AuthForm } from "@/components/auth-form";
import { isFirebaseConfigured } from "@/lib/firebase/config";
import { isDatabaseConfigured } from "@/lib/neon";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default function SignupPage() {
  if (!isFirebaseConfigured() || !isDatabaseConfigured()) redirect("/setup");
  return <main className="auth-shell"><section className="auth-card">
    <Link className="auth-brand" href="/">rivilr<span>.</span></Link>
    <div className="auth-eyebrow">GET STARTED</div><h1>Create your account</h1>
    <p className="auth-subtitle">Your research workspace starts here.</p>
    <AuthForm mode="signup" />
    <p className="auth-switch">Already have an account? <Link href="/login">Sign in</Link></p>
  </section><aside className="auth-aside"><div className="auth-aside-mark">R.</div><p>Bring surveys, statistics and visual stories into one workspace.</p><span>TURN DATA INTO DECISIONS</span></aside></main>;
}