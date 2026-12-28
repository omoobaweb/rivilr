import Link from "next/link";
import { AuthForm } from "@/components/auth-form";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { redirect } from "next/navigation";

export default function ResetPasswordPage() {
  if (!isSupabaseConfigured()) redirect("/setup");
  return <main className="auth-shell"><section className="auth-card">
    <Link className="auth-brand" href="/">rivilr<span>.</span></Link>
    <div className="auth-eyebrow">SECURE ACCOUNT RECOVERY</div><h1>Choose a new password</h1>
    <p className="auth-subtitle">Use at least 8 characters for your new password.</p>
    <AuthForm mode="reset" />
  </section><aside className="auth-aside"><div className="auth-aside-mark">R.</div><p>Keep your research workspace secure.</p><span>RIVILR ACCOUNT</span></aside></main>;
}
