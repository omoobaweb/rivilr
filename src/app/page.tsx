"use client";

import { useMemo, useRef, useState } from "react";
import {
  Activity, ArrowDown, ArrowRight, AudioLines, BarChart3, Bell, BrainCircuit,
  Check, ChevronDown, CircleHelp, Command, Database, FileBarChart2, FilePlus2,
  FileSpreadsheet, Filter, FolderKanban, Gauge, Headphones, LayoutDashboard,
  Mic, MoreHorizontal, Plus, Search, Send, Settings2, Sparkles, Upload,
  Users, WandSparkles, X
} from "lucide-react";
import {
  Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip,
  XAxis, YAxis
} from "recharts";

type NavItem = { label: string; icon: React.ElementType };
type Row = Record<string, string>;

const navigation: NavItem[] = [
  { label: "Overview", icon: LayoutDashboard },
  { label: "Forms", icon: FilePlus2 },
  { label: "Responses", icon: Users },
  { label: "Data Studio", icon: Database },
  { label: "Statistics", icon: Activity },
  { label: "Visualisations", icon: BarChart3 },
  { label: "Reports", icon: FileBarChart2 },
];
const chartData = [
  { month: "Jan", responses: 340 }, { month: "Feb", responses: 470 },
  { month: "Mar", responses: 420 }, { month: "Apr", responses: 610 },
  { month: "May", responses: 560 }, { month: "Jun", responses: 780 },
  { month: "Jul", responses: 720 }, { month: "Aug", responses: 940 },
];
const sampleRows: Row[] = [
  { respondent: "Amina Yusuf", region: "North Central", satisfaction: "5", age: "24" },
  { respondent: "Daniel Okafor", region: "South East", satisfaction: "4", age: "31" },
  { respondent: "Tomi Adeyemi", region: "South West", satisfaction: "5", age: "27" },
  { respondent: "Fatima Bello", region: "North West", satisfaction: "3", age: "36" },
  { respondent: "Chinedu Obi", region: "South East", satisfaction: "4", age: "29" },
];

function parseCsv(text: string): Row[] {
  // Preserve commas, escaped quotes and line breaks inside quoted cells.
  const input = text.replace(/^\uFEFF/, "");
  const records: string[][] = [];
  let record: string[] = [];
  let cell = "";
  let quoted = false;
  for (let index = 0; index < input.length; index += 1) {
    const character = input[index];
    if (quoted) {
      if (character === '"' && input[index + 1] === '"') { cell += '"'; index += 1; }
      else if (character === '"') quoted = false;
      else cell += character;
    } else if (character === '"' && cell.length === 0) quoted = true;
    else if (character === ",") { record.push(cell); cell = ""; }
    else if (character === "\n" || character === "\r") {
      if (character === "\r" && input[index + 1] === "\n") index += 1;
      record.push(cell); cell = "";
      if (record.some((value) => value.trim() !== "")) records.push(record);
      record = [];
    } else cell += character;
  }
  if (quoted) throw new Error("The CSV contains an unclosed quoted field.");
  record.push(cell);
  if (record.some((value) => value.trim() !== "")) records.push(record);
  if (records.length < 2) return [];
  const seen = new Map<string, number>();
  const headers = records[0].map((value, index) => {
    const header = value.trim() || `column_${index + 1}`;
    const count = (seen.get(header) ?? 0) + 1;
    seen.set(header, count);
    return count === 1 ? header : `${header}_${count}`;
  });
  return records.slice(1).map((values, rowIndex) => {
    if (values.length > headers.length && values.slice(headers.length).some((value) => value.trim() !== "")) {
      throw new Error(`Row ${rowIndex + 2} contains more values than the header row.`);
    }
    return Object.fromEntries(headers.map((header, index) => [header, (values[index] ?? "").trim()]));
  });
}

