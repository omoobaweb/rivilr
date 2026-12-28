import Link from "next/link";
import { AuthForm } from "@/components/auth-form";
import { isFirebaseConfigured } from "@/lib/firebase/config";
import { isDatabaseConfigured } from "@/lib/neon";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default function ForgotPasswordPage() {
  if (!isFirebaseConfigured() || !isDatabaseConfigured()) redirect("/setup");
  return <main className="auth-shell"><section className="auth-card">
    <Link className="auth-brand" href="/">rivilr<span>.</span></Link>
    <div className="auth-eyebrow">ACCOUNT RECOVERY</div><h1>Reset your password</h1>
    <p className="auth-subtitle">We’ll email you a secure password reset link.</p>
    <AuthForm mode="forgot" />
    <p className="auth-switch"><Link href="/login">Back to sign in</Link></p>
  </section><aside className="auth-aside"><div className="auth-aside-mark">R.</div><p>Your research workspace is waiting for you.</p><span>SECURE ACCOUNT RECOVERY</span></aside></main>;
}