import React, { useEffect, useMemo, useState } from 'react';
import { BrowserRouter, NavLink, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, BarChart3, Bell, CalendarDays, Check, ChevronDown, CircleHelp, Clock3, Download, ExternalLink, FileText, Fingerprint, Gauge, Globe2, Inbox, LayoutDashboard, LockKeyhole, Menu, MessageSquareText, PhoneCall, Radar, ScanLine, Search, Settings as SettingsIcon, Shield, ShieldAlert, ShieldCheck, ShieldHalf, Sparkles, Trash2, TriangleAlert, X, QrCode } from 'lucide-react';
import axios from 'axios';
import ThemeSwitcher from './src/components/ThemeSwitcher.jsx';
import SettingsPage from './src/pages/SettingsPage.jsx';
import PageHeading from './src/pages/PageHeading.jsx';
import QRCodeScanner from './src/components/QRCodeScanner.jsx';
import { AppearanceProvider, useAppearance } from './src/context/AppearanceContext.jsx';
const logoAssets = import.meta.glob('./src/assets/safebharat-logo.{png,jpg,jpeg,webp,svg,png.jpeg}', { eager: true, query: '?url', import: 'default' });
const safeBharatLogo = Object.values(logoAssets)[0] || null;
import './src/styles.css';

const api = axios.create({ baseURL: import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000/api', timeout: 30000 });
const riskClass = (level='Safe') => `risk-${String(level).toLowerCase()}`;
const prettyDate = value => value ? new Date(value).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : '—';

function LiveDateTime() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  const date = now.toLocaleDateString(undefined, { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' });
  const time = now.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });
  return <div className="live-datetime" aria-label={`Current local date and time: ${date}, ${time}`}>
    <span className="datetime-date"><CalendarDays size={14}/>{date}</span>
    <span className="datetime-time"><Clock3 size={14}/><time>{time}</time></span>
  </div>;
}
function AppShell() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [helplineOpen, setHelplineOpen] = useState(false);
  const location = useLocation();
  useEffect(() => setMobileOpen(false), [location.pathname]);
  const nav = [
    { to: '/', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/analyzer', label: 'Threat analyzer', icon: ScanLine },
    { to: '/history', label: 'Scan history', icon: Clock3 },
    { to: '/about', label: 'How it works', icon: CircleHelp },
    { to: '/settings', label: 'Settings', icon: SettingsIcon },
  ];
  return <div className="app-shell">
    <aside className={`sidebar ${mobileOpen ? 'sidebar-open' : ''}`}>
      <div className="brand">{safeBharatLogo ? <img className="brand-logo" src={safeBharatLogo} alt="SafeBharat"/> : <div className="brand-wordmark"><b>SafeBharat</b><small>DIGITAL SAFETY</small></div>}<button className="icon-button close-mobile" onClick={()=>setMobileOpen(false)} aria-label="Close menu"><X size={18}/></button></div>
      <div className="workspace-label">WORKSPACE <ChevronDown size={13}/></div>
      <div className="workspace"><div className="workspace-icon"><Fingerprint size={18}/></div><div><b>Personal security</b><small>Free workspace</small></div><span className="online-dot"/></div>
      <div className="nav-label">MENU</div>
      <nav className="side-nav">{nav.map(item => <NavLink key={item.to} end={item.end} to={item.to} className={({isActive})=>`nav-item ${isActive?'active':''}`}><item.icon size={18}/><span>{item.label}</span>{item.to==='/analyzer'&&<span className="nav-new">NEW</span>}</NavLink>)}</nav>
      <div className="sidebar-bottom"><div className="privacy-card"><div className="privacy-icon"><LockKeyhole size={16}/></div><button className="privacy-card-title" type="button" onClick={()=>setHelplineOpen(true)}>Your safety matters</button><p>Submitted links are inspected without visiting them.</p><button className="privacy-help-link" type="button" onClick={()=>setHelplineOpen(true)}>Cybercrime helpline <ArrowRight size={13}/></button></div><div className="profile-row"><div className="avatar">SC</div><div><b>Security analyst</b><small>Local workspace</small></div><button className="icon-button" aria-label="Profile menu"><ChevronDown size={15}/></button></div></div>
    </aside>
    {mobileOpen&&<button className="mobile-scrim" onClick={()=>setMobileOpen(false)} aria-label="Close navigation"/>}
    {helplineOpen&&<CybercrimeDialog onClose={()=>setHelplineOpen(false)}/>}
    <main className="main-area"><header className="topbar"><button className="icon-button menu-toggle" onClick={()=>setMobileOpen(true)} aria-label="Open menu"><Menu size={20}/></button><div className="breadcrumb"><span>Workspace</span><span className="crumb-slash">/</span><b>{nav.find(n=>n.to===location.pathname)?.label || (location.pathname.startsWith('/history/')?'Scan details':'Overview')}</b></div><ThemeSwitcher/><div className="top-actions"><LiveDateTime/><div className="system-status"><span className="online-dot"/> API <b id="api-state">Connecting</b></div><button className="icon-button notification-button" aria-label="Notifications"><Bell size={18}/><i/></button><div className="top-avatar">SC</div></div></header>
      <Routes><Route path="/" element={<Dashboard/>}/><Route path="/analyzer" element={<Analyzer/>}/><Route path="/history" element={<History/>}/><Route path="/history/:id" element={<ScanDetails/>}/><Route path="/about" element={<About/>}/><Route path="/settings" element={<SettingsPage/>}/><Route path="*" element={<NotFound/>}/></Routes>
      <footer className="footer"><span>SafeBharat <span className="footer-dot">•</span> Security starts with a second look.</span><span>Analysis is advisory and may not detect every threat.</span></footer>
    </main>
  </div>;
}


function CybercrimeDialog({ onClose }) {
  useEffect(() => {
    const closeOnEscape = event => { if (event.key === 'Escape') onClose(); };
    document.addEventListener('keydown', closeOnEscape);
    return () => document.removeEventListener('keydown', closeOnEscape);
  }, [onClose]);
  return <div className="help-dialog-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}>
    <section className="help-dialog" role="dialog" aria-modal="true" aria-labelledby="cybercrime-dialog-title">
      <button className="icon-button help-dialog-close" type="button" onClick={onClose} aria-label="Close cybercrime helpline"><X size={18}/></button>
      <div className="help-dialog-icon"><PhoneCall size={21}/></div>
      <div className="eyebrow">INDIA CYBERCRIME SUPPORT</div>
      <h2 id="cybercrime-dialog-title">Need help reporting cybercrime?</h2>
      <p>Call the National Cyber Crime Helpline:</p>
      <a className="helpline-number" href="tel:1930">1930</a>
      <p className="help-dialog-note">You can also report a cybercrime through the Government of India’s National Cyber Crime Reporting Portal.</p>
      <a className="button button-primary help-report-link" href="https://cybercrime.gov.in" target="_blank" rel="noreferrer">Report online <ExternalLink size={15}/></a>
    </section>
  </div>;
}
function MetricCard({icon:Icon,label,value,detail,tone='blue',trend}) {return <div className="metric-card"><div className="metric-top"><span className={`metric-icon ${tone}`}><Icon size={18}/></span><span className="metric-trend">{trend||<span className="trend-neutral">ALL TIME</span>}</span></div><div className="metric-value">{value}</div><div className="metric-label">{label}</div><div className="metric-detail">{detail}</div></div>}
function Dashboard() {
  const [stats,setStats]=useState(null),[recent,setRecent]=useState([]),[error,setError]=useState(''),[loading,setLoading]=useState(true);
  const load=async()=>{setLoading(true);try{const [s,h]=await Promise.all([api.get('/dashboard/stats'),api.get('/history?limit=5')]);setStats(s.data);setRecent(h.data.items||[]);setError('');document.getElementById('api-state').textContent='Online'}catch(e){setError(e.response?.data?.detail||'Could not reach the analysis API. Start the backend and refresh.');document.getElementById('api-state').textContent='Offline'}finally{setLoading(false)}};
  useEffect(()=>{load()},[]);
  const counts=stats?.by_risk_level||{};
  return <div className="page-content"><PageHeading eyebrow="SECURITY OVERVIEW" title="Good day, analyst" description="Here’s what’s happening across your security scans." action={<NavLink className="button button-primary" to="/analyzer"><ScanLine size={16}/> New analysis <ArrowRight size={15}/></NavLink>}/>
    {error&&<div className="alert alert-warning"><TriangleAlert size={18}/><div><b>Backend connection unavailable</b><p>{error}</p></div><button className="button button-small button-outline" onClick={load}>Retry</button></div>}
    <div className="section-kicker"><span>YOUR ACTIVITY</span><span className="live-indicator"><i/> LIVE DATA</span></div>
    <div className="metric-grid"><MetricCard icon={ScanLine} label="Total scans" value={loading?'—':stats?.total_scans??0} detail="All recorded analyses" tone="blue" trend={<span className="trend-neutral">TOTAL</span>}/><MetricCard icon={ShieldCheck} label="Safe" value={loading?'—':counts.Safe??0} detail="No major indicators found" tone="green" trend={<span className="mini-tag safe">SAFE</span>}/><MetricCard icon={ShieldHalf} label="Needs a closer look" value={loading?'—':(counts.Low??0)+(counts.Medium??0)} detail="Low and medium risk scans" tone="purple" trend={<span className="mini-tag medium">REVIEW</span>}/><MetricCard icon={ShieldAlert} label="High risk" value={loading?'—':(counts.High??0)+(counts.Critical??0)} detail="High and critical scans" tone="red" trend={<span className="mini-tag critical">ALERT</span>}/></div>
    <div className="dashboard-grid"><section className="panel recent-panel"><div className="panel-heading"><div><h2>Recent scans</h2><p>Your latest analyzed messages and links</p></div><NavLink className="text-link" to="/history">View history <ArrowRight size={14}/></NavLink></div>{loading?<div className="empty-state"><span className="spinner"/> Loading scan history…</div>:recent.length?<div className="scan-list">{recent.map(item=><ScanRow key={item.scan_id} item={item}/>)}</div>:<div className="empty-state"><div className="empty-icon"><Inbox size={21}/></div><b>No scans yet</b><span>Analyze a suspicious message or URL to see results here.</span><NavLink to="/analyzer" className="text-link">Start your first scan <ArrowRight size={14}/></NavLink></div>}</section>
      <section className="panel posture-panel"><div className="panel-heading"><div><h2>Risk snapshot</h2><p>Distribution of recorded scans</p></div><div className="round-icon"><BarChart3 size={17}/></div></div>{stats?.total_scans? <RiskSnapshot counts={counts} total={stats.total_scans}/>:<div className="snapshot-empty"><div className="snapshot-ring"><Shield size={26}/></div><b>{loading?'Loading…':'No scan data yet'}</b><span>{loading?'Fetching dashboard metrics':'Your risk distribution will appear after your first analysis.'}</span></div>}<div className="posture-note"><Sparkles size={15}/><span>Every scan is evaluated with transparent, evidence-based signals.</span></div></section></div>
    <div className="bottom-callout"><div className="callout-icon"><Radar size={22}/></div><div><b>Something feel off?</b><span>Paste the message or link and let SafeBharat inspect the warning signs.</span></div><NavLink className="button button-dark" to="/analyzer">Analyze a threat <ArrowRight size={15}/></NavLink><div className="callout-orb orb-one"/><div className="callout-orb orb-two"/></div>
  </div>
}
function RiskSnapshot({ counts, total }) {
  const levels = [
    { label: 'Critical', color: '#ed617b' },
    { label: 'High', color: '#f28c60' },
    { label: 'Medium', color: '#e7b44e' },
    { label: 'Low', color: '#82cba2' },
    { label: 'Safe', color: '#43c997' },
  ];
  let cursor = 0;
  const segments = levels.map(level => {
    const start = cursor;
    cursor += ((counts[level.label] || 0) / total) * 100;
    return `${level.color} ${start}% ${cursor}%`;
  });
  return <div className="risk-overview">
    <div className="risk-donut-wrap">
      <div className="risk-donut" style={{ background: `conic-gradient(${segments.join(',')})` }} role="img" aria-label={`Risk distribution across ${total} scans`}>
        <div className="risk-donut-center"><b>{total}</b><span>SCANS</span></div>
      </div>
      <span className="donut-caption">Risk distribution</span>
    </div>
    <div className="risk-legend">{levels.map(level => {
      const count = counts[level.label] || 0;
      const percent = Math.round((count / total) * 100);
      return <div className="risk-legend-row" key={level.label}>
        <div className="risk-legend-copy"><span className="risk-legend-name"><i style={{ background: level.color }}/>{level.label}</span><span className="risk-legend-value">{count}<small>{percent}%</small></span></div>
        <div className="risk-legend-track"><span style={{ width: `${percent}%`, background: level.color }}/></div>
      </div>;
    })}</div>
  </div>;
}
function ScanRow({item}) {return <NavLink to={`/history/${item.scan_id}`} className="scan-row"><div className={`scan-type-icon ${item.input_type}`}>
  {item.input_type==='url'?<Globe2 size={17}/>:item.input_type==='sms'?<MessageSquareText size={17}/>:<FileText size={17}/>}</div><div className="scan-row-main"><b>{item.input_preview||`${item.input_type} scan`}</b><span>{item.input_type?.toUpperCase()} <i>•</i> {prettyDate(item.created_at)}</span></div><div className="scan-score"><b>{item.risk_score}</b><small>/ 100</small></div><span className={`risk-pill ${riskClass(item.risk_level)}`}>{item.risk_level}</span><ArrowRight className="row-arrow" size={15}/></NavLink>}

function Analyzer() {
 const [type,setType]=useState('email'),[content,setContent]=useState(''),[busy,setBusy]=useState(false),[result,setResult]=useState(null),[error,setError]=useState(''),[qrOpen,setQrOpen]=useState(false);
 const nav=useNavigate();
 const analyze=async e=>{e.preventDefault();if(!content.trim()){setError('Paste a message or URL to analyze.');return}if(content.length>20000){setError('Please keep input under 20,000 characters.');return}setBusy(true);setError('');setResult(null);try{const {data}=await api.post(`/analyze/${type}`,{content:content.trim()});setResult(data)}catch(err){setError(err.response?.data?.detail||'Analysis failed. Check that the backend is running and try again.')}finally{setBusy(false)}};
 const reset=()=>{setResult(null);setError('');setContent('')};
 return <div className="page-content"><PageHeading eyebrow="THREAT ANALYSIS" title="Threat analyzer" description="Inspect suspicious messages and links with explainable security signals." action={<div className="privacy-chip"><LockKeyhole size={14}/> Private by design</div>}/>
  <div className="analyzer-layout"><section className="panel analyzer-panel"><div className="panel-heading analyzer-title"><div><div className="panel-title-icon"><ScanLine size={17}/></div><h2>What would you like to inspect?</h2><p>Choose the content type, then paste the message or URL below.</p></div></div>
   <div className="type-picker" role="tablist" aria-label="Content type">{[['email','Email',FileText],['sms','SMS',MessageSquareText],['url','URL',Globe2]].map(([id,label,Icon])=><button type="button" role="tab" aria-selected={type===id} className={`type-option ${type===id?'selected':''}`} key={id} onClick={()=>{setType(id);setResult(null);setError('')}}><Icon size={17}/><span>{label}</span>{type===id&&<Check size={14} className="type-check"/>}</button>)}</div>
   <div className="qr-launch-row"><span>Have a suspicious QR code?</span><button type="button" className="text-button" onClick={()=>setQrOpen(true)}><QrCode size={15}/> Scan QR code</button></div>
   <form onSubmit={analyze}><label className="input-label" htmlFor="threat-input">{type==='url'?'Suspicious URL':'Message content'} <span>REQUIRED</span></label><div className="input-wrap"><textarea id="threat-input" value={content} onChange={e=>setContent(e.target.value)} placeholder={type==='email'?'Paste the suspicious email here…\n\nInclude the sender, subject, and full message if available.':type==='sms'?'Paste the suspicious text message here…\n\nInclude any sender details or links shown.':'Paste a URL to inspect…\n\nExample: https://example.com/login'} rows={type==='url'?4:9} maxLength={20000}/><div className="textarea-meta"><span><LockKeyhole size={12}/> Your input is not displayed publicly</span><span>{content.length.toLocaleString()} / 20,000</span></div></div>
   {error&&<div className="inline-error"><TriangleAlert size={15}/>{error}</div>}
   <div className="form-actions"><button className="button button-primary analyze-button" type="submit" disabled={busy||!content.trim()}>{busy?<><span className="spinner spinner-light"/> Analyzing signals…</>:<><Sparkles size={16}/> Analyze {type==='url'?'URL':'message'} <ArrowRight size={15}/></>}</button><span><ShieldCheck size={14}/> Submitted URLs are never opened</span></div>
   </form>
  </section><aside className="analyzer-aside"><div className="aside-card scan-guide"><div className="aside-icon"><ShieldHalf size={19}/></div><h3>What we look for</h3><ul><li><Check size={14}/> Impersonation and fake alerts</li><li><Check size={14}/> Urgency and fear tactics</li><li><Check size={14}/> Credential or payment requests</li><li><Check size={14}/> Suspicious URL patterns</li><li><Check size={14}/> Prize and reward manipulation</li></ul></div><div className="aside-card safe-tip"><div className="tip-heading"><div className="tip-icon"><LockKeyhole size={16}/></div><b>Safe analysis</b></div><p>We inspect URL text and structure without connecting to the destination. Avoid clicking suspicious links while you investigate.</p><NavLink to="/about">Learn how it works <ArrowRight size={13}/></NavLink></div></aside></div>
  {busy&&<div className="analysis-progress"><div className="progress-spinner"><Radar size={22}/></div><div><b>Checking the warning signs</b><span>Reviewing language, intent, and structure…</span></div><div className="progress-track"><i/></div></div>}
  {result&&<AnalysisResult result={result} onNew={reset} onHistory={()=>nav('/history')}/>}
  {qrOpen&&<QRCodeScanner onClose={()=>setQrOpen(false)} onDecoded={url=>{setType('url');setContent(url);setResult(null);setError('');setQrOpen(false)}}/>}
 </div>
}
function AnalysisResult({ result, onNew, onHistory }) {
  const { preferences } = useAppearance();
  const score = Math.max(0, Math.min(100, Number(result.risk_score) || 0));
  const indicators = result.phishing_indicators || [];
  const patterns = result.social_engineering_patterns || [];
  const urls = result.suspicious_urls || [];
  const colors = { Safe: '#43d6a0', Low: '#82cba2', Medium: '#e7b44e', High: '#f28c60', Critical: '#ed617b' };
  const accent = colors[result.risk_level] || '#a78bfa';
  const signalsCount = indicators.length + patterns.length + urls.length;
  return <section className={`panel result-panel ${riskClass(result.risk_level)}`} style={{ '--result-accent': accent }}>
    <div className="result-header">
      <div className="result-title-block">
        <div className="eyebrow"><span className="eyebrow-dot"/> ANALYSIS COMPLETE</div>
        <h2>Security assessment</h2>
        <p className="result-meta"><span>Scan ID <code>{result.scan_id}</code></span><i/><time>{prettyDate(result.created_at)}</time></p>
      </div>
      <div className="result-header-actions"><button className="button button-outline report-button" onClick={()=>exportReport(result)}><Download size={15}/> Save report</button><button className="button button-outline" onClick={onNew}><ScanLine size={15}/> New scan</button></div>
    </div>
    <div className="result-summary">
      <div className="score-gauge" style={{ '--score': `${score * 3.6}deg` }} role="img" aria-label={`Risk score ${score} out of 100`}>
        <div className="gauge-inner"><b>{score}</b><span>RISK SCORE</span><small>OUT OF 100</small></div>
      </div>
      <div className="result-verdict">
        <div className="verdict-topline"><span className="risk-pill"><span className="verdict-dot"/>{result.risk_level} risk</span><span className="verdict-caption">THREAT CLASSIFICATION</span></div>
        <h3>{result.risk_level === 'Safe' ? 'No major warning signs found' : result.risk_level === 'Low' ? 'A few caution signs detected' : result.risk_level === 'Medium' ? 'Review this carefully' : result.risk_level === 'High' ? 'This looks potentially dangerous' : 'Strong signs of a threat'}</h3>
        {preferences.familyMode&&<div className="family-summary"><b>In simple terms</b><span>{familyExplanation(result.risk_level)}</span></div>}
        <p>{result.explanation}</p>
        <div className="analysis-mode"><span className="mode-dot"/>{result.analysis_mode === 'llm+rules' ? 'AI assisted + rule checks' : 'Rule-based analysis'}{result.ai_status && <span className="mode-sep">· {result.ai_status}</span>}</div>
      </div>
      <div className="result-summary-glow"/>
    </div>
    {result.detected_languages?.length>0&&<div className="language-tags"><Globe2 size={14}/><b>Language cues</b>{result.detected_languages.map(language=><span key={language}>{language}</span>)}</div>}
    <RiskTimeline rows={result.score_breakdown} score={score}/>
    <div className="result-columns">
      <div className="result-section indicators-section">
        <div className="result-section-title"><div className="section-icon warning"><TriangleAlert size={16}/></div><div><b>Detected indicators</b><span>{signalsCount} {signalsCount === 1 ? 'signal' : 'signals'} found</span></div></div>
        {signalsCount ? <div className="indicator-list">
          {[...indicators, ...patterns].map((item, index) => <div className="indicator-item" key={`i${index}`}><span className="indicator-bullet"/><div><b>{typeof item === 'string' ? item : item.title || item.name || 'Indicator'}</b>{typeof item === 'object' && item.evidence && <p>{item.evidence}</p>}</div></div>)}
          {urls.map((url, index) => <div className="indicator-item url-indicator" key={`u${index}`}><span className="indicator-bullet"/><div><b>{typeof url === 'string' ? url : url.url || url.title}</b>{typeof url === 'object' && (url.reason || url.evidence) && <p>{url.reason || url.evidence}</p>}</div></div>)}
        </div> : <div className="no-indicators"><ShieldCheck size={18}/> No clear indicators detected by current checks.</div>}
        {result.url_analysis && <div className="url-facts"><b>URL structure</b><span>HTTPS: {result.url_analysis.https ? 'Yes' : 'No'}</span>{result.url_analysis.host && <span>Host: <code>{result.url_analysis.host}</code></span>}</div>}
      </div>
      <div className="result-section advice-section">
        <div className="result-section-title"><div className="section-icon advice"><Sparkles size={16}/></div><div><b>Recommended actions</b><span>Practical next steps</span></div></div>
        <ul className="recommendation-list">{(result.recommendations || []).map((recommendation, index) => <li key={index}><span>{String(index + 1).padStart(2, '0')}</span>{typeof recommendation === 'string' ? recommendation : recommendation.text || recommendation.action}</li>)}</ul>
        <div className="result-actions"><button className="text-button" onClick={onHistory}>Open scan history <ArrowRight size={14}/></button></div>
      </div>
    </div>
    <div className="result-disclaimer"><LockKeyhole size={14}/> This automated assessment can make mistakes. Verify requests through an official channel before acting.</div>
  </section>;
}
function familyExplanation(level) {
  if (level === 'Safe') return 'Our checks did not find strong warning signs. Still, be careful with unexpected messages and links.';
  if (level === 'Low') return 'We found a few things to double-check. Do not rush, and confirm who sent this through a trusted contact method.';
  if (level === 'Medium') return 'Some parts look suspicious. Avoid clicking links or sharing codes until you confirm the message is real.';
  return 'This could be dangerous. Do not click links, send money, or share passwords or one-time codes. Ask someone you trust for help.';
}
function RiskTimeline({ rows, score }) {
  if (!Array.isArray(rows) || rows.length === 0) return <section className="risk-timeline"><div className="timeline-heading"><div><span className="eyebrow">TRANSPARENT SCORING</span><h3>Risk score timeline</h3><p>Signal-by-signal contribution to the final score.</p></div><span className="timeline-total">{score}<small>/ 100</small></span></div><div className="timeline-empty">Detailed contributions are available for new scans.</div></section>;
  const total = rows.reduce((sum, row) => sum + Math.max(0, Number(row.points) || 0), 0);
  return <section className="risk-timeline"><div className="timeline-heading"><div><span className="eyebrow">TRANSPARENT SCORING</span><h3>Risk score timeline</h3><p>See which evidence raised this scan’s score.</p></div><span className="timeline-total">{score}<small>/ 100</small></span></div><div className="timeline-track">{rows.map((row,index)=><article className="timeline-row" key={`${row.signal}-${index}`}><div className="timeline-node"><span/></div><div className="timeline-row-main"><div className="timeline-row-top"><b>{row.signal}</b><span className={`signal-source ${row.source||'rule'}`}>{sourceLabel(row.source)}</span></div><p>{row.evidence}</p><div className="contribution-track"><span style={{width:`${Math.max(3,Math.min(100,(Number(row.points)||0)/Math.max(total,1)*100))}%`}}/></div></div><strong className="contribution-points">+{row.points}</strong></article>)}</div><div className="timeline-footer"><span>{rows.length} scoring {rows.length===1?'signal':'signals'}</span><b>Contributions total {total} points</b></div></section>;
}
function sourceLabel(source) { return source === 'ai' ? 'AI adjustment' : source === 'url_rule' ? 'URL checks' : source === 'multilingual_rule' ? 'Language check' : 'Rule check'; }
function escapeHtml(value) { return String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char])); }
function exportReport(result) {
  const score=Math.max(0,Math.min(100,Number(result.risk_score)||0)), rows=Array.isArray(result.score_breakdown)?result.score_breakdown:[];
  const timeline=rows.map(row=>`<li><b>${escapeHtml(row.signal)}</b> <strong>+${Number(row.points)||0}</strong><br><span>${escapeHtml(row.evidence)}</span></li>`).join('');
  const recommendations=(result.recommendations||[]).map(item=>`<li>${escapeHtml(typeof item==='string'?item:item.text||item.action)}</li>`).join('');
  const doc=`<!doctype html><html><head><meta charset="utf-8"><title>SafeBharat security report</title><style>body{font:15px Arial,sans-serif;color:#172033;max-width:800px;margin:40px auto;padding:0 24px}header{border-bottom:2px solid #765be8;padding-bottom:16px}h1{margin:0;color:#44347d}.muted{color:#687386}.score{font-size:36px;font-weight:bold;color:#765be8;margin:18px 0}section{margin:24px 0}li{margin:10px 0;line-height:1.5}li strong{float:right;color:#765be8}.privacy{padding:12px;background:#f3f4f8;border-radius:8px}@media print{body{margin:0 auto}}</style></head><body><header><h1>SafeBharat</h1><span class="muted">Digital Safety &amp; Threat Intelligence</span></header><div class="score">${score}/100 · ${escapeHtml(result.risk_level)} risk</div><p><b>Scan type:</b> ${escapeHtml(result.input_type)} &nbsp; <b>Scanned:</b> ${escapeHtml(prettyDate(result.created_at))}</p><p><b>Scan ID:</b> ${escapeHtml(String(result.scan_id||'').slice(0,8))}…</p><section><h2>Assessment</h2><p>${escapeHtml(result.explanation)}</p></section><section><h2>Explainable score contributions</h2><ol>${timeline||'<li>No contribution details were recorded for this scan.</li>'}</ol></section><section><h2>Recommended actions</h2><ul>${recommendations}</ul></section><p class="privacy">Privacy: the submitted message and full URL are intentionally omitted from this report.</p><p class="muted">Automated analysis may make mistakes. Verify unexpected requests through official channels.</p><script>window.onload=()=>window.print()</script></body></html>`;
  const popup=window.open('','_blank','width=850,height=900');
  if(!popup){window.alert('Allow pop-ups to save the report as PDF.');return;}
  popup.opener=null;
  popup.document.open();popup.document.write(doc);popup.document.close();
}
function History(){const [items,setItems]=useState([]),[loading,setLoading]=useState(true),[error,setError]=useState(''),[query,setQuery]=useState(''),[filter,setFilter]=useState('All');const load=async()=>{setLoading(true);try{const {data}=await api.get('/history?limit=100');setItems(data.items||[]);setError('')}catch(e){setError(e.response?.data?.detail||'Could not load scan history. Make sure the backend is running and MongoDB is configured.')}finally{setLoading(false)}};useEffect(()=>{load()},[]);const filtered=useMemo(()=>items.filter(x=>(filter==='All'||x.risk_level===filter)&&`${x.input_preview||''} ${x.input_type||''}`.toLowerCase().includes(query.toLowerCase())),[items,filter,query]);const remove=async item=>{if(!window.confirm('Delete this scan from history?'))return;try{await api.delete(`/history/${item.scan_id}`);setItems(items.filter(x=>x.scan_id!==item.scan_id))}catch(e){setError(e.response?.data?.detail||'Could not delete this scan.')}};
return <div className="page-content"><PageHeading eyebrow="YOUR RECORDS" title="Scan history" description="Review previous analyses and revisit their security findings." action={<NavLink className="button button-primary" to="/analyzer"><ScanLine size={15}/> New analysis</NavLink>}/>{error&&<div className="alert alert-warning"><TriangleAlert size={18}/><div><b>History unavailable</b><p>{error}</p></div><button className="button button-small button-outline" onClick={load}>Retry</button></div>}<section className="panel history-panel"><div className="history-toolbar"><div className="search-box"><Search size={16}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search scans…"/></div><select value={filter} onChange={e=>setFilter(e.target.value)} aria-label="Filter by risk"><option>All</option>{['Safe','Low','Medium','High','Critical'].map(x=><option key={x}>{x}</option>)}</select><span className="history-count">{filtered.length} {filtered.length===1?'scan':'scans'}</span></div>{loading?<div className="empty-state"><span className="spinner"/> Loading history…</div>:filtered.length?<div className="history-table-wrap"><table className="history-table"><thead><tr><th>CONTENT</th><th>TYPE</th><th>RISK SCORE</th><th>LEVEL</th><th>DATE</th><th></th></tr></thead><tbody>{filtered.map(item=><tr key={item.scan_id}><td><NavLink className="history-content" to={`/history/${item.scan_id}`}>{item.input_preview||'Submitted content'}<small>ID {item.scan_id.slice(0,8)}</small></NavLink></td><td><span className="type-cell">{item.input_type}</span></td><td><b>{item.risk_score}</b><small>/100</small></td><td><span className={`risk-pill ${riskClass(item.risk_level)}`}>{item.risk_level}</span></td><td>{prettyDate(item.created_at)}</td><td><button className="icon-button delete-button" onClick={()=>remove(item)} aria-label="Delete scan"><Trash2 size={15}/></button></td></tr>)}</tbody></table></div>:<div className="empty-state"><div className="empty-icon"><Inbox size={21}/></div><b>{items.length?'No matching scans':'No scan history yet'}</b><span>{items.length?'Try changing your search or filter.':'Your saved analyses will appear here.'}</span>{!items.length&&<NavLink to="/analyzer" className="text-link">Start an analysis <ArrowRight size={14}/></NavLink>}</div>}</section></div>}
function ScanDetails(){const {id}=useLocation().pathname.match(/\/history\/([^/]+)/)?.[1]?{id:useLocation().pathname.match(/\/history\/([^/]+)/)[1]}:{id:''};const [result,setResult]=useState(null),[error,setError]=useState('');const nav=useNavigate();useEffect(()=>{api.get(`/history/${id}`).then(r=>setResult(r.data)).catch(e=>setError(e.response?.data?.detail||'Scan not found.'))},[id]);return <div className="page-content"><button className="back-link" onClick={()=>nav('/history')}>← Back to scan history</button>{error?<div className="alert alert-warning"><TriangleAlert size={18}/>{error}</div>:result?<AnalysisResult result={result} onNew={()=>nav('/analyzer')} onHistory={()=>nav('/history')}/>:<div className="panel empty-state"><span className="spinner"/> Loading scan…</div>}</div>}
function About(){return <div className="page-content"><PageHeading eyebrow="ABOUT SAFEBHARAT" title="A second look can stop a threat." description="Understand how your content is assessed and how to stay safer online."/><div className="about-hero panel"><div className="about-orb"><Shield size={30}/></div><div><div className="eyebrow">EXPLAINABLE SECURITY</div><h2>Clear signals. Safer decisions.</h2><p>SafeBharat checks suspicious text and URL structure for common phishing and scam patterns. It explains the indicators it finds and suggests practical next steps.</p></div></div><div className="about-grid"><InfoCard icon={MessageSquareText} title="Message signals" text="Looks for urgency, threats, credential requests, impersonation, suspicious attachments, and financial pressure."/><InfoCard icon={Globe2} title="URL structure" text="Checks URL formatting, HTTPS use, IP-based hosts, suspicious subdomains, lookalike brand names, and risky patterns without opening the link."/><InfoCard icon={Gauge} title="Explainable risk" text="A deterministic scoring engine combines detected indicators into a 0–100 score and a clear risk category."/><InfoCard icon={Sparkles} title="Optional AI" text="When configured, a language model can provide additional structured analysis. Otherwise results clearly identify rule-based mode."/></div><div className="safety-banner"><div className="tip-icon"><LockKeyhole size={17}/></div><div><b>Your submitted URLs are not visited.</b><p>Never use an analyzer as the only basis for a security decision. Confirm unexpected requests using a known, official contact method.</p></div></div></div>}
function InfoCard({icon:Icon,title,text}){return <div className="panel info-card"><div className="round-icon"><Icon size={17}/></div><h3>{title}</h3><p>{text}</p></div>}
function NotFound(){return <div className="page-content empty-state"><div className="empty-icon"><Search size={21}/></div><b>Page not found</b><NavLink to="/" className="text-link">Return to overview</NavLink></div>}
export default function App(){return <AppearanceProvider><BrowserRouter><AppShell/></BrowserRouter></AppearanceProvider>}