export default function Home() {
  const [active, setActive] = useState("Overview");
  const [prompt, setPrompt] = useState("");
  const [answer, setAnswer] = useState("");
  const [rows, setRows] = useState<Row[]>([]);
  const [fileName, setFileName] = useState("No dataset imported");
  const [listening, setListening] = useState(false);
  const [toast, setToast] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const columns = useMemo(() => Object.keys(rows[0] ?? {}), [rows]);
  const numericColumns = useMemo(() => columns.filter((column) =>
    rows.some((row) => row[column] !== "" && Number.isFinite(Number(row[column])))
  ), [columns, rows]);

  function showToast(message: string) {
    setToast(message);
    window.setTimeout(() => setToast(""), 2800);
  }

  function runPrompt(value = prompt) {
    if (!value.trim()) return;
    setPrompt(value);
    setAnswer(`I’ve prepared an analysis brief for “${value.trim()}”. Your active dataset contains ${rows.length.toLocaleString()} records and ${columns.length} fields. Connect the statistical engine to run verified tests and generate live charts; this starter workspace currently demonstrates the interaction flow with sample data.`);
  }

  function startVoice() {
    const SpeechRecognition = (window as Window & { SpeechRecognition?: new () => SpeechRecognitionLike; webkitSpeechRecognition?: new () => SpeechRecognitionLike }).SpeechRecognition
      ?? (window as Window & { webkitSpeechRecognition?: new () => SpeechRecognitionLike }).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      showToast("Voice input is not supported in this browser. Try Chrome.");
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.lang = "en-NG";
    recognition.interimResults = false;
    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      setPrompt(transcript);
      setListening(false);
      runPrompt(transcript);
    };
    recognition.onerror = () => { setListening(false); showToast("Could not capture your voice. Please try again."); };
    recognition.onend = () => setListening(false);
    setListening(true);
    recognition.start();
  }

  function importFile(file?: File) {
    if (!file) return;
    if (file.size > 15 * 1024 * 1024) { showToast("This file is larger than the 15 MB browser-import limit."); return; }
    if (!file.name.toLowerCase().endsWith(".csv")) {
      showToast("CSV import is enabled in this starter. Excel support is on the roadmap.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = parseCsv(String(reader.result ?? ""));
        if (!parsed.length) { showToast("The CSV needs a header row and at least one data row."); return; }
        setRows(parsed);
        setFileName(file.name);
        setActive("Data Studio");
        setAnswer("");
        showToast(`Imported ${parsed.length.toLocaleString()} rows successfully.`);
      } catch (error) {
        showToast(error instanceof Error ? error.message : "Could not parse this CSV file.");
      }
    };
    reader.onerror = () => showToast("The file could not be read. Please try again.");
    reader.readAsText(file);
  }

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#" onClick={() => setActive("Overview")}>
          <span className="brand-mark"><span /></span>
          <span>rivilr<span className="brand-period">.</span><small>DATA INTELLIGENCE</small></span>
        </a>
        <button className="workspace-switch">
          <span className="workspace-avatar">R</span>
          <span className="workspace-copy"><strong>Research workspace</strong><small>Free workspace</small></span>
          <ChevronDown size={15} />
        </button>
        <div className="nav-label">WORKSPACE</div>
        <nav className="nav-list">
          {navigation.map(({ label, icon: Icon }) => (
            <button key={label} onClick={() => setActive(label)} className={`nav-item ${active === label ? "active" : ""}`}>
              <Icon size={18} strokeWidth={1.8} /><span>{label}</span>
              {label === "Forms" && <span className="nav-count">4</span>}
            </button>
          ))}
        </nav>
        <div className="nav-label projects-label">YOUR PROJECTS <button aria-label="Add project" onClick={() => showToast("Project creation is coming in the next milestone.")}><Plus size={15}/></button></div>
        <button className="project-link"><span className="project-dot violet"/> Customer Experience</button>
        <button className="project-link"><span className="project-dot blue"/> Market Research 2026</button>
        <button className="project-link"><span className="project-dot amber"/> Student Survey</button>
        <div className="sidebar-bottom">
          <div className="help-card"><div className="help-icon"><CircleHelp size={17}/></div><strong>Need a hand?</strong><p>Explore the RIVILR getting started guide.</p><button onClick={() => showToast("Getting started guide will be available soon.")}>Open guide <ArrowRight size={13}/></button></div>
          <button className="nav-item"><Settings2 size={18}/><span>Settings</span></button>
          <div className="profile-row"><div className="profile-avatar">OB</div><div><strong>Workspace owner</strong><small>Personal account</small></div><MoreHorizontal size={18}/></div>
        </div>
      </aside>

      <section className="main-area">
        <header className="topbar">
          <div className="breadcrumbs"><span>Workspace</span><span className="crumb-slash">/</span><strong>{active}</strong></div>
          <div className="top-actions">
            <div className="search-box"><Search size={16}/><input placeholder="Search anything..." /><kbd>⌘ K</kbd></div>
            <button className="icon-button" aria-label="Notifications" onClick={() => showToast("You’re all caught up.")}><Bell size={18}/><i/></button>
            <div className="top-avatar">OB</div>
          </div>
        </header>

        <div className="page-content">
          <div className="welcome-row">
            <div><div className="eyebrow"><span className="eyebrow-dot"/> YOUR DATA, IN FOCUS</div><h1>{active === "Overview" ? "Good morning" : active}<span className="heading-period">.</span></h1><p className="welcome-sub">{active === "Overview" ? "Here’s what’s happening across your workspace today." : `Your ${active.toLowerCase()} workspace. Bring your data together and make it useful.`}</p></div>
            <div className="date-pill"><span className="live-dot"/> Workspace overview <ChevronDown size={14}/></div>
          </div>

          <section className="quick-actions">
            <button className="quick-card primary-quick" onClick={() => setActive("Forms")}><span className="quick-icon"><FilePlus2 size={19}/></span><span><strong>Create a form</strong><small>Build a survey in minutes</small></span><ArrowRight size={17}/></button>
            <button className="quick-card" onClick={() => fileRef.current?.click()}><span className="quick-icon mint"><Upload size={19}/></span><span><strong>Import dataset</strong><small>Bring your data into RIVILR</small></span><ArrowRight size={17}/></button>
            <button className="quick-card" onClick={() => setActive("Statistics")}><span className="quick-icon lilac"><Activity size={19}/></span><span><strong>Run analysis</strong><small>Explore statistical insights</small></span><ArrowRight size={17}/></button>
            <button className="quick-card" onClick={() => setActive("Visualisations")}><span className="quick-icon peach"><BarChart3 size={19}/></span><span><strong>Build visual</strong><small>Turn numbers into a story</small></span><ArrowRight size={17}/></button>
            <input ref={fileRef} type="file" accept=".csv,text/csv" hidden onChange={(e) => importFile(e.target.files?.[0])}/>
          </section>

          <section className="metrics-grid">
            <Metric icon={<FileSpreadsheet size={17}/>} label="Total responses" value={rows.length.toLocaleString()} change="+12.8%" note="vs. last month" tone="blue"/>
            <Metric icon={<FilePlus2 size={17}/>} label="Imported rows" value={rows.length.toLocaleString()} change="—" note="current browser session" tone="violet"/>
            <Metric icon={<Database size={17}/>} label="Variables" value={columns.length.toLocaleString()} change="—" note="in current dataset" tone="mint"/>
            <Metric icon={<Gauge size={17}/>} label="Numeric fields" value={numericColumns.length.toLocaleString()} change="—" note="detected in current dataset" tone="orange"/>
          </section>

          <section className="content-grid">
            <div className="panel chart-panel">
              <div className="panel-heading"><div><div className="panel-kicker">WORKSPACE ACTIVITY</div><h2>Response overview</h2><p>Response collection across your projects</p></div><button className="select-pill">Last 8 months <ChevronDown size={14}/></button></div>
              <div className="chart-legend"><span><i className="legend-dot"/> Responses</span><span className="chart-total">4,892 <small>total responses</small></span></div>
              <div className="chart-wrap"><ResponsiveContainer width="100%" height="100%"><AreaChart data={chartData} margin={{ top: 12, right: 8, left: -20, bottom: 0 }}><defs><linearGradient id="responseFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#5669D9" stopOpacity={0.2}/><stop offset="95%" stopColor="#5669D9" stopOpacity={0}/></linearGradient></defs><CartesianGrid stroke="#EEF0F5" vertical={false}/><XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: "#98A0B2", fontSize: 11 }}/><YAxis axisLine={false} tickLine={false} tick={{ fill: "#98A0B2", fontSize: 11 }}/><Tooltip contentStyle={{ border: "1px solid #E8EAF0", borderRadius: 12, boxShadow: "0 8px 24px #1B254012" }}/><Area type="monotone" dataKey="responses" stroke="#5969D9" strokeWidth={2.5} fill="url(#responseFill)" activeDot={{ r: 5, strokeWidth: 0 }}/></AreaChart></ResponsiveContainer></div>
            </div>
            <div className="panel activity-panel">
              <div className="panel-heading"><div><div className="panel-kicker">RECENT WORK</div><h2>Continue where you left off</h2></div><button className="more-button" aria-label="More options"><MoreHorizontal size={19}/></button></div>
              <Recent icon={<FileSpreadsheet size={17}/>} color="blue" title="Customer feedback — Q3" meta="Dataset · 2,846 responses" tag="Updated 2h ago" onClick={() => setActive("Data Studio")}/>
              <Recent icon={<FileBarChart2 size={17}/>} color="violet" title="Regional sales analysis" meta="Analysis · 6 visualisations" tag="Yesterday" onClick={() => setActive("Statistics")}/>
              <Recent icon={<FilePlus2 size={17}/>} color="mint" title="Product satisfaction survey" meta="Form · 18 questions" tag="2 days ago" onClick={() => setActive("Forms")}/>
              <button className="view-all" onClick={() => setActive("Reports")}>View all activity <ArrowRight size={14}/></button>
            </div>
          </section>

          <section className="bottom-grid">
            <div className="panel dataset-panel">
              <div className="panel-heading"><div><div className="panel-kicker">YOUR DATA</div><h2>Recent datasets</h2><p>Import, inspect and prepare your data</p></div><button className="text-action" onClick={() => setActive("Data Studio")}>View all <ArrowRight size={14}/></button></div>
              <div className="dataset-row"><div className="file-icon"><FileSpreadsheet size={18}/></div><div className="dataset-info"><strong>{fileName}</strong><small>{rows.length.toLocaleString()} rows · {columns.length || 4} columns · CSV</small></div><span className="status-pill ready"><Check size={12}/> Ready</span><button className="more-button"><MoreHorizontal size={18}/></button></div>
              <div className="dataset-row"><div className="file-icon violet-file"><FileSpreadsheet size={18}/></div><div className="dataset-info"><strong>Regional sales — 2026.xlsx</strong><small>1,204 rows · 9 columns · Excel</small></div><span className="status-pill ready"><Check size={12}/> Ready</span><button className="more-button"><MoreHorizontal size={18}/></button></div>
              <div className="dataset-row"><div className="file-icon green-file"><FileSpreadsheet size={18}/></div><div className="dataset-info"><strong>Student engagement.csv</strong><small>856 rows · 12 columns · CSV</small></div><span className="status-pill ready"><Check size={12}/> Ready</span><button className="more-button"><MoreHorizontal size={18}/></button></div>
            </div>
            <div className="ai-card">
              <div className="ai-card-top"><span className="ai-orb"><Sparkles size={18}/></span><span className="ai-label">RIVILR INTELLIGENCE</span><span className="beta-pill">BETA</span></div>
              <h2>Curious about your data?</h2><p>Ask a question. Get an analysis, a visualisation, or a fresh perspective.</p>
              <div className="prompt-box"><textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder="e.g. Compare satisfaction by region..." rows={2}/><div className="prompt-controls"><button className={`voice-button ${listening ? "recording" : ""}`} onClick={startVoice} title="Speak your question"><Mic size={16}/></button><button className="send-button" onClick={() => runPrompt()} disabled={!prompt.trim()} aria-label="Send prompt"><Send size={15}/></button></div></div>
              <div className="suggestion-row"><button onClick={() => runPrompt("Summarise my dataset")}>Summarise data <ArrowDown size={11}/></button><button onClick={() => runPrompt("Find key relationships")}>Find relationships <ArrowDown size={11}/></button></div>
              {answer && <div className="answer-box"><div><BrainCircuit size={15}/> Analysis brief</div><p>{answer}</p></div>}
            </div>
          </section>

          {active === "Data Studio" && <section className="panel table-panel"><div className="panel-heading"><div><div className="panel-kicker">DATA PREVIEW</div><h2>{fileName}</h2><p>{rows.length.toLocaleString()} records · {columns.length} variables</p></div><button className="select-pill" onClick={() => fileRef.current?.click()}><Upload size={14}/> Import CSV</button></div><div className="table-scroll"><table><thead><tr>{columns.map((column) => <th key={column}>{column}</th>)}</tr></thead><tbody>{rows.slice(0, 8).map((row, index) => <tr key={index}>{columns.map((column) => <td key={column}>{row[column]}</td>)}</tr>)}</tbody></table></div><div className="variable-pills">{columns.map((column) => <span key={column} className="variable-pill"><Database size={11}/>{column}{numericColumns.includes(column) && <b>123</b>}</span>)}</div><NumericSummary rows={rows} columns={numericColumns}/></section>}

          {answer && active !== "Overview" && <section className="panel result-panel"><div className="result-heading"><span className="ai-orb small-orb"><Sparkles size={15}/></span><div><strong>RIVILR analysis brief</strong><small>Generated from your current workspace context</small></div><button className="more-button" onClick={() => setAnswer("")}><X size={17}/></button></div><p>{answer}</p></section>}
          <footer className="footer"><span>© 2026 RIVILR</span><span>Make data make sense.</span><span className="footer-status"><i/> All systems operational</span></footer>
        </div>
      </section>
      {toast && <div className="toast"><Check size={16}/>{toast}</div>}
    </main>
  );
}

