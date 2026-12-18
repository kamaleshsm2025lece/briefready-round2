import { useEffect, useMemo, useState } from 'react'
import './App.css'

const starterRequest = `Hi! We’re launching our new plant-based protein line in September and need a campaign that feels energetic but still grounded in everyday wellness. We want to reach busy professionals who are trying to eat better without overcomplicating things. Please put together a social campaign with Instagram and TikTok content, including a few short videos and some static posts. The launch should feel premium but approachable. We’ll share product photos and the final nutrition information once they’re ready. Could we see a first pass before launch?`

const starterBrief = {
  project: 'Plant-based protein launch',
  objective: 'Build awareness and excitement for the new product line ahead of its September launch.',
  audience: 'Busy professionals who want to eat better without overcomplicating their routine.',
  tone: 'Energetic, grounded, premium but approachable',
  channels: 'Instagram and TikTok',
  timing: 'Launch in September · first pass requested before launch',
}

const sampleTasks = [
  { id: 'short-video', label: 'Short-form video concepts', detail: 'Instagram Reels + TikTok', checked: false },
  { id: 'static-posts', label: 'Static social posts', detail: 'Instagram feed', checked: false },
  { id: 'campaign-direction', label: 'Campaign creative direction', detail: 'Premium, approachable wellness', checked: false },
  { id: 'first-pass', label: 'First-pass review', detail: 'Before September launch', checked: false },
]

const sampleQuestions = [
  { priority: 'High', text: 'What is the exact launch date, and when do you need the first pass?', reason: 'Timing will shape the production and review schedule.' },
  { priority: 'High', text: 'How many videos and static posts should the campaign include?', reason: 'The request names formats but not quantities.' },
  { priority: 'High', text: 'What are the product name, key benefits, and approved nutrition claims?', reason: 'Product details and final nutrition information are still pending.' },
  { priority: 'Medium', text: 'Is there a budget or paid media plan for this launch?', reason: 'No budget or promotion plan was included.' },
  { priority: 'Medium', text: 'Who will review the first pass, and how many revision rounds should we plan for?', reason: 'The review process is not specified.' },
]

const sampleUnclear = [
  { label: 'Asset quantity', quote: '“a few short videos and some static posts”', note: '“A few” and “some” need a specific count.' },
  { label: 'Review timing', quote: '“a first pass before launch”', note: 'The sequence is clear, but the exact review date is not.' },
]

const iconPaths = {
  grid: <><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></>,
  inbox: <><path d="M4 4h16v13H4z"/><path d="M4 13h4l2 3h4l2-3h4"/></>,
  file: <><path d="M7 3h7l5 5v13H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z"/><path d="M14 3v6h5M9 14h6M9 17h6"/></>,
  settings: <><circle cx="12" cy="12" r="3"/><path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.6a8 8 0 0 1-1.5.9l-.3 1.8h-2.8l-.3-1.8a8 8 0 0 1-1.5-.9l-1.7.6-1.4-2.4L7.7 15a8 8 0 0 1 0-1.8l-1.4-1.1 1.4-2.4 1.7.6a8 8 0 0 1 1.5-.9l.3-1.8H14l.3 1.8a8 8 0 0 1 1.5.9l1.7-.6 1.4 2.4-1.4 1.1a8 8 0 0 1-.1 1.8Z" transform="translate(-1 -1)"/></>,
  plus: <><path d="M12 5v14M5 12h14"/></>,
  sparkle: <><path d="m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-2-5.8L4 11l6-2.2L12 3Z"/><path d="m19 14 .9 2.1L22 17l-2.1.9L19 20l-.9-2.1L16 17l2.1-.9L19 14Z"/></>,
  clock: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
  check: <path d="m5 12 4 4L19 6"/>,
  copy: <><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/></>,
  download: <><path d="M12 3v12m-5-5 5 5 5-5"/><path d="M5 17v4h14v-4"/></>,
  arrow: <><path d="M5 12h14m-6-6 6 6-6 6"/></>,
  edit: <><path d="m15 5 4 4M4 20l4-.8L19 8a2.8 2.8 0 0 0-4-4L4 15l-.8 5Z"/></>,
  menu: <><path d="M4 6h16M4 12h16M4 18h16"/></>,
  chevron: <path d="m9 18 6-6-6-6"/>,
  wand: <><path d="m15 4 5 5M5 19 19 5M4 7l1 2 2 1-2 1-1 2-1-2-2-1 2-1 1-2ZM17 14l1 2 2 1-2 1-1 2-1-2-2-1 2-1 1-2Z"/></>,
}

