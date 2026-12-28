import Link from "next/link";
import { AuthForm } from "@/components/auth-form";
import { isFirebaseConfigured } from "@/lib/firebase/config";
import { isDatabaseConfigured } from "@/lib/neon";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default function LoginPage() {
  if (!isFirebaseConfigured() || !isDatabaseConfigured()) redirect("/setup");
  return <main className="auth-shell"><section className="auth-card">
    <Link className="auth-brand" href="/">rivilr<span>.</span></Link>
    <div className="auth-eyebrow">WELCOME BACK</div><h1>Sign in to your workspace</h1>
    <p className="auth-subtitle">Pick up where your research left off.</p>
    <AuthForm mode="login" />
    <p className="auth-switch">New to RIVILR? <Link href="/signup">Create an account</Link></p>
  </section><aside className="auth-aside"><div className="auth-aside-mark">R.</div><p>Good research starts with a clear view of your data.</p><span>CREATE · COLLECT · ANALYSE · VISUALISE</span></aside></main>;
}