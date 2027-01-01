"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { DatasetAnalysisClient } from "@/components/dataset-analysis-client";
import { AIAnalystClient } from "@/components/ai-analyst-client";
import { VisualisationStudioClient } from "@/components/visualisation-studio-client";
import { VoiceReportsClient } from "@/components/phase7-voice-reports-client";
type Column = { id: string; ordinal: number; source_name: string; display_name: string; inferred_type: string; profile: Record<string, unknown> };
type Dataset = { id: string; project_id: string; name: string; source_filename: string; source_size_bytes: number; source_sha256: string; version_id: string; version_number: number; row_count: number; column_count: number; profile: { missingCells: number; missingPercent: number; duplicateRows: number; columns: Array<Record<string, unknown>> } };
type PageRows = { row_index: number; row_data: Record<string, string> };
export function DatasetDetailClient({ dataset, columns, projectName }: { dataset: Dataset; columns: Column[]; projectName: string }) {
 const [rows,setRows]=useState<PageRows[]>([]),[page,setPage]=useState(1),[total,setTotal]=useState(dataset.row_count),[search,setSearch]=useState(""),[sort,setSort]=useState(""),[direction,setDirection]=useState<"asc"|"desc">("asc"),[loading,setLoading]=useState(true),[error,setError]=useState("");
 useEffect(()=>{let active=true;setLoading(true);const query=new URLSearchParams({page:String(page),page_size:"25",search,sort,direction});
 fetch("/api/datasets/"+dataset.id+"/rows?"+query.toString()).then(async response=>{const result=await response.json();if(!response.ok)throw new Error(result.error??"Could not load dataset rows.");if(active){setRows(result.rows);setTotal(result.total);setError("");}})
 .catch(cause=>{if(active)setError(cause instanceof Error?cause.message:"Could not load rows.");}).finally(()=>{if(active)setLoading(false);});
 return()=>{active=false;};},[dataset.id,page,search,sort,direction]);
 const profile=dataset.profile??{missingCells:0,missingPercent:0,duplicateRows:0,columns:[]},pages=Math.max(1,Math.ceil(total/25));
 const sortedLabel=useMemo(()=>columns.find(column=>column.id===sort)?.display_name,[columns,sort]);
 function toggleSort(id:string){if(sort===id)setDirection(value=>value==="asc"?"desc":"asc");else{setSort(id);setDirection("asc");}setPage(1);}
 return <div className="phase2-layout">
 <header className="phase2-header"><div><Link href={"/workspace/projects/"+dataset.project_id} className="phase2-back">← {projectName}</Link><div className="auth-eyebrow">DATASET EXPLORER · VERSION {dataset.version_number}</div><h1>{dataset.name}</h1><p>Original file: {dataset.source_filename} · {(dataset.source_size_bytes/1024).toFixed(1)} KB</p></div><span className="phase2-chip">SHA-256 verified</span></header>
 <section className="phase2-metrics"><article><span>ROWS</span><strong>{dataset.row_count.toLocaleString()}</strong></article><article><span>COLUMNS</span><strong>{dataset.column_count}</strong></article><article><span>MISSING CELLS</span><strong>{profile.missingCells.toLocaleString()}</strong><small>{profile.missingPercent}% of all cells</small></article><article><span>DUPLICATE ROWS</span><strong>{profile.duplicateRows.toLocaleString()}</strong></article></section>
 <section className="phase2-panel"><div className="phase2-section-title"><div><span className="auth-eyebrow">DATA QUALITY</span><h2>Column profile</h2><p>Inferred types, completeness, uniqueness and value summaries.</p></div></div>
 <div className="phase2-profile-grid">{columns.map(column=>{const item=column.profile??{};return <article className="phase2-profile-card" key={column.id}><div className="phase2-profile-heading"><h3>{column.display_name}</h3><span>{column.inferred_type}</span></div><div className="phase2-profile-stats"><div><strong>{Number(item.missingCount??0).toLocaleString()}</strong><small>Missing</small></div><div><strong>{Number(item.uniqueCount??0).toLocaleString()}</strong><small>Unique</small></div><div><strong>{Number(item.missingPercent??0)}%</strong><small>Missing rate</small></div></div>
 {column.inferred_type==="number"?<p className="phase2-profile-summary">Min {String(item.min??"—")} · Mean {String(item.mean??"—")} · Max {String(item.max??"—")}</p>:<div className="phase2-values">{Array.isArray(item.topValues)?item.topValues.slice(0,4).map((entry,index)=><span key={index}>{String((entry as {value?:unknown}).value??"")} <b>{String((entry as {count?:unknown}).count??"")}</b></span>):Array.isArray(item.sampleValues)?item.sampleValues.slice(0,4).map((entry,index)=><span key={index}>{String(entry)}</span>):<span>No values</span>}</div>}</article>;})}</div></section>
 <DatasetAnalysisClient datasetId={dataset.id} columns={columns.map(({id,display_name,inferred_type})=>({id,display_name,inferred_type}))}/>
 <AIAnalystClient datasetId={dataset.id}/>
 <VisualisationStudioClient datasetId={dataset.id} columns={columns.map(({id,display_name,inferred_type})=>({id,display_name,inferred_type}))}/>
 <VoiceReportsClient datasetId={dataset.id} version={dataset.version_number} rowCount={dataset.row_count} columnCount={dataset.column_count}/>
 <section className="phase2-panel"><div className="phase2-table-heading"><div><span className="auth-eyebrow">SOURCE DATA</span><h2>Explore rows</h2><p>Search, sort and page through stored records. The original file is not modified.</p></div><input aria-label="Search dataset" placeholder="Search all columns…" value={search} onChange={event=>{setSearch(event.target.value);setPage(1);}}/></div>
 {sortedLabel&&<p className="phase2-sort-note">Sorted by {sortedLabel} ({direction}).</p>}{error&&<p className="workspace-alert error" role="alert">{error}</p>}
 <div className="phase2-table-scroll"><table className="phase2-data-table"><thead><tr><th>#</th>{columns.map(column=><th key={column.id}><button onClick={()=>toggleSort(column.id)}>{column.display_name}{sort===column.id?(direction==="asc"?" ↑":" ↓"):" ↕"}</button></th>)}</tr></thead>
 <tbody>{loading?<tr><td colSpan={columns.length+1}>Loading rows…</td></tr>:rows.length?rows.map(row=><tr key={row.row_index}><td>{row.row_index+1}</td>{columns.map(column=><td key={column.id}>{row.row_data?.[column.id]||<span className="phase2-missing">Missing</span>}</td>)}</tr>):<tr><td colSpan={columns.length+1}>No matching rows.</td></tr>}</tbody></table></div>
 <div className="phase2-pagination"><span>Showing {total?((page-1)*25+1).toLocaleString():0}–{Math.min(page*25,total).toLocaleString()} of {total.toLocaleString()} rows</span><div><button disabled={page<=1||loading} onClick={()=>setPage(value=>value-1)}>Previous</button><span>Page {page} of {pages}</span><button disabled={page>=pages||loading} onClick={()=>setPage(value=>value+1)}>Next</button></div></div></section>
 <p className="phase2-security-note">Dataset access is scoped to your active organisation membership. Each import stores a checksum and keeps its original file bytes private in the database.</p></div>;
}
