import React, { useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Activity, AudioLines, AudioWaveform, ChevronDown, Clock3, CloudUpload, Compass, Headphones, Home, Library, Menu, Mic2, Music2, Plus, Search, Settings2, SlidersHorizontal, Sparkles, Upload, WandSparkles, X } from 'lucide-react';
import './style.css';

const nav = [
  { id: 'dashboard', label: 'Dashboard', icon: Home },
  { id: 'cover', label: 'AI Cover', icon: WandSparkles },
  { id: 'changer', label: 'Voice Changer', icon: AudioWaveform },
  { id: 'library', label: 'Voice Library', icon: Library },
  { id: 'models', label: 'My Models', icon: Mic2 },
  { id: 'history', label: 'Audio History', icon: Clock3 },
];

function App() {
  const [page, setPage] = useState('dashboard');
  const [mobileNav, setMobileNav] = useState(false);
  const [file, setFile] = useState(null);
  const [mode, setMode] = useState('AI Cover');
  const [voice, setVoice] = useState('Select a voice');
  const [pitch, setPitch] = useState(0);
  const [indexRate, setIndexRate] = useState(0.75);
  const [notice, setNotice] = useState('');
  const [query, setQuery] = useState('');

  const title = nav.find(n => n.id === page)?.label || 'Dashboard';
  const voices = useMemo(() => [
    { name: 'Velvet', tag: 'Warm · Pop', tone: 'violet', initials: 'VE' },
    { name: 'Nova', tag: 'Bright · Hyperpop', tone: 'pink', initials: 'NO' },
    { name: 'Atlas', tag: 'Deep · Cinematic', tone: 'blue', initials: 'AT' },
    { name: 'Echo', tag: 'Airy · Electronic', tone: 'mint', initials: 'EC' },
  ].filter(v => v.name.toLowerCase().includes(query.toLowerCase())), [query]);

  function chooseFile(e) {
    const picked = e.target.files?.[0];
    if (picked) { setFile(picked); setNotice(''); }
  }

  function generate() {
    setNotice(file ? 'Frontend is ready. Connect the PolGen-RVC inference API to enable real generation.' : 'Upload an audio file first.');
  }

  function ToolForm({ kind }) {
    return <section className="panel tool-panel">
      <div className="panel-heading"><div><span className="eyebrow">VOICE WORKSPACE</span><h2>{kind}</h2><p>Prepare your audio and choose a voice model.</p></div><span className="live-dot">WORKSPACE</span></div>
      <label className="upload-zone">
        <input type="file" accept="audio/*" onChange={chooseFile} />
        <span className="upload-icon"><CloudUpload size={25}/></span>
        <strong>{file ? file.name : 'Drop your audio here'}</strong>
        <span>{file ? 'File selected · Tap to replace' : 'or tap to browse · WAV, MP3, M4A'}</span>
      </label>
      <div className="form-grid">
        <label className="field"><span>VOICE MODEL</span><select value={voice} onChange={e => setVoice(e.target.value)}><option>Select a voice</option><option>Velvet</option><option>Nova</option><option>Atlas</option><option>Echo</option></select></label>
        <label className="field"><span>PROCESSING MODE</span><select value={mode} onChange={e => setMode(e.target.value)}><option>AI Cover</option><option>Voice Changer</option></select></label>
      </div>
      <div className="range-card">
        <label className="range-label"><span>Pitch Shift</span><b>{pitch > 0 ? '+' : ''}{pitch}</b></label>
        <input type="range" min="-12" max="12" value={pitch} onChange={e => setPitch(Number(e.target.value))}/>
        <div className="range-hints"><span>-12 semitones</span><span>+12 semitones</span></div>
        <label className="range-label second"><span>Index Rate</span><b>{Number(indexRate).toFixed(2)}</b></label>
        <input type="range" min="0" max="1" step="0.01" value={indexRate} onChange={e => setIndexRate(Number(e.target.value))}/>
        <div className="range-hints"><span>Less influence</span><span>More influence</span></div>
      </div>
      <button className="primary-btn generate" onClick={generate}><Sparkles size={17}/> Generate audio</button>
      {notice && <p className="notice">{notice}</p>}
      <p className="fine-print">Generation will be enabled after the secure GPU inference service is connected.</p>
    </section>;
  }

  function Dashboard() {
    return <>
      <div className="welcome"><div><span className="eyebrow">YOUR CREATIVE SPACE</span><h2>Make your voice <em>unforgettable.</em></h2><p>Transform sound, explore new voices and bring your ideas to life.</p></div><div className="orb"><AudioLines size={46}/></div></div>
      <div className="section-title"><div><span className="eyebrow">GET STARTED</span><h3>Your studio tools</h3></div><span className="muted">Choose a workspace</span></div>
      <div className="tool-grid">
        <button className="tool-card" onClick={() => setPage('cover')}><span className="card-icon purple"><WandSparkles/></span><span className="card-title">AI Cover</span><span className="card-desc">Create a cover with an AI voice model.</span><span className="card-link">Open studio ↗</span></button>
        <button className="tool-card" onClick={() => setPage('changer')}><span className="card-icon blue"><AudioWaveform/></span><span className="card-title">Voice Changer</span><span className="card-desc">Transform vocals while keeping the performance.</span><span className="card-link">Open studio ↗</span></button>
        <button className="tool-card" onClick={() => setPage('library')}><span className="card-icon pink"><Library/></span><span className="card-title">Voice Library</span><span className="card-desc">Discover voices for your next creation.</span><span className="card-link">Explore voices ↗</span></button>
        <button className="tool-card" onClick={() => setPage('models')}><span className="card-icon mint"><Mic2/></span><span className="card-title">My Models</span><span className="card-desc">Manage your personal voice models.</span><span className="card-link">View models ↗</span></button>
      </div>
      <div className="bottom-grid"><section className="panel mini-panel"><div className="panel-heading"><div><span className="eyebrow">RECENT ACTIVITY</span><h3>Audio history</h3></div><button className="text-btn" onClick={() => setPage('history')}>View all ↗</button></div><div className="empty"><Clock3 size={22}/><span>Your generated audio will appear here.</span></div></section><section className="panel mini-panel status-panel"><span className="eyebrow">SYSTEM STATUS</span><h3>Studio overview</h3><div className="status-row"><span><i/> Frontend</span><b>Online</b></div><div className="status-row"><span><i className="pending"/> GPU engine</span><b className="pending-text">Not connected</b></div></section></div>
    </>;
  }

  function Content() {
    if (page === 'dashboard') return <Dashboard/>;
    if (page === 'cover' || page === 'changer') return <ToolForm kind={title}/>;
    if (page === 'library') return <section className="panel"><div className="panel-heading"><div><span className="eyebrow">DISCOVER</span><h2>Voice Library</h2><p>Explore available demo voice profiles.</p></div></div><div className="searchbox"><Search size={17}/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search voices..."/></div><div className="voice-grid">{voices.map(v => <button className="voice-card" key={v.name} onClick={() => {setVoice(v.name);setPage('cover')}}><span className={'voice-avatar '+v.tone}>{v.initials}</span><b>{v.name}</b><small>{v.tag}</small><span className="voice-action">Use voice ↗</span></button>)}</div><p className="fine-print">Demo profiles only. Add licensed voice models to the backend library before public launch.</p></section>;
    if (page === 'models') return <section className="panel empty-page"><span className="big-icon"><Mic2/></span><span className="eyebrow">YOUR COLLECTION</span><h2>My Models</h2><p>Your uploaded and trained voice models will appear here once model storage is connected.</p><button className="secondary-btn" onClick={() => setNotice('Model upload will be available after backend storage is configured.')}><Plus size={16}/> Add a model</button>{notice && <p className="notice">{notice}</p>}</section>;
    return <section className="panel empty-page"><span className="big-icon"><Clock3/></span><span className="eyebrow">YOUR CREATIONS</span><h2>Audio History</h2><p>Your processed audio files and generation status will be listed here after the inference API and storage are connected.</p></section>;
  }

  return <div className="app-shell">
    <aside className={'sidebar '+(mobileNav ? 'open' : '')}>
      <div className="brand"><div className="brand-mark"><AudioLines size={21}/></div><span>VOXERA<span className="brand-ai"> AI</span><small>VOICE STUDIO</small></span><button className="close-nav" onClick={() => setMobileNav(false)}><X/></button></div>
      <div className="nav-caption">WORKSPACE</div>
      <nav>{nav.map(item => {const Icon=item.icon;return <button key={item.id} className={'nav-item '+(page===item.id?'active':'')} onClick={() => {setPage(item.id);setMobileNav(false);setNotice('')}}><Icon size={18}/>{item.label}{item.id==='history'&&<span className="nav-arrow">›</span>}</button>})}</nav>
      <div className="sidebar-bottom"><div className="plan-card"><span className="plan-spark"><Sparkles size={16}/></span><b>VOXERA Studio</b><p>Your creative voice space.</p><span className="plan-status">PUBLIC BETA</span></div><button className="nav-item" onClick={() => setNotice('Settings will be available in a future update.')}><Settings2 size={18}/> Settings</button><div className="profile"><div className="profile-avatar">V</div><div><b>Creator</b><small>Personal workspace</small></div><ChevronDown size={16}/></div></div>
    </aside>
    {mobileNav && <button className="scrim" onClick={() => setMobileNav(false)} aria-label="Close menu"/>}
    <main className="main">
      <header className="topbar"><button className="menu-btn" onClick={() => setMobileNav(true)}><Menu/></button><div className="breadcrumb">Workspace <span>/</span> <b>{title}</b></div><div className="top-actions"><span className="beta-pill"><i/> BETA</span><button className="avatar-small">V</button></div></header>
      <div className="page-content"><div className="page-heading"><div><span className="eyebrow">VOXERA AI / WORKSPACE</span><h1>{title}</h1></div><div className="heading-date"><Activity size={15}/> Creative mode</div></div><div className="page-transition" key={page}><Content/></div></div>
      <footer>© 2026 VOXERA AI <span>Built for creative voices.</span></footer>
    </main>
    <nav className="mobile-dock" aria-label="Primary navigation">{nav.slice(0,4).map(item => {const Icon=item.icon;return <button key={item.id} aria-current={page===item.id?'page':undefined} className={page===item.id?'on':''} onClick={() => {setPage(item.id);setNotice('');}}><span className="dock-icon"><Icon size={19} strokeWidth={page===item.id?2.5:2}/></span><span className="dock-label">{item.label==='Dashboard'?'Home':item.label==='Voice Changer'?'Changer':item.label}</span></button>})}</nav>
  </div>;
}

createRoot(document.getElementById('root')).render(<App/>);