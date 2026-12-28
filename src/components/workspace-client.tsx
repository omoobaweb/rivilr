"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getFirebaseAuth } from "@/lib/firebase/client";
import { signOut as firebaseSignOut } from "firebase/auth";

type Project = { id: string; organisation_id: string; name: string; description: string | null; status: "active" | "archived"; created_at: string; updated_at: string };

export function WorkspaceClient({ organisationId, organisationName, role, email, initialProjects }:{ organisationId: string; organisationName: string; role: string; email: string; initialProjects: Project[] }) {
  const router = useRouter();
  const [projects, setProjects] = useState(initialProjects);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function createProject(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setNotice(""); setBusy(true);
    try {
      const response = await fetch("/api/projects", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ organisation_id: organisationId, name, description }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Could not create project.");
      setProjects((current) => [result.project, ...current]); setName(""); setDescription(""); setNotice("Project created."); router.refresh();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not create project."); }
    finally { setBusy(false); }
  }

  async function updateProject(project: Project, changes: { name?: string; status?: "active" | "archived" }) {
    setError(""); setNotice("");
    try {
      const response = await fetch("/api/projects/" + project.id, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(changes) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Could not update project.");
      setProjects((current) => current.map((item) => item.id === project.id ? result.project : item)); setNotice("Project updated.");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not update project."); }
  }

  async function deleteProject(project: Project) {
    if (!window.confirm("Delete “" + project.name + "”? This cannot be undone.")) return;
    setError(""); setNotice("");
    try {
      const response = await fetch("/api/projects/" + project.id, { method: "DELETE" }); const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Could not delete project.");
      setProjects((current) => current.filter((item) => item.id !== project.id)); setNotice("Project deleted.");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not delete project."); }
  }

  async function signOut() {
    await fetch("/api/auth/session", { method: "DELETE" });
    try { await firebaseSignOut(getFirebaseAuth()); } catch { /* The server session is already cleared. */ }
    router.replace("/login"); router.refresh();
  }

  return <main className="workspace-shell">
    <header className="workspace-topbar"><Link className="auth-brand" href="/">rivilr<span>.</span></Link><div className="workspace-user"><span>{email}</span><button onClick={signOut}>Sign out</button></div></header>
    <section className="workspace-content">
      <div className="workspace-heading"><div><div className="auth-eyebrow">YOUR WORKSPACE</div><h1>{organisationName}</h1><p>Manage your research projects and invite your work to take shape.</p></div><span className="role-pill">{role}</span></div>
      {error && <p className="workspace-alert error" role="alert">{error}</p>}
      {notice && <p className="workspace-alert success" role="status">{notice}</p>}
      <section className="project-create-card">
        <div><div className="auth-eyebrow">NEW PROJECT</div><h2>Start something meaningful</h2><p>Create a project to organise datasets, surveys and analysis as they become available.</p></div>
        <form onSubmit={createProject} className="project-form">
          <label>Project name<input value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. Customer experience study" minLength={2} maxLength={80} required/></label>
          <label>Description <span>(optional)</span><input value={description} onChange={(event) => setDescription(event.target.value)} placeholder="What is this project about?" maxLength={500}/></label>
          <button disabled={busy}>{busy ? "Creating…" : "Create project"}</button>
        </form>
      </section>
      <div className="projects-heading"><div><h2>Your projects</h2><p>{projects.length} {projects.length === 1 ? "project" : "projects"} in this organisation</p></div></div>
      {projects.length === 0 ? <div className="projects-empty"><div className="empty-mark">R.</div><h3>Your first project starts here</h3><p>Create a project above. Your workspace will keep it here so you can return to it later.</p></div> :
        <div className="projects-grid">{projects.map((project) => <article className="project-card" key={project.id}>
          <div className="project-card-top"><span className="project-symbol">R</span><span className={"project-status " + project.status}>{project.status}</span></div>
          <h3>{project.name}</h3><p>{project.description || "No description added."}</p>
          <div className="project-card-meta">Updated {new Date(project.updated_at).toLocaleDateString()}</div>
          <div className="project-card-actions">
            <Link className="project-open-link" href={"/workspace/projects/" + project.id}>Open datasets</Link>
            <button onClick={() => { const next = window.prompt("Rename project", project.name); if (next?.trim()) void updateProject(project, { name: next }); }}>Rename</button>
            <button onClick={() => void updateProject(project, { status: project.status === "active" ? "archived" : "active" })}>{project.status === "active" ? "Archive" : "Restore"}</button>
            {role === "owner" && <button className="danger-action" onClick={() => void deleteProject(project)}>Delete</button>}
          </div>
        </article>)}</div>}
      <p className="workspace-footnote">Project permissions are verified by server-side organisation membership checks on every request.</p>
    </section>
  </main>;
}