function Icon({ name, size = 18, strokeWidth = 1.8 }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">{iconPaths[name]}</svg>
}

function getSnippet(text, regex) {
  const match = text.match(regex)
  if (!match) return null
  const start = Math.max(0, text.lastIndexOf(' ', match.index - 1) + 1)
  const end = text.indexOf(' ', match.index + match[0].length)
  let excerpt = text.slice(start, end < 0 ? text.length : end).trim()
  if (excerpt.length > 100) excerpt = `${excerpt.slice(0, 97).trim()}…`
  return `“${excerpt}”`
}

function analyzeRequest(text) {
  const clean = text.trim()
  const lower = clean.toLowerCase()
  const facts = []
  const unclear = []
  const addFact = (label, regex) => {
    const quote = getSnippet(clean, regex)
    if (quote) facts.push({ label, quote })
  }
  addFact('Audience', /(?:reach|target|audience|for)\s+[^.!?]{4,90}/i)
  addFact('Channels', /(?:instagram|tiktok|linkedin|facebook|youtube|email|website)[^.!?]{0,70}/i)
  addFact('Timing', /\b(?:by|before|in|on)\b\s+(?:the\s+)?(?:launch|[a-z]+(?:\s+\d{1,2})?|\d{1,2}\s+[a-z]+|q[1-4])/i)
  addFact('Tone', /(?:feel|tone|sound|look)\s+[^.!?]{4,80}/i)
  addFact('Deliverables', /(?:campaign|content|posts|videos|landing page|newsletter|designs?)[^.!?]{0,80}/i)
  const vagueQuantity = getSnippet(clean, /\b(?:a few|some|several|multiple|a couple of|various)\b[^.!?]{0,65}/i)
  if (vagueQuantity) unclear.push({ label: 'Quantity', quote: vagueQuantity, note: 'The request uses a general quantity. Ask for a specific number.' })
  const looseTiming = getSnippet(clean, /\b(?:soon|as soon as possible|before launch|when ready|once they(?:’|')re ready|at some point)\b[^.!?]{0,55}/i)
  if (looseTiming) unclear.push({ label: 'Timing detail', quote: looseTiming, note: 'The sequence or timing is mentioned, but an exact date is not given.' })
  const subjective = getSnippet(clean, /\b(?:premium but approachable|energetic but|modern yet|professional but|fun but|bold yet)\b[^.!?]{0,65}/i)
  if (subjective) unclear.push({ label: 'Creative direction', quote: subjective, note: 'This is useful direction; confirm what it should look or sound like in practice.' })
  if (facts.length < 3) {
    const sentence = clean.split(/[.!?]/).find((part) => part.trim().length > 15)
    if (sentence) facts.push({ label: 'Request detail', quote: `“${sentence.trim().slice(0, 100)}${sentence.trim().length > 100 ? '…' : ''}”` })
  }

  const audience = (clean.match(/(?:reach|target|audience|for)\s+([^.!?]{4,90})/i) || [])[1]
  const channels = ['Instagram', 'TikTok', 'LinkedIn', 'Facebook', 'YouTube', 'Email', 'Website'].filter((channel) => lower.includes(channel.toLowerCase()))
  const tone = (clean.match(/(?:feel|tone|sound|look)\s+([^.!?]{4,80})/i) || [])[1]
  const timing = clean.match(/(?:in|by|before|on)\s+(?:the\s+)?(?:launch|[A-Z][a-z]+\s+\d{1,2}|September|October|November|December|January|February|March|April|May|June|July|August|Q[1-4])[^.!?]{0,35}/i)
  const hasBudget = /\$\s?\d|budget|spend|investment/i.test(clean)
  const hasQuantity = /\b\d+\s+(?:videos?|posts?|assets?|concepts?|weeks?|rounds?)\b/i.test(clean)
  const hasDeadline = /\b(?:by|before|on)\s+(?:\w+\s+\d{1,2}|\d{1,2}\/\d{1,2}|\w+day)\b/i.test(clean)
  const pendingProductInfo = /\b(?:product )?(?:photos|images|assets)\b|\b(?:final )?nutrition (?:facts|information|info)\b/i.test(clean) && /\b(?:once|when|after)\b[^.!?]{0,35}\bready\b/i.test(clean)
  const deliverables = []
  if (/video|reel|tiktok/i.test(lower)) deliverables.push({ id: 'video', label: 'Short-form video concepts', detail: channels.includes('TikTok') ? 'TikTok + social video' : 'Social video', checked: false })
  if (/static|post|social/i.test(lower)) deliverables.push({ id: 'posts', label: 'Social post concepts', detail: channels.join(' + ') || 'Social channels', checked: false })
  if (/campaign|launch/i.test(lower)) deliverables.push({ id: 'direction', label: 'Campaign creative direction', detail: 'Messaging + visual direction', checked: false })
  if (deliverables.length === 0) deliverables.push({ id: 'scope', label: 'Confirm the requested deliverables', detail: 'Scope needs clarification', checked: false })
  if (/first pass|first draft|review/i.test(lower)) deliverables.push({ id: 'review', label: 'First-pass review', detail: 'Review milestone requested', checked: false })
  const projectMatch = clean.match(/launching\s+(?:our\s+|the\s+)?([^.!?,]{5,50})/i) || clean.match(/(?:campaign|project|website)\s+for\s+(?:our\s+|the\s+)?([^.!?,]{5,50})/i)
  const projectName = projectMatch?.[1]?.replace(/\s+(?:in|by|and|with|that)\s+.*$/i, '').trim()
  const questions = []
  if (!hasDeadline || !timing) questions.push({ priority: 'High', text: 'What is the target launch date and first-pass deadline?', reason: 'The schedule needs exact dates to plan work and reviews.' })
  if (!hasQuantity) questions.push({ priority: 'High', text: 'How many assets or concepts should the first delivery include?', reason: 'Formats are easier to scope when quantities are confirmed.' })
  if (pendingProductInfo) questions.push({ priority: 'High', text: 'When will the final product photos and approved nutrition information be available?', reason: 'The request says these materials are still being prepared.' })
  if (!/product|service|brand|company|offer|feature/i.test(lower)) questions.push({ priority: 'High', text: 'What product, service, or offer should this work focus on?', reason: 'The core subject is not clearly defined in the request.' })
  if (!hasBudget) questions.push({ priority: 'Medium', text: 'Is there a budget or paid media plan we should work within?', reason: 'No budget or promotion plan was mentioned.' })
  if (!/reviewer|approval|stakeholder|revision/i.test(lower)) questions.push({ priority: 'Medium', text: 'Who will approve the work, and how many revision rounds should we plan for?', reason: 'The review and approval process is not yet clear.' })
  return {
    project: projectName ? `${projectName.replace(/^new\s+/i, '').replace(/\b\w/g, (letter) => letter.toUpperCase())} launch` : 'New client project',
    objective: (clean.match(/(?:need|want|goal is|aim is)\s+(?:to\s+)?([^.!?]{12,130})/i) || [])[1]?.trim() || `Create clear, effective work for the request: ${clean.split(/[.!?]/)[0].slice(0, 100)}${clean.length > 100 ? '…' : ''}`,
    audience: audience?.trim() || 'To be confirmed with the client',
    tone: tone?.trim() || 'To be confirmed with the client',
    channels: channels.join(', ') || 'To be confirmed with the client',
    timing: timing?.[0]?.trim() || 'To be confirmed with the client',
    facts,
    unclear,
    deliverables,
    questions,
    missing: [!hasBudget && 'Budget / media plan', !hasQuantity && 'Asset quantities', !hasDeadline && 'Exact deadline and review dates', pendingProductInfo && 'Final product photos and nutrition information'].filter(Boolean),
  }
}

function App() {
  const [request, setRequest] = useState(starterRequest)
  const [brief, setBrief] = useState(starterBrief)
  const [tasks, setTasks] = useState(sampleTasks)
  const [questions, setQuestions] = useState(sampleQuestions)
  const [facts, setFacts] = useState([
    { label: 'Audience', quote: '“reach busy professionals who are trying to eat better”' },
    { label: 'Channels', quote: '“Instagram and TikTok content”' },
    { label: 'Timing', quote: '“launch ... in September”' },
    { label: 'Tone', quote: '“energetic but still grounded in everyday wellness”' },
  ])
  const [unclear, setUnclear] = useState(sampleUnclear)
  const [missing, setMissing] = useState(['Asset quantities', 'Exact launch date', 'Budget / media plan'])
  const [activeNav, setActiveNav] = useState('Overview')
  const [notice, setNotice] = useState('')
  const [mobileMenu, setMobileMenu] = useState(false)
  const [analyzed, setAnalyzed] = useState(true)

  useEffect(() => {
    const saved = localStorage.getItem('briefready-draft')
    if (saved) {
      try {
        const data = JSON.parse(saved)
        if (data.request) setRequest(data.request)
        if (data.brief) setBrief(data.brief)
        if (data.tasks) setTasks(data.tasks)
        if (data.questions) setQuestions(data.questions)
        if (data.facts) setFacts(data.facts)
        if (data.unclear) setUnclear(data.unclear)
        if (data.missing) setMissing(data.missing)
        setAnalyzed(true)
      } catch { /* ignore a damaged local draft and keep the sample */ }
    }
  }, [])

  const doneCount = tasks.filter((task) => task.checked).length
  const progress = tasks.length ? Math.round((doneCount / tasks.length) * 100) : 0
  const wordCount = useMemo(() => request.trim() ? request.trim().split(/\s+/).length : 0, [request])

  const analyze = () => {
    if (!request.trim()) {
      setNotice('Paste a client request first, then analyze it.')
      return
    }
    const result = analyzeRequest(request)
    setBrief({
      project: result.project,
      objective: result.objective,
      audience: result.audience,
      tone: result.tone,
      channels: result.channels,
      timing: result.timing,
    })
    setFacts(result.facts)
    setUnclear(result.unclear)
    setTasks(result.deliverables)
    setQuestions(result.questions.length ? result.questions : [{ priority: 'Medium', text: 'Is there anything else we should know before work begins?', reason: 'A final alignment check helps avoid surprises.' }])
    setMissing(result.missing)
    setAnalyzed(true)
    setActiveNav('Overview')
    setNotice('Request analyzed. Review the extracted details and fill any gaps.')
    window.setTimeout(() => setNotice(''), 4200)
  }

  const updateBrief = (key, value) => setBrief((current) => ({ ...current, [key]: value }))
  const updateTask = (id) => setTasks((current) => current.map((task) => task.id === id ? { ...task, checked: !task.checked } : task))
  const saveDraft = () => {
    localStorage.setItem('briefready-draft', JSON.stringify({ request, brief, tasks, questions, facts, unclear, missing }))
    setNotice('Draft saved in this browser.')
    window.setTimeout(() => setNotice(''), 3000)
  }
  const briefText = `BRIEFREADY · PROJECT BRIEF\n\nProject\n${brief.project}\n\nObjective\n${brief.objective}\n\nAudience\n${brief.audience}\n\nTone & feel\n${brief.tone}\n\nChannels\n${brief.channels}\n\nTiming\n${brief.timing}\n\nConfirmed in the request\n${facts.map((fact) => `• ${fact.label}: ${fact.quote}`).join('\n')}\n\nNeeds clarification\n${unclear.length ? unclear.map((item) => `• ${item.label}: ${item.quote} — ${item.note}`).join('\n') : '• No obvious ambiguous phrases found; confirm details with the client.'}\n\nStill missing\n${missing.map((item) => `• ${item}`).join('\n') || '• No common intake gaps detected.'}\n\nDeliverables\n${tasks.map((task) => `${task.checked ? '☑' : '☐'} ${task.label} — ${task.detail}`).join('\n')}\n\nQuestions for the client\n${questions.map((question, index) => `${index + 1}. [${question.priority}] ${question.text}`).join('\n')}`
  const copyBrief = async () => {
    try {
      await navigator.clipboard.writeText(briefText)
      setNotice('Brief copied to clipboard.')
    } catch {
      setNotice('Clipboard access was blocked by the browser. Use Download brief instead.')
    }
    window.setTimeout(() => setNotice(''), 3600)
  }
  const downloadBrief = () => {
    const file = new Blob([briefText], { type: 'text/plain;charset=utf-8' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(file)
    link.download = `${brief.project.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'project'}-brief.txt`
    link.click()
    URL.revokeObjectURL(link.href)
    setNotice('Brief downloaded.')
    window.setTimeout(() => setNotice(''), 3000)
  }

  const navItems = [{ icon: 'grid', label: 'Overview' }, { icon: 'inbox', label: 'Requests', count: '01' }, { icon: 'file', label: 'Briefs' }]
  const visiblePanel = activeNav === 'Requests' ? 'requests' : activeNav === 'Briefs' ? 'briefs' : 'overview'

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileMenu ? 'sidebar-open' : ''}`}>
        <a className="brand" href="#top" onClick={() => setActiveNav('Overview')}>
          <span className="brand-mark"><Icon name="sparkle" size={20} /></span>
          <span>briefready<span className="brand-period">.</span></span>
        </a>
        <div className="workspace-switch"><div className="workspace-avatar">S</div><div className="workspace-copy"><b>Studio workspace</b><span>Free plan</span></div><span className="switch-caret">⌄</span></div>
        <div className="nav-caption">WORKSPACE</div>
        <nav className="main-nav" aria-label="Main navigation">
          {navItems.map((item) => <button key={item.label} className={`nav-link ${activeNav === item.label ? 'nav-active' : ''}`} onClick={() => { setActiveNav(item.label); setMobileMenu(false) }}><Icon name={item.icon} /><span>{item.label}</span>{item.count && <span className="nav-count">{item.count}</span>}</button>)}
        </nav>
        <button className="new-request" onClick={() => { setActiveNav('Requests'); setMobileMenu(false); document.getElementById('request-input')?.focus() }}><Icon name="plus" size={17} /> New request <span>⌘ N</span></button>
        <div className="sidebar-bottom"><div className="help-card"><div className="help-icon"><Icon name="sparkle" size={17} /></div><b>Good briefs make great work.</b><p>Get aligned early. Create confidently.</p><button onClick={() => setNotice('BriefReady turns client requests into clear, actionable briefs.')}>How it works <Icon name="arrow" size={14} /></button></div><button className="nav-link settings-link" onClick={() => setNotice('Your draft is stored only in this browser.') }><Icon name="settings" /><span>Settings</span></button><div className="user-profile"><div className="user-avatar">Y</div><div className="user-copy"><b>Your workspace</b><span>Local draft mode</span></div><span className="profile-dots">···</span></div></div>
      </aside>

      <main className="main-area" id="top">
        <header className="topbar"><button className="mobile-menu" aria-label="Open navigation" onClick={() => setMobileMenu(!mobileMenu)}><Icon name="menu" /></button><div className="breadcrumb"><span>Workspace</span><Icon name="chevron" size={15} /><strong>{activeNav}</strong></div><div className="topbar-right"><span className="autosave"><i /> Draft saved locally</span><button className="help-button" onClick={() => setNotice('Paste a request, analyze it, edit the brief, and copy it back to your workflow.')}>Help center</button><button className="user-avatar top-avatar" aria-label="Your profile">Y</button></div></header>

        {visiblePanel === 'overview' && <div className="page-content">
          <section className="welcome-row"><div><div className="eyebrow"><span className="eyebrow-dot" /> YOUR CREATIVE INTAKE DESK</div><h1>Turn requests into <em>ready-to-work</em> briefs.</h1><p className="welcome-sub">Get clarity on what’s confirmed, what’s missing, and what to ask next.</p></div><button className="date-pill"><Icon name="clock" size={15} /> Your workbench <span>⌄</span></button></section>

          <section className="stats-row" aria-label="Workspace summary"><div className="stat-card"><span className="stat-label">ACTIVE REQUEST</span><div className="stat-main"><span className="stat-icon lavender"><Icon name="inbox" size={17} /></span><strong>01</strong><span className="stat-trend">in progress</span></div><span className="stat-note">Your latest client intake</span></div><div className="stat-card"><span className="stat-label">BRIEF COMPLETENESS</span><div className="stat-main"><span className="stat-icon mint"><Icon name="check" size={17} /></span><strong>{facts.length >= 4 ? '72' : '48'}<small>%</small></strong><div className="mini-progress"><i style={{ width: `${facts.length >= 4 ? 72 : 48}%` }} /></div></div><span className="stat-note">A few details need follow-up</span></div><div className="stat-card"><span className="stat-label">OPEN QUESTIONS</span><div className="stat-main"><span className="stat-icon peach"><Icon name="sparkle" size={17} /></span><strong>{questions.length}</strong><span className="stat-trend">to clarify</span></div><span className="stat-note">Prioritized for your client</span></div><div className="stat-card"><span className="stat-label">NEXT MILESTONE</span><div className="stat-main"><span className="stat-icon blue"><Icon name="clock" size={17} /></span><strong className="milestone-stat">First pass</strong></div><span className="stat-note">Confirm the review date</span></div></section>

          <div className="section-heading"><div><span className="section-kicker">YOUR INTAKE</span><h2>Let’s get the brief clear.</h2></div><button className="subtle-link" onClick={() => { setRequest(starterRequest); setNotice('Sample request restored.') }}>Use sample request <Icon name="arrow" size={15} /></button></div>

          <section className="workspace-grid">
            <div className="request-card panel-card"><div className="card-topline"><div className="card-title"><span className="title-icon"><Icon name="inbox" size={18} /></span><div><h3>Client request</h3><p>Paste the original message to get started</p></div></div><span className="draft-tag"><i /> DRAFT</span></div><textarea id="request-input" className="request-textarea" value={request} onChange={(event) => { setRequest(event.target.value); setAnalyzed(false) }} placeholder="Paste the client’s email, message, or project notes here…" aria-label="Paste client request" /><div className="request-footer"><span>{wordCount} words <span className="footer-sep">·</span> Private to this browser</span><button className="analyze-button" onClick={analyze}><Icon name="wand" size={17} /> Analyze request <Icon name="arrow" size={15} /></button></div><div className="privacy-note"><span className="lock-icon">⌑</span> Your request stays in this browser. It isn’t sent to a server.</div></div>

            <div className="activity-card panel-card"><div className="activity-head"><div><span className="section-kicker">REQUEST STATUS</span><h3>Plant-based protein launch</h3></div><button className="more-button" aria-label="More request options" onClick={saveDraft}>···</button></div><div className="status-row"><span className="status-pill"><i /> In progress</span><span className="updated-label">Updated just now</span></div><div className="progress-head"><span>Brief progress</span><strong>{doneCount} of {tasks.length} deliverables</strong></div><div className="progress-track"><i style={{ width: `${Math.max(progress, analyzed ? 25 : 0)}%` }} /></div><div className="activity-divider" /><div className="activity-label">RECENT ACTIVITY</div><div className="timeline"><div className="timeline-row"><span className="timeline-icon purple"><Icon name="inbox" size={15} /></span><div><b>Request received</b><span>Client message added to intake</span></div><time>Today</time></div><div className="timeline-row"><span className="timeline-icon green"><Icon name="sparkle" size={15} /></span><div><b>{analyzed ? 'Brief is ready to review' : 'Waiting for analysis'}</b><span>{analyzed ? 'Details extracted with source quotes' : 'Analyze the request to extract details'}</span></div><time>Now</time></div></div><button className="view-request" onClick={() => document.getElementById('request-input')?.scrollIntoView({ behavior: 'smooth', block: 'center' })}>View request details <Icon name="arrow" size={15} /></button></div>
          </section>

          <div className="section-heading brief-heading"><div><span className="section-kicker">WORKING DOCUMENT</span><h2>Your working brief <span className="editable-label"><Icon name="edit" size={12} /> EDITABLE</span></h2><p>Built from the request. Make it yours.</p></div><div className="brief-actions"><button className="outline-button" onClick={downloadBrief}><Icon name="download" size={16} /> Download</button><button className="primary-button" onClick={copyBrief}><Icon name="copy" size={16} /> Copy brief</button></div></div>

          <section className="details-grid">
            <div className="brief-card panel-card"><div className="brief-title-row"><div><div className="project-label">PROJECT NAME</div><input className="project-title-input" value={brief.project} onChange={(event) => updateBrief('project', event.target.value)} aria-label="Project name" /></div><span className="source-badge"><Icon name="sparkle" size={13} /> AUTO-DRAFTED</span></div><div className="brief-field-grid"><label className="brief-field field-wide"><span>OBJECTIVE</span><textarea value={brief.objective} onChange={(event) => updateBrief('objective', event.target.value)} aria-label="Brief objective" /></label><label className="brief-field"><span>TARGET AUDIENCE</span><textarea value={brief.audience} onChange={(event) => updateBrief('audience', event.target.value)} aria-label="Target audience" /></label><label className="brief-field"><span>TONE & FEEL</span><textarea value={brief.tone} onChange={(event) => updateBrief('tone', event.target.value)} aria-label="Tone and feel" /></label><label className="brief-field"><span>CHANNELS</span><textarea value={brief.channels} onChange={(event) => updateBrief('channels', event.target.value)} aria-label="Channels" /></label><label className="brief-field"><span>TIMING</span><textarea value={brief.timing} onChange={(event) => updateBrief('timing', event.target.value)} aria-label="Timing" /></label></div><div className="quote-section"><div className="quote-heading"><span>CONFIRMED IN THE REQUEST</span><span className="quote-count">{facts.length} details</span></div>{facts.map((fact, index) => <div className="source-quote" key={`${fact.label}-${index}`}><span className="confirmed-mark"><Icon name="check" size={12} /></span><div><b>{fact.label}</b><blockquote>{fact.quote}</blockquote></div><span className="confirmed-status">Confirmed</span></div>)}</div><div className="missing-section"><div className="missing-head"><span className="missing-mark">!</span><b>Still to confirm</b><span>{missing.length} open</span></div><div className="missing-tags">{missing.map((item) => <span key={item}>{item}</span>)}</div></div><div className="card-save-row"><span><i /> Changes are saved when you click Save draft</span><button onClick={saveDraft}>Save draft</button></div></div>

            <div className="right-column">{unclear.length > 0 && <div className="unclear-card panel-card"><div className="small-card-head"><div><span className="section-kicker">INTERPRET WITH CARE</span><h3>Needs clarification</h3></div><span className="unclear-count">{unclear.length}</span></div><p className="card-description">Vague or subjective phrases, with their source quotes.</p>{unclear.map((item, index) => <div className="unclear-item" key={index}><div><b>{item.label}</b><blockquote>{item.quote}</blockquote><p>{item.note}</p></div></div>)}</div>}<div className="deliverables-card panel-card"><div className="small-card-head"><div><span className="section-kicker">THE SCOPE</span><h3>Deliverables</h3></div><span className="task-count">{doneCount}/{tasks.length}</span></div><p className="card-description">A working checklist from the request.</p><div className="task-list">{tasks.map((task) => <button key={task.id} className={`task-row ${task.checked ? 'task-done' : ''}`} onClick={() => updateTask(task.id)}><span className="task-checkbox">{task.checked && <Icon name="check" size={13} />}</span><span className="task-copy"><b>{task.label}</b><small>{task.detail}</small></span><Icon name="chevron" size={15} /></button>)}</div><button className="add-task" onClick={() => setTasks((current) => [...current, { id: `extra-${Date.now()}`, label: 'New deliverable', detail: 'Click to update in brief', checked: false }])}><Icon name="plus" size={15} /> Add deliverable</button></div>

              <div className="questions-card panel-card"><div className="small-card-head"><div><span className="section-kicker">GET ALIGNED</span><h3>Ask the client</h3></div><span className="question-count">{questions.length}</span></div><p className="card-description">The most useful questions, in order.</p><div className="question-list">{questions.slice(0, 5).map((question, index) => <div className="question-row" key={`${question.text}-${index}`}><span className={`priority-dot priority-${question.priority.toLowerCase()}`} /><div><div className="question-top"><span className={`priority-label priority-text-${question.priority.toLowerCase()}`}>{question.priority} priority</span><button className="copy-question" aria-label={`Copy question ${index + 1}`} onClick={async () => { try { await navigator.clipboard.writeText(question.text); setNotice('Question copied.') } catch { setNotice('Clipboard access was blocked by the browser.') } window.setTimeout(() => setNotice(''), 3000) }}><Icon name="copy" size={13} /></button></div><b>{question.text}</b><p>{question.reason}</p></div></div>)}</div><button className="copy-questions" onClick={async () => { try { await navigator.clipboard.writeText(questions.map((question, index) => `${index + 1}. [${question.priority}] ${question.text}`).join('\n')); setNotice('All client questions copied.') } catch { setNotice('Clipboard access was blocked by the browser.') } window.setTimeout(() => setNotice(''), 3000) }}><Icon name="copy" size={15} /> Copy all questions</button></div>
            </div>
          </section>
          <footer className="page-footer"><span>BRIEFREADY <b>·</b> MAKE SPACE FOR THE GOOD WORK</span><span>Round 2 · Local prototype</span></footer>
        </div>}

        {visiblePanel === 'requests' && <div className="page-content secondary-page"><span className="section-kicker">WORKSPACE INBOX</span><h1>Your requests.</h1><p className="welcome-sub">Every clear brief starts with a good intake.</p><div className="single-request panel-card"><div className="single-request-icon"><Icon name="inbox" size={20} /></div><div className="single-request-info"><span className="status-pill"><i /> In progress</span><h2>Plant-based protein launch</h2><p>Last updated just now · {wordCount} words in original request</p></div><button className="primary-button" onClick={() => { setActiveNav('Overview'); window.scrollTo({ top: 0, behavior: 'smooth' }) }}>Open brief <Icon name="arrow" size={15} /></button></div><button className="new-request-large" onClick={() => { setActiveNav('Overview'); setRequest(''); setAnalyzed(false); window.scrollTo({ top: 0, behavior: 'smooth' }) }}><span><Icon name="plus" size={18} /></span><b>Start a new request</b><small>Paste a client message and create a clear brief</small></button></div>}

        {visiblePanel === 'briefs' && <div className="page-content secondary-page"><span className="section-kicker">YOUR WORKING DOCUMENTS</span><h1>Briefs that move work forward.</h1><p className="welcome-sub">Edit, clarify, and share a brief with your team.</p><div className="single-request panel-card"><div className="single-request-icon brief-doc-icon"><Icon name="file" size={20} /></div><div className="single-request-info"><span className="saved-label"><i /> SAVED LOCALLY</span><h2>{brief.project}</h2><p>{tasks.length} deliverables · {questions.length} client questions · Draft in this browser</p></div><button className="primary-button" onClick={() => { setActiveNav('Overview'); window.scrollTo({ top: 0, behavior: 'smooth' }) }}>Open brief <Icon name="arrow" size={15} /></button></div><div className="briefs-tip"><Icon name="sparkle" size={17} /><span>Tip: use <b>Copy brief</b> to share a clean, text version with your client or team.</span></div></div>}
      </main>
      {notice && <div className="toast" role="status"><span><Icon name="check" size={15} /></span>{notice}<button aria-label="Dismiss notification" onClick={() => setNotice('')}>×</button></div>}
    </div>
  )
}

export default App
