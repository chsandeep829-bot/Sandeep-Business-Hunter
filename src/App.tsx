import { useMemo, useState } from "react";
import { Activity, ArrowUpRight, Bell, Building2, ChevronDown, CircleHelp, ClipboardList, Compass, Globe2, LayoutDashboard, MapPin, Search, Settings, ShieldCheck, Sparkles, Target, Users, X } from "lucide-react";
import { demoLeads } from "./data";
import type { Lead } from "./types";

const nav = [
  { label: "Overview", icon: LayoutDashboard },
  { label: "Discover businesses", icon: Compass },
  { label: "Businesses", icon: Building2 },
  { label: "AI research", icon: Sparkles },
  { label: "Opportunities", icon: Target },
  { label: "Outreach drafts", icon: ClipboardList },
  { label: "Projects", icon: Activity }
];

export default function App() {
  const [active, setActive] = useState("Overview");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All categories");
  const [selected, setSelected] = useState<Lead | null>(null);
  const [leads, setLeads] = useState(demoLeads);
  const filtered = useMemo(() => leads.filter(l => (category === "All categories" || l.category === category) && (l.name + l.area + l.category).toLowerCase().includes(query.toLowerCase())), [leads, category, query]);

  function updateStatus(id: string, status: Lead["status"]) {
    setLeads(items => items.map(item => item.id === id ? { ...item, status } : item));
    setSelected(current => current?.id === id ? { ...current, status } : current);
  }

  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-mark">SH</div><div><strong>Sandeep</strong><span>BUSINESS HUNTER</span></div></div>
      <div className="workspace"><span className="workspace-dot" /> Sandeep Developments <ChevronDown size={14}/></div>
      <div className="nav-label">WORKSPACE</div>
      <nav>{nav.map(item => <button key={item.label} className={active === item.label ? "nav-item active" : "nav-item"} onClick={() => setActive(item.label)}><item.icon size={17}/><span>{item.label}</span>{item.label === "Outreach drafts" && <i>3</i>}</button>)}</nav>
      <div className="sidebar-bottom"><button className="nav-item" onClick={() => setActive("Settings")}><Settings size={17}/>Settings</button><button className="nav-item" onClick={() => setActive("Help")}><CircleHelp size={17}/>Help center</button><div className="profile"><div className="avatar">SD</div><div><strong>Sandeep Developments</strong><small>Workspace owner</small></div><ChevronDown size={15}/></div></div>
    </aside>
    <main className="main">
      <header className="topbar"><div className="crumb">Workspace <span>/</span> {active}</div><div className="top-actions"><span className="status-pill"><span/> System ready</span><button className="icon-button" aria-label="Notifications"><Bell size={18}/></button><div className="avatar small">SD</div></div></header>
      <div className="page">
        <div className="welcome-row"><div><div className="eyebrow">YOUR BUSINESS GROWTH WORKSPACE</div><h1>{active === "Overview" ? "Find your next opportunity." : active}</h1><p>Discover local businesses, understand their digital needs, and organize opportunities.</p></div><button className="primary" onClick={() => setActive("Discover businesses")}><Compass size={16}/> Discover businesses</button></div>
        <div className="notice"><ShieldCheck size={18}/><div><strong>Human-approved outreach</strong><span>Research and message drafts stay in your workspace. Nothing is sent automatically.</span></div><span className="notice-tag">SAFE MODE</span></div>
        <section className="metrics">
          <Metric label="Businesses tracked" value={String(leads.length).padStart(2,"0")} detail="Demo workspace data" icon={<Building2/>}/>
          <Metric label="Potential opportunities" value="12" detail="Illustrative estimate" icon={<Target/>}/>
          <Metric label="Drafts awaiting review" value="03" detail="No messages sent" icon={<ClipboardList/>}/>
          <Metric label="Research completed" value="68%" detail="Demo progress" icon={<Activity/>}/>
        </section>
        <section className="content-card">
          <div className="section-head"><div><h2>Business pipeline</h2><p>Review businesses and their potential software needs.</p></div><button className="subtle" onClick={() => setActive("Businesses")}>View all <ArrowUpRight size={15}/></button></div>
          <div className="filters"><div className="searchbox"><Search size={16}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search businesses..."/></div><select value={category} onChange={e=>setCategory(e.target.value)}><option>All categories</option><option>Healthcare</option><option>Retail</option><option>Education</option></select><button className="filter-button"><MapPin size={15}/> Location settings</button></div>
          <div className="table-wrap"><table><thead><tr><th>BUSINESS</th><th>CATEGORY</th><th>WEBSITE</th><th>OPPORTUNITY</th><th>FIT SCORE</th><th>STATUS</th></tr></thead><tbody>{filtered.map(lead=><tr key={lead.id} onClick={()=>setSelected(lead)}><td><div className="business-cell"><div className="business-icon"><Building2 size={17}/></div><div><strong>{lead.name}</strong><small>{lead.area} · {lead.evidence}</small></div></div></td><td>{lead.category}</td><td>{lead.website ? <span className="website yes"><Globe2 size={13}/> Website listed</span> : <span className="website unknown">Not checked</span>}</td><td className="opportunity">{lead.opportunity}</td><td><span className="score">{lead.score}</span></td><td><span className={"status status-"+lead.status.toLowerCase().replaceAll(" ","-")}>{lead.status}</span></td></tr>)}</tbody></table>{filtered.length===0 && <div className="empty">No matching businesses in this demo dataset.</div>}</div>
          <div className="table-foot"><span>Showing {filtered.length} sample records</span><span>Demo data · Not live business listings</span></div>
        </section>
        <div className="bottom-grid"><section className="content-card mini-card"><div className="section-head"><div><h2>Research workflow</h2><p>How a lead becomes a real opportunity.</p></div><Sparkles size={18}/></div><div className="steps"><Step n="01" title="Discover" text="Find public business listings in the selected area."/><Step n="02" title="Verify" text="Check identity, website and public contact details."/><Step n="03" title="Understand" text="Identify possible needs; confirm them with the owner."/><Step n="04" title="Prepare" text="Create a tailored proposal for your approval."/></div></section><section className="content-card mini-card"><div className="section-head"><div><h2>Opportunity principles</h2><p>Evidence before assumptions.</p></div><ShieldCheck size={18}/></div><ul className="principles"><li><ShieldCheck size={16}/> Website absence is not proof of a business problem.</li><li><ShieldCheck size={16}/> Only use public business information.</li><li><ShieldCheck size={16}/> Never collect patient or customer private data.</li><li><ShieldCheck size={16}/> Review every message before sending.</li></ul></section></div>
        <footer>© 2026 Sandeep Developments <span>Business Hunter · Early foundation</span></footer>
      </div>
    </main>
    {selected && <div className="drawer-backdrop" onClick={()=>setSelected(null)}><aside className="drawer" onClick={e=>e.stopPropagation()}><div className="drawer-head"><div><span className="eyebrow">BUSINESS RECORD</span><h2>{selected.name}</h2></div><button className="icon-button" onClick={()=>setSelected(null)}><X size={18}/></button></div><p className="drawer-note">{selected.notes}</p><div className="detail-row"><span>Category</span><strong>{selected.category}</strong></div><div className="detail-row"><span>Area</span><strong>{selected.area}</strong></div><div className="detail-row"><span>Evidence</span><strong>{selected.evidence}</strong></div><div className="detail-row"><span>Opportunity</span><strong>{selected.opportunity}</strong></div><div className="detail-row"><span>Fit score</span><strong>{selected.score}/100</strong></div><label className="field-label">Update lead status</label><select value={selected.status} onChange={e=>updateStatus(selected.id,e.target.value as Lead["status"])}>{["New","Researching","Qualified","Contacted","Not a fit"].map(s=><option key={s}>{s}</option>)}</select><div className="drawer-warning"><ShieldCheck size={16}/> This record is sample data. Verify details before contacting anyone.</div></aside></div>}
  </div>;
}

function Metric({label,value,detail,icon}:{label:string;value:string;detail:string;icon:React.ReactNode}) { return <div className="metric"><div className="metric-top"><span>{label}</span><i>{icon}</i></div><strong>{value}</strong><small>{detail}</small></div>; }
function Step({n,title,text}:{n:string;title:string;text:string}) { return <div className="step"><b>{n}</b><div><strong>{title}</strong><span>{text}</span></div></div>; }