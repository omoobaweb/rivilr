import Link from "next/link";

export default function SetupPage() {
  return <main className="setup-shell"><div className="setup-card">
    <Link className="auth-brand" href="/">rivilr<span>.</span></Link>
    <div className="auth-eyebrow">ONE-TIME SETUP</div><h1>Connect your workspace</h1>
    <p>RIVILR uses Firebase Authentication for secure sign-in and Neon PostgreSQL for organisations and project data. Configure the following environment variables in your local environment and deployment settings.</p>
    <div className="setup-code">
      <strong>NEXT_PUBLIC_FIREBASE_API_KEY</strong><strong>NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN</strong>
      <strong>NEXT_PUBLIC_FIREBASE_PROJECT_ID</strong><strong>NEXT_PUBLIC_FIREBASE_APP_ID</strong>
      <strong>FIREBASE_PROJECT_ID</strong><strong>FIREBASE_CLIENT_EMAIL</strong>
      <strong>FIREBASE_PRIVATE_KEY</strong><strong>DATABASE_URL</strong>
    </div>
    <p className="setup-note">Firebase web settings are public configuration. Firebase service-account values and the Neon connection string are server-only secrets. Never expose them through NEXT_PUBLIC variables or commit them.</p>
    <p><a href="https://console.firebase.google.com/" target="_blank" rel="noreferrer">Open Firebase console ↗</a></p>
    <p><a href="https://console.neon.tech/" target="_blank" rel="noreferrer">Open Neon console ↗</a></p>
  </div></main>;
}