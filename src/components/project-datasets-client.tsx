"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

type Dataset = { id: string; project_id: string; name: string; source_filename: string; source_size_bytes: number; created_at: string; version_number: number; row_count: number; column_count: number };
type Preview = { headers: string[]; rows: string[][]; rowCount: number; columnCount: number; worksheetNames: string[]; selectedWorksheet: string | null };

export function ProjectDatasetsClient({ projectId, projectName, initialDatasets }: { projectId: string; projectName: string; initialDatasets: Dataset[] }) {
  const router = useRouter();
  const [datasets, setDatasets] = useState(initialDatasets);
  const [file, setFile] = useState<File | null>(null);
  const [name, setName] = useState("");
  const [delimiter, setDelimiter] = useState(",");
  const [encoding, setEncoding] = useState("utf-8");
  const [headerRow, setHeaderRow] = useState("1");
  const [worksheet, setWorksheet] = useState("");
  const [preview, setPreview] = useState<Preview | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const isXlsx = file?.name.toLowerCase().endsWith(".xlsx") ?? false;

  function makeForm() {
    const form = new FormData();
    if (file) form.set("file", file);
    form.set("name", name.trim() || file?.name.replace(/\.[^.]+$/, "") || "");
    form.set("delimiter", delimiter); form.set("encoding", encoding); form.set("header_row", headerRow); form.set("worksheet", worksheet);
    return form;
  }
  async function previewFile() {
    if (!file) { setError("Choose a CSV or XLSX file first."); return; }
    setBusy(true); setError(""); setNotice(""); setPreview(null);
    try {
      const response = await fetch("/api/projects/" + projectId + "/datasets/preview", { method: "POST", body: makeForm() });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Could not preview this file.");
      setPreview(result.preview);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Preview failed."); }
    finally { setBusy(false); }
  }
  async function importFile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file || !preview) { setError("Preview the file successfully before importing it."); return; }
    setBusy(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/projects/" + projectId + "/datasets", { method: "POST", body: makeForm() });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Import failed.");
      setDatasets((current) => [result.dataset, ...current]); setFile(null); setName(""); setPreview(null); setNotice("Dataset imported and saved."); router.refresh();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Import failed."); }
    finally { setBusy(false); }
  }
  function invalidatePreview() { setPreview(null); }

  return <div className="phase2-layout">
    <header className="phase2-header"><div><Link href="/workspace" className="phase2-back">← Workspace</Link><div className="auth-eyebrow">PROJECT DATA</div><h1>{projectName}</h1><p>Import, inspect and explore the files connected to this project.</p></div><span className="phase2-chip">CSV · XLSX</span></header>
    <section className="phase2-upload-card">
      <div className="phase2-section-title"><div><span className="auth-eyebrow">ADD A DATASET</span><h2>Bring your data in</h2><p>Preview your file and parsing choices before importing. The original file is preserved.</p></div><span className="phase2-file-mark">↥</span></div>
      {error && <p className="workspace-alert error" role="alert">{error}</p>}{notice && <p className="workspace-alert success" role="status">{notice}</p>}
      <form className="phase2-upload-form" onSubmit={importFile}>
        <label className="phase2-file-picker"><span>{file ? file.name : "Choose a CSV or Excel workbook"}</span><small>{file ? (file.size / 1024).toFixed(1) + " KB selected" : "CSV or XLSX · Maximum 8 MB"}</small><input type="file" accept=".csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" onChange={(event) => { setFile(event.target.files?.[0] ?? null); invalidatePreview(); }} /></label>
        <label>Dataset name<input value={name} onChange={(event) => { setName(event.target.value); invalidatePreview(); }} maxLength={180} placeholder="Use the filename by default" /></label>
        <div className="phase2-options">
          {!isXlsx && <label>Delimiter<select value={delimiter} onChange={(event) => { setDelimiter(event.target.value); invalidatePreview(); }}><option value=",">Comma (,)</option><option value=";">Semicolon (;)</option><option value="\t">Tab</option><option value="|">Pipe (|)</option></select></label>}
          {!isXlsx && <label>Encoding<select value={encoding} onChange={(event) => { setEncoding(event.target.value); invalidatePreview(); }}><option value="utf-8">UTF-8</option><option value="latin1">Windows-1252</option></select></label>}
          {isXlsx && <label>Worksheet name<input value={worksheet} onChange={(event) => { setWorksheet(event.target.value); invalidatePreview(); }} placeholder="First worksheet by default" /></label>}
          <label>Header row<input type="number" min="1" max="100" value={headerRow} onChange={(event) => { setHeaderRow(event.target.value); invalidatePreview(); }} /></label>
        </div>
        <div className="phase2-upload-actions"><button type="button" className="phase2-preview-button" disabled={busy || !file} onClick={previewFile}>{busy ? "Processing…" : "Preview file"}</button><button type="submit" disabled={busy || !file || !preview}>{busy ? "Importing…" : "Import dataset"}</button></div>
      </form>
      {preview && <div className="phase2-preview"><div className="phase2-preview-heading"><strong>Preview ready</strong><span>{preview.rowCount.toLocaleString()} rows · {preview.columnCount} columns</span></div>
        {preview.worksheetNames.length > 0 && <p>Worksheet: {preview.selectedWorksheet} · Available: {preview.worksheetNames.join(", ")}</p>}
        <div className="phase2-table-scroll"><table className="phase2-data-table"><thead><tr>{preview.headers.map((header,index)=><th key={index}>{header}</th>)}</tr></thead><tbody>{preview.rows.map((row,index)=><tr key={index}>{preview.headers.map((_,column)=><td key={column}>{row[column] || <span className="phase2-missing">Missing</span>}</td>)}</tr>)}</tbody></table></div>
        <p className="phase2-security-note">Showing the first {preview.rows.length} rows. Confirm the header and parsing choices, then import to save the full dataset.</p>
      </div>}
      <p className="phase2-security-note">Files are private to this organisation. Uploads are checked by extension and signature, and access is re-verified on every request.</p>
    </section>
    <section className="phase2-datasets"><div className="phase2-section-title"><div><span className="auth-eyebrow">DATA LIBRARY</span><h2>Your datasets</h2><p>{datasets.length} {datasets.length === 1 ? "dataset" : "datasets"} in this project</p></div></div>
      {!datasets.length ? <div className="projects-empty"><div className="empty-mark">D.</div><h3>No datasets yet</h3><p>Upload a CSV or XLSX workbook above. Your data will appear here after it has been validated and profiled.</p></div> :
        <div className="phase2-dataset-grid">{datasets.map((dataset) => <Link href={"/workspace/datasets/" + dataset.id} className="phase2-dataset-card" key={dataset.id}>
          <div className="phase2-dataset-top"><span className="phase2-dataset-icon">▤</span><span className="phase2-version">v{dataset.version_number ?? 1}</span></div><h3>{dataset.name}</h3><p>{dataset.source_filename}</p>
          <div className="phase2-dataset-stats"><span><strong>{Number(dataset.row_count ?? 0).toLocaleString()}</strong> rows</span><span><strong>{Number(dataset.column_count ?? 0)}</strong> columns</span></div>
          <div className="phase2-dataset-foot"><span>{(Number(dataset.source_size_bytes) / 1024).toFixed(1)} KB</span><span>Open dataset →</span></div>
        </Link>)}</div>}
    </section>
  </div>;
}
