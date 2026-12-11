import { useEffect, useMemo, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { Activity, ArrowUpRight, Bell, Building2, ChevronDown, CircleHelp, ClipboardList, Compass, Globe2, LayoutDashboard, MapPin, Search, Send, Settings, ShieldCheck, Sparkles, Target, Users, X } from "lucide-react";
import { demoLeads } from "./data";
import type { Lead } from "./types";
import type { User } from "firebase/auth";
import { onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, signInWithPopup, GoogleAuthProvider, signOut } from "firebase/auth";
import { auth, firebaseReady } from "./firebase";

const nav = [
  { label: "Overview", icon: LayoutDashboard },
  { label: "Discover businesses", icon: Compass },
  { label: "Businesses", icon: Building2 },
  { label: "AI Agent", icon: Sparkles },
  { label: "Opportunities", icon: Target },
  { label: "Outreach drafts", icon: ClipboardList },
  { label: "Projects", icon: Activity }
];

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  useEffect(() => {
    if (!auth) { setAuthLoading(false); return; }
    return onAuthStateChanged(auth, current => { setUser(current); setAuthLoading(false); });
  }, []);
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

  if (authLoading) return <div className="auth-screen"><div className="auth-card"><div className="brand-mark">SH</div><h1>Loading workspace</h1><p>Checking your secure sign-in...</p></div></div>;
  if (!firebaseReady || !auth) return <SetupScreen />;
  if (!user) return <LoginScreen />;

  if (authLoading) return <div className="auth-screen"><div className="auth-card"><div className="brand-mark">SH</div><h1>Loading workspace</h1><p>Checking your secure sign-in...</p></div></div>;
  if (!firebaseReady || !auth) return <SetupScreen />;
  if (!user) return <LoginScreen />;

  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-mark">SH</div><div><strong>Sandeep</strong><span>BUSINESS HUNTER</span></div></div>
      <div className="workspace"><span className="workspace-dot" /> Sandeep Developments <ChevronDown size={14}/></div>
      <div className="nav-label">WORKSPACE</div>
      <nav>{nav.map(item => <button key={item.label} className={active === item.label ? "nav-item active" : "nav-item"} onClick={() => setActive(item.label)}><item.icon size={17}/><span>{item.label}</span>{item.label === "Outreach drafts" && <i>3</i>}</button>)}</nav>
      <div className="sidebar-bottom"><button className="nav-item" onClick={() => setActive("Settings")}><Settings size={17}/>Settings</button><button className="nav-item" onClick={() => setActive("Help")}><CircleHelp size={17}/>Help center</button><button className="profile profile-button" onClick={() => { if (auth) void signOut(auth); }}><div className="avatar">SD</div><div><strong>{user.displayName || user.email}</strong><small>Sign out</small></div><ChevronDown size={15}/></button></div>
    </aside>
    <main className="main">
      <header className="topbar"><div className="crumb">Workspace <span>/</span> {active}</div><div className="top-actions"><span className="status-pill"><span/> System ready</span><button className="icon-button" aria-label="Notifications"><Bell size={18}/></button><div className="avatar small">SD</div></div></header>
      <div className="page">
        <div className="welcome-row"><div><div className="eyebrow">YOUR BUSINESS GROWTH WORKSPACE</div><h1>{active === "Overview" ? "Find your next opportunity." : active}</h1><p>Discover local businesses, understand their digital needs, and organize opportunities.</p></div><button className="primary" onClick={() => setActive("Discover businesses")}><Compass size={16}/> Discover businesses</button></div>
        <div className="notice"><ShieldCheck size={18}/><div><strong>Human-approved outreach</strong><span>Research and message drafts stay in your workspace. Nothing is sent automatically.</span></div><span className="notice-tag">SAFE MODE</span></div>
        {active === "Discover businesses" && <DiscoverPanel user={user} onAdd={lead => setLeads(items => items.some(item => item.id === lead.id) ? items : [lead, ...items])} />}
        {active === "AI Agent" && <AgentPanel user={user} />}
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


interface AgentMessage { role: "user" | "assistant"; content: string; }
function AgentPanel({user}:{user:User}) {
  const [messages,setMessages] = useState<AgentMessage[]>([
    { role:"assistant", content:"Hi! I’m your Sandeep Business Hunter AI Agent. I can help plan business research, explain digital solutions, review public business listings, and prepare proposal drafts. What would you like to work on?" }
  ]);
  const [draft,setDraft] = useState("");
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState("");
  async function sendMessage(e:FormEvent) {
    e.preventDefault();
    const content = draft.trim();
    if (!content || busy) return;
    const next = [...messages,{role:"user" as const,content}];
    setMessages(next); setDraft(""); setBusy(true); setError("");
    try {
      const apiBase = (import.meta as any).env?.VITE_API_BASE_URL || "http://localhost:8787";
      const token = await user.getIdToken();
      const response = await fetch(apiBase + "/api/agent/chat", {
        method:"POST",
        headers:{"content-type":"application/json",Authorization:"Bearer "+token},
        body:JSON.stringify({messages:next.slice(-16)})
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "The AI Agent could not respond.");
      if (typeof data.reply !== "string" || !data.reply.trim()) throw new Error("The AI Agent returned an empty response.");
      setMessages(current=>[...current,{role:"assistant",content:data.reply}]);
    } catch(err) {
      setError(err instanceof Error ? err.message : "Unable to reach the AI Agent.");
    } finally { setBusy(false); }
  }
  return <section className="content-card agent-card">
    <div className="section-head"><div><h2>Business Hunter AI Agent</h2><p>Ask questions, plan research, and prepare ideas for human review.</p></div><Sparkles size={19}/></div>
    <div className="agent-safety"><ShieldCheck size={16}/> Uses your secure AI Gateway. It does not contact businesses or send messages.</div>
    <div className="agent-messages" aria-live="polite">
      {messages.map((message,index)=><div className={"agent-message "+message.role} key={index}><span>{message.role === "assistant" ? "AI AGENT" : "YOU"}</span><p>{message.content}</p></div>)}
      {busy && <div className="agent-typing">AI Agent is thinking...</div>}
    </div>
    {error && <div className="discover-error">{error}</div>}
    <form className="agent-composer" onSubmit={sendMessage}>
      <textarea value={draft} onChange={e=>setDraft(e.target.value)} placeholder="Ask your business assistant..." rows={2} maxLength={4000} disabled={busy}/>
      <button className="primary" type="submit" disabled={busy || !draft.trim()}><Send size={15}/>{busy ? "Sending..." : "Send"}</button>
    </form>
    <div className="agent-footnote">AI responses can be wrong. Verify facts and review all proposals before using them.</div>
  </section>;
}

function SetupScreen() {
  return <div className="auth-screen"><div className="auth-card"><div className="brand-mark">SH</div><div className="eyebrow">SANDEEP DEVELOPMENTS</div><h1>Connect Firebase Authentication</h1><p>This app requires Firebase sign-in before opening the workspace. Add your Firebase web configuration to the frontend environment variables, then rebuild.</p><code>VITE_FIREBASE_API_KEY<br/>VITE_FIREBASE_AUTH_DOMAIN<br/>VITE_FIREBASE_PROJECT_ID<br/>VITE_FIREBASE_APP_ID</code><small>Enable Email/Password and Google providers in Firebase Authentication.</small></div></div>;
}
function LoginScreen() {
  const [email,setEmail] = useState("");
  const [password,setPassword] = useState("");
  const [creating,setCreating] = useState(false);
  const [error,setError] = useState("");
  const [busy,setBusy] = useState(false);
  async function submit(e:FormEvent) {
    e.preventDefault(); if(!auth) return; setBusy(true); setError("");
    try {
      if(creating) await createUserWithEmailAndPassword(auth,email,password);
      else await signInWithEmailAndPassword(auth,email,password);
    } catch(err) { setError(err instanceof Error ? err.message : "Sign-in failed."); }
    finally { setBusy(false); }
  }
  async function google() {
    if(!auth) return; setBusy(true); setError("");
    try { await signInWithPopup(auth,new GoogleAuthProvider()); }
    catch(err) { setError(err instanceof Error ? err.message : "Google sign-in failed."); }
    finally { setBusy(false); }
  }
  return <div className="auth-screen"><form className="auth-card" onSubmit={submit}><div className="brand-mark">SH</div><div className="eyebrow">SANDEEP DEVELOPMENTS</div><h1>{creating ? "Create your workspace account" : "Welcome back"}</h1><p>Sign in to access your business research workspace.</p><label>Email address<input type="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com"/></label><label>Password<input type="password" required minLength={6} value={password} onChange={e=>setPassword(e.target.value)} placeholder="At least 6 characters"/></label>{error && <div className="discover-error">{error}</div>}<button className="primary auth-submit" disabled={busy}>{busy ? "Please wait..." : creating ? "Create account" : "Sign in"}</button><button type="button" className="google-button" disabled={busy} onClick={google}>Continue with Google</button><button type="button" className="auth-toggle" onClick={()=>{setCreating(v=>!v);setError("");}}>{creating ? "Already have an account? Sign in" : "New here? Create an account"}</button></form></div>;
}

function Metric({label,value,detail,icon}:{label:string;value:string;detail:string;icon:ReactNode}) { return <div className="metric"><div className="metric-top"><span>{label}</span><i>{icon}</i></div><strong>{value}</strong><small>{detail}</small></div>; }
function Step({n,title,text}:{n:string;title:string;text:string}) { return <div className="step"><b>{n}</b><div><strong>{title}</strong><span>{text}</span></div></div>; }

interface PlaceResult { id: string; name: string; address: string; website: string | null; phone: string | null; mapsUrl: string | null; websiteEvidence: string; }
function normalizeWhatsAppNumber(phone: string): string {
  const digits = phone.replace(/\\D/g, "");
  if (digits.length === 10) return "91" + digits;
  if (digits.startsWith("0")) return "91" + digits.slice(1);
  return digits;
}
function DiscoverPanel({onAdd,user}:{onAdd:(lead:Lead)=>void;user:User}) {
  const [location,setLocation] = useState("");
  const [term,setTerm] = useState("");
  const [kind,setKind] = useState("All categories");
  const [items,setItems] = useState<PlaceResult[]>([]);
  const [added,setAdded] = useState<string[]>([]);
  const [loading,setLoading] = useState(false);
  const [error,setError] = useState("");
  const [searched,setSearched] = useState(false);
  const [research,setResearch] = useState<Record<string,string>>({});
  const [researching,setResearching] = useState<string | null>(null);
  const [whatsappConsentConfirmed,setWhatsappConsentConfirmed] = useState(false);
  const [provider,setProvider] = useState("OpenStreetMap + Overpass API");

  async function search() {
    if (!location.trim()) { setError("Enter a city, area or locality to search."); return; }
    setLoading(true); setError(""); setSearched(false);
    try {
      const apiBase = (import.meta as any).env?.VITE_API_BASE_URL || "http://localhost:8787";
      const params = new URLSearchParams({ location: location.trim(), query: term.trim(), category: kind });
      const token = await user.getIdToken();
      const response = await fetch(apiBase + "/api/discover?" + params.toString(), { headers: { Authorization: "Bearer " + token } });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Business search failed.");
      setItems(data.items || []); setProvider(data.provider || "Business directory"); setAdded([]); setSearched(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to search right now.");
    } finally { setLoading(false); }
  }

  async function runResearch(item:PlaceResult) {
    setResearching(item.id);
    try {
      const apiBase = (import.meta as any).env?.VITE_API_BASE_URL || "http://localhost:8787";
      const token = await user.getIdToken();
      const response = await fetch(apiBase + "/api/research", {
        method: "POST",
        headers: { "content-type": "application/json", Authorization: "Bearer " + token },
        body: JSON.stringify({ business: { name:item.name, category:kind, area:item.address, website:item.website || "" } })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "AI research failed.");
      setResearch(current=>({...current,[item.id]:data.analysis}));
    } catch(err) {
      setResearch(current=>({...current,[item.id]:err instanceof Error ? err.message : "AI research failed."}));
    } finally { setResearching(null); }
  }

  function add(item:PlaceResult) {
    const lead:Lead = {
      id: "osm-" + item.id, name:item.name, category:kind === "All categories" ? "Local business" : kind,
      area:item.address, website:item.website || undefined, phone:item.phone || undefined,
      status:"New", evidence:"Potential", opportunity:"Needs owner-confirmed research",
      score:50, notes:"Imported from OpenStreetMap. Community-maintained listing and website information require manual verification."
    };
    onAdd(lead); setAdded(ids=>[...ids,item.id]);
  }

  return <section className="content-card discover-card">
    <div className="section-head"><div><h2>Find nearby businesses</h2><p>Search public business listings. Choose the location yourself.</p></div><Compass size={19}/></div>
    <div className="discover-form">
      <label>Location<input value={location} onChange={e=>setLocation(e.target.value)} placeholder="e.g. Gudivada, Andhra Pradesh"/></label>
      <label>Business category<select value={kind} onChange={e=>setKind(e.target.value)}><option>All categories</option><option>Healthcare</option><option>Retail</option><option>Food & restaurants</option><option>Education</option><option>Hospitality</option><option>Professional services</option><option>Other local services</option></select></label>
      <label>Optional search phrase<input value={term} onChange={e=>setTerm(e.target.value)} placeholder="e.g. independent shops"/></label>
      <button className="primary" onClick={search} disabled={loading}>{loading ? "Searching..." : <><Search size={15}/> Search businesses</>}</button>
    </div>
    {error && <div className="discover-error">{error}</div>}
    {searched && <div className="discover-results"><div className="results-heading"><strong>{items.length} listings found</strong><span>{provider} · verify before outreach</span></div>
      {items.length === 0 ? <div className="empty">No listings returned for this search. Try a nearby locality or broader category.</div> : items.map(item=><div className="result-row" key={item.id}><div className="business-icon"><Building2 size={17}/></div><div className="result-main"><strong>{item.name}</strong><span>{item.address}</span><small>{item.website ? "Website listed" : "No website listed"}{item.phone ? " · Public business phone: " + item.phone : " · No public phone returned"}</small></div><div className="result-actions">{item.mapsUrl && <a href={item.mapsUrl} target="_blank" rel="noreferrer">Map</a>}{item.phone && whatsappConsentConfirmed && <a className="subtle" href={"https://wa.me/" + item.phone.replace(/\\D/g,"").replace(/^0/,"91") + "?text=" + encodeURIComponent("Hello, I'm reaching out from Sandeep Developments. Would you be open to hearing about our software and digital services? If not, I won't message again.")} target="_blank" rel="noreferrer">WhatsApp draft</a>}<button className="subtle" disabled={researching===item.id} onClick={()=>runResearch(item)}>{researching===item.id ? "Researching..." : "AI research"}</button><button className="subtle" disabled={added.includes(item.id)} onClick={()=>add(item)}>{added.includes(item.id) ? "Added" : "Add lead"}</button></div>{research[item.id] && <div className="research-output">{research[item.id]}</div>}</div>)}
    </div>}
    <label className="whatsapp-consent"><input type="checkbox" checked={whatsappConsentConfirmed} onChange={e=>setWhatsappConsentConfirmed(e.target.checked)}/> I confirm I will only open WhatsApp drafts for business contacts who have explicitly agreed to receive WhatsApp messages.</label>
    <div className="provider-note"><ShieldCheck size={15}/> Phone numbers are public listing data, not permission to message. WhatsApp opens a draft only; you must review it and send it yourself. Verify details and follow WhatsApp rules.</div>
  </section>;
}