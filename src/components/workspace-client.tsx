"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity, ArrowRight, BarChart3, Bell, ChevronDown, CircleHelp,
  Database, FileBarChart2, FilePlus2, FolderKanban, LayoutDashboard,
  LogOut, MoreHorizontal, Plus, Search, Settings2, Sparkles, Upload,
  Users, X
} from "lucide-react";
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
  const [showCreate, setShowCreate] = useState(false);
  const activeProjects = projects.filter((project) => project.status === "active");
  const firstProject = activeProjects[0] ?? projects[0];

  async function createProject(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setNotice(""); setBusy(true);
    try {
      const response = await fetch("/api/projects", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ organisation_id: organisationId, name, description }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Could not create project.");
      setProjects((current) => [result.project, ...current]); setName(""); setDescription(""); setNotice("Project created."); setShowCreate(false); router.refresh();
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

  return <main className="app-shell">
    <aside className="sidebar">
      <Link className="brand" href="/workspace"><span className="brand-mark"><span /></span><span>rivilr<span className="brand-period">.</span><small>DATA INTELLIGENCE</small></span></Link>
      <div className="workspace-switch"><span className="workspace-avatar">{organisationName.slice(0,1).toUpperCase()}</span><span className="workspace-copy"><strong>{organisationName}</strong><small>{role} workspace</small></span><ChevronDown size={15}/></div>
      <div className="nav-label">WORKSPACE</div>
      <nav className="nav-list" aria-label="Main navigation">
        <Link className="nav-item active" href="/workspace" aria-current="page" title="Overview"><LayoutDashboard size={18}/><span>Overview</span></Link>
        <a className="nav-item" href="#projects" title="Projects"><FolderKanban size={18}/><span>Projects</span><span className="nav-count">{projects.length}</span></a>
        {firstProject && <Link className="nav-item" href={"/workspace/projects/" + firstProject.id + "/surveys"} title="Survey Studio"><FilePlus2 size={18}/><span>Survey Studio</span></Link>}
        {firstProject && <Link className="nav-item" href={"/workspace/projects/" + firstProject.id} title="Data Studio"><Database size={18}/><span>Data Studio</span></Link>}
        <div className="nav-label" style={{marginTop:18}}>INSIGHTS</div>
        {firstProject && <Link className="nav-item" href={"/workspace/projects/" + firstProject.id} title="Statistics"><Activity size={18}/><span>Statistics & analysis</span></Link>}
        {firstProject && <Link className="nav-item" href={"/workspace/projects/" + firstProject.id} title="Visualisations"><BarChart3 size={18}/><span>Visualisations</span></Link>}
        {firstProject && <Link className="nav-item" href={"/workspace/projects/" + firstProject.id} title="Reports"><FileBarChart2 size={18}/><span>Reports</span></Link>}
      </nav>
      <div className="nav-label projects-label">YOUR PROJECTS <button aria-label="Create project" onClick={() => setShowCreate(true)}><Plus size={15}/></button></div>
      {projects.slice(0,4).map((project,index)=><Link key={project.id} className="project-link" href={"/workspace/projects/" + project.id}><span className={"project-dot " + ["violet","blue","amber","violet"][index]}/>{project.name}</Link>)}
      <div className="sidebar-bottom">
        <div className="help-card"><div className="help-icon"><CircleHelp size={17}/></div><strong>Need a hand?</strong><p>Explore your datasets, build surveys and turn results into useful insights.</p><Link href="/workspace"><span>Workspace guide</span><ArrowRight size={13}/></Link></div>
        <button className="nav-item" onClick={signOut}><LogOut size={18}/><span>Sign out</span></button>
        <div className="profile-row"><div className="profile-avatar">{(email.split("@")[0] || "U").slice(0,2).toUpperCase()}</div><div><strong>{email.split("@")[0]}</strong><small>{email}</small></div><MoreHorizontal size={18}/></div>
      </div>
    </aside>
    <section className="main-area">
      <header className="topbar"><div className="breadcrumbs"><span>Workspace</span><span className="crumb-slash">/</span><strong>Overview</strong></div><div className="top-actions"><div className="search-box"><Search size={16}/><input aria-label="Search projects" placeholder="Search your projects..." onChange={(event)=>{const value=event.target.value;document.getElementById("projects")?.querySelectorAll<HTMLElement>("[data-project-name]").forEach((node)=>{node.hidden=!node.dataset.projectName?.toLowerCase().includes(value.toLowerCase())})}}/></div><button className="icon-button" aria-label="Notifications" title="Notifications"><Bell size={18}/></button><div className="top-avatar">{(email.split("@")[0] || "U").slice(0,2).toUpperCase()}</div></div></header>
      <div className="page-content">
        <div className="welcome-row"><div><div className="eyebrow"><span className="eyebrow-dot"/> YOUR DATA, IN FOCUS</div><h1>Welcome back<span className="heading-period">.</span></h1><p className="welcome-sub">Here’s your {organisationName} workspace at a glance.</p></div><div className="date-pill"><span className="live-dot"/> {role} workspace <ChevronDown size={14}/></div></div>
        {error && <p className="workspace-alert error" role="alert">{error}</p>}{notice && <p className="workspace-alert success" role="status">{notice}</p>}
        <section className="quick-actions">
          <button className="quick-card" onClick={()=>setShowCreate(true)}><span className="quick-icon"><FolderKanban size={19}/></span><span><strong>New project</strong><small>Organise a research workflow</small></span><ArrowRight size={17}/></button>
          {firstProject ? <Link className="quick-card" href={"/workspace/projects/"+firstProject.id+"/surveys"}><span className="quick-icon mint"><FilePlus2 size={19}/></span><span><strong>Create a survey</strong><small>Build and publish a form</small></span><ArrowRight size={17}/></Link> : <button className="quick-card" onClick={()=>setShowCreate(true)}><span className="quick-icon mint"><FilePlus2 size={19}/></span><span><strong>Create a survey</strong><small>Start by creating a project</small></span><ArrowRight size={17}/></button>}
          {firstProject ? <Link className="quick-card" href={"/workspace/projects/"+firstProject.id}><span className="quick-icon lilac"><Upload size={19}/></span><span><strong>Import dataset</strong><small>Upload CSV or Excel data</small></span><ArrowRight size={17}/></Link> : <button className="quick-card" onClick={()=>setShowCreate(true)}><span className="quick-icon lilac"><Upload size={19}/></span><span><strong>Import dataset</strong><small>Start by creating a project</small></span><ArrowRight size={17}/></button>}
          <div className="quick-card"><span className="quick-icon peach"><Sparkles size={19}/></span><span><strong>AI Analyst</strong><small>Available inside a dataset</small></span><ArrowRight size={17}/></div>
        </section>
        <section className="metrics-grid">
          <div className="metric-card"><div className="metric-top"><span className="metric-icon blue"><FolderKanban size={17}/></span></div><div className="metric-label">Total projects</div><div className="metric-value">{projects.length}</div><div className="metric-foot">Across this organisation</div></div>
          <div className="metric-card"><div className="metric-top"><span className="metric-icon violet"><Activity size={17}/></span></div><div className="metric-label">Active projects</div><div className="metric-value">{activeProjects.length}</div><div className="metric-foot">Ready for new work</div></div>
          <div className="metric-card"><div className="metric-top"><span className="metric-icon mint"><Users size={17}/></span></div><div className="metric-label">Workspace role</div><div className="metric-value" style={{fontSize:20,textTransform:"capitalize"}}>{role}</div><div className="metric-foot">Your current access level</div></div>
          <div className="metric-card"><div className="metric-top"><span className="metric-icon orange"><Database size={17}/></span></div><div className="metric-label">Organisation</div><div className="metric-value" style={{fontSize:17}}>{organisationName.length>15?organisationName.slice(0,14)+"…":organisationName}</div><div className="metric-foot">Your active workspace</div></div>
        </section>
        {showCreate && <section className="panel" style={{marginBottom:18}}><div className="panel-heading"><div><div className="panel-kicker">NEW PROJECT</div><h2>Create a project</h2><p>Projects keep datasets, surveys and analysis together.</p></div><button className="more-button" onClick={()=>setShowCreate(false)} aria-label="Close project form"><X size={18}/></button></div><form onSubmit={createProject} className="project-form" style={{marginTop:18}}><label>Project name<input value={name} onChange={(event)=>setName(event.target.value)} placeholder="e.g. Customer experience study" minLength={2} maxLength={80} required/></label><label>Description <span>(optional)</span><input value={description} onChange={(event)=>setDescription(event.target.value)} placeholder="What is this project about?" maxLength={500}/></label><button disabled={busy}>{busy?"Creating…":"Create project"}</button></form></section>}
        <section id="projects" className="panel dataset-panel"><div className="panel-heading"><div><div className="panel-kicker">YOUR WORKSPACE</div><h2>Projects</h2><p>Your real projects and their workspaces. No demo data.</p></div><button className="text-action" onClick={()=>setShowCreate(true)}>New project <Plus size={14}/></button></div>
          {projects.length===0 ? <div className="projects-empty" style={{marginTop:18}}><div className="empty-mark">R.</div><h3>Your first project starts here</h3><p>Create a project to begin importing datasets, building surveys and running analysis.</p><button className="auth-submit" style={{marginTop:16,padding:"0 18px"}} onClick={()=>setShowCreate(true)}>Create your first project</button></div> :
          <div className="projects-grid" style={{gridTemplateColumns:"repeat(auto-fit,minmax(230px,1fr))",marginTop:18}}>{projects.map((project,index)=><article className="project-card" data-project-name={project.name} key={project.id}><div className="project-card-top"><span className="project-symbol"><FolderKanban size={18}/></span><span className={"project-status "+project.status}>{project.status}</span></div><h3>{project.name}</h3><p>{project.description||"No description added yet."}</p><div className="project-card-meta">Updated {new Date(project.updated_at).toLocaleDateString()}</div><div className="project-card-actions"><Link className="project-open-link" href={"/workspace/projects/"+project.id}>Open project <ArrowRight size={13}/></Link><button onClick={()=>{const next=window.prompt("Rename project",project.name);if(next?.trim())void updateProject(project,{name:next})}}>Rename</button><button onClick={()=>void updateProject(project,{status:project.status==="active"?"archived":"active"})}>{project.status==="active"?"Archive":"Restore"}</button>{role==="owner"&&<button className="danger-action" onClick={()=>void deleteProject(project)}>Delete</button>}</div></article>)}</div>}
        </section>
        <div className="footer"><span>RIVILR · Turn Data Into Decisions.</span><span>Workspace data is protected by organisation membership checks.</span><span className="footer-status"><i/> Connected workspace</span></div>
      </div>
    </section>
  </main>;
}