type SpeechRecognitionLike = {
  lang: string; interimResults: boolean;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null; onend: (() => void) | null;
  start: () => void;
};

function Metric({ icon, label, value, change, note, tone }: { icon: React.ReactNode; label: string; value: string; change: string; note: string; tone: string }) {
  return <div className="metric-card"><div className="metric-top"><span className={`metric-icon ${tone}`}>{icon}</span><button className="more-button" aria-label="Metric options"><MoreHorizontal size={17}/></button></div><div className="metric-label">{label}</div><div className="metric-value">{value}</div><div className="metric-foot"><span className="change-pill"><ArrowDown size={11}/>{change}</span><span>{note}</span></div></div>;
}
function Recent({ icon, color, title, meta, tag, onClick }: { icon: React.ReactNode; color: string; title: string; meta: string; tag: string; onClick: () => void }) {
  return <button className="recent-item" onClick={onClick}><span className={`recent-icon ${color}`}>{icon}</span><span className="recent-copy"><strong>{title}</strong><small>{meta}</small></span><span className="recent-time">{tag}</span><ArrowRight className="recent-arrow" size={15}/></button>;
}

function NumericSummary({ rows, columns }: { rows: Row[]; columns: string[] }) {
  const summaries = columns.map((column) => {
    const values = rows.map((row) => Number(row[column])).filter(Number.isFinite).sort((a, b) => a - b);
    const mean = values.reduce((sum, value) => sum + value, 0) / (values.length || 1);
    const median = values.length ? (values.length % 2 ? values[(values.length - 1) / 2] : (values[values.length / 2 - 1] + values[values.length / 2]) / 2) : 0;
    const variance = values.reduce((sum, value) => sum + (value - mean) ** 2, 0) / (values.length || 1);
    return { column, count: values.length, mean, median, min: values[0] ?? 0, max: values.at(-1) ?? 0, deviation: Math.sqrt(variance) };
  });
  if (!summaries.length) return <div className="empty-analysis">No numeric variables detected yet. Import a dataset with numeric columns to see descriptive summaries.</div>;
  return <div className="summary-wrap"><div className="summary-title"><div><div className="panel-kicker">QUICK DESCRIPTIVES</div><h3>Numeric variable summary</h3></div><span className="status-pill ready"><Check size={12}/> Calculated locally</span></div><div className="summary-scroll"><table><thead><tr><th>Variable</th><th>Valid N</th><th>Mean</th><th>Median</th><th>Std. dev.</th><th>Min</th><th>Max</th></tr></thead><tbody>{summaries.map((item) => <tr key={item.column}><td><strong>{item.column}</strong></td><td>{item.count.toLocaleString()}</td><td>{item.mean.toFixed(2)}</td><td>{item.median.toFixed(2)}</td><td>{item.deviation.toFixed(2)}</td><td>{item.min}</td><td>{item.max}</td></tr>)}</tbody></table></div><p className="summary-note">Descriptive statistics use the imported rows in this browser session. Missing or non-numeric values are excluded.</p></div>;
}
