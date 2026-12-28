import Link from "next/link";

export default function ResetPasswordPage() {
  return <main className="auth-shell"><section className="auth-card">
    <Link className="auth-brand" href="/">rivilr<span>.</span></Link>
    <div className="auth-eyebrow">SECURE ACCOUNT RECOVERY</div><h1>Reset your password</h1>
    <p className="auth-subtitle">Use the secure password-reset link sent to your email. Firebase will guide you through choosing a new password.</p>
    <p className="auth-switch"><Link href="/login">Back to sign in</Link></p>
  </section><aside className="auth-aside"><div className="auth-aside-mark">R.</div><p>Keep your research workspace secure.</p><span>RIVILR ACCOUNT</span></aside></main>;
}