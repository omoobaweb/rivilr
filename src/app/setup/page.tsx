import Link from "next/link";

export default function SetupPage() {
  return <main className="setup-shell"><div className="setup-card">
    <Link className="auth-brand" href="/">rivilr<span>.</span></Link>
    <div className="auth-eyebrow">ONE-TIME SETUP</div><h1>Connect your workspace</h1>
    <p>RIVILR identity and project storage are powered by Supabase. Add these public project settings to your deployment environment to enable account creation, sign-in and persistent projects.</p>
    <div className="setup-code"><strong>NEXT_PUBLIC_SUPABASE_URL</strong><strong>NEXT_PUBLIC_SUPABASE_ANON_KEY</strong></div>
    <p className="setup-note">Use the Supabase project URL and publishable/anon key. Never place a service-role key in browser-visible environment variables.</p>
    <a href="https://supabase.com/dashboard" target="_blank" rel="noreferrer">Open Supabase dashboard ↗</a>
  </div></main>;
}
