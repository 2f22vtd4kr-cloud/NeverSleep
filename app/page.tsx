"use client";

import { useMemo, useState } from "react";
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  Bell,
  ChevronDown,
  ChevronRight,
  CircleDollarSign,
  Compass,
  ExternalLink,
  Filter,
  Globe2,
  Layers3,
  Maximize2,
  Menu,
  Radio,
  Search,
  Settings2,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
  X,
  Zap,
} from "lucide-react";
import { DEMO_EVENTS, type ActivityEvent, type EventCategory } from "@/lib/demo-data";

const FILTERS: { label: string; value: EventCategory | "all" }[] = [
  { label: "All activity", value: "all" },
  { label: "Funding", value: "funding" },
  { label: "Acquisitions", value: "acquisition" },
  { label: "Deals", value: "deal" },
  { label: "Launches", value: "launch" },
];

const CATEGORY_LABEL: Record<EventCategory, string> = {
  funding: "FUNDING",
  acquisition: "M&A",
  deal: "DEAL",
  launch: "LAUNCH",
};

const money = (value: string) => value;

function GlobeVisual({ events, selectedId, onSelect }: {
  events: ActivityEvent[];
  selectedId: string;
  onSelect: (event: ActivityEvent) => void;
}) {
  const markers = [
    { x: 24, y: 34 }, { x: 29, y: 49 }, { x: 35, y: 29 }, { x: 44, y: 39 },
    { x: 52, y: 31 }, { x: 59, y: 47 }, { x: 67, y: 34 }, { x: 73, y: 52 },
    { x: 81, y: 39 }, { x: 39, y: 62 }, { x: 57, y: 64 }, { x: 17, y: 54 },
  ];
  const paths = [
    "M 24 34 Q 43 2 67 34",
    "M 29 49 Q 48 74 73 52",
    "M 44 39 Q 58 12 81 39",
    "M 35 29 Q 46 52 59 47",
    "M 17 54 Q 36 17 52 31",
  ];

  return (
    <div className="globe-stage" aria-label="Illustrative globe showing global business activity">
      <div className="globe-orbit orbit-one" />
      <div className="globe-orbit orbit-two" />
      <div className="globe-halo" />
      <svg className="globe-svg" viewBox="0 0 100 100" role="img" aria-label="Stylized globe with global activity routes">
        <defs>
          <radialGradient id="planetFill" cx="35%" cy="28%" r="72%">
            <stop offset="0%" stopColor="#203a4b" />
            <stop offset="55%" stopColor="#122532" />
            <stop offset="100%" stopColor="#09131c" />
          </radialGradient>
          <clipPath id="planetClip"><circle cx="50" cy="50" r="43" /></clipPath>
          <filter id="routeGlow"><feGaussianBlur stdDeviation="0.7" result="blur" /><feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
        </defs>
        <circle cx="50" cy="50" r="43" fill="url(#planetFill)" stroke="#315265" strokeWidth=".35" />
        <g clipPath="url(#planetClip)" opacity=".38" fill="none" stroke="#4d7584" strokeWidth=".22">
          <ellipse cx="50" cy="50" rx="19" ry="43" />
          <ellipse cx="50" cy="50" rx="34" ry="43" />
          <ellipse cx="50" cy="50" rx="43" ry="17" />
          <ellipse cx="50" cy="50" rx="43" ry="31" />
          <path d="M7 50H93M50 7V93" />
        </g>
        <g clipPath="url(#planetClip)" fill="#294b58" opacity=".8">
          <path d="M13 28l5-7 9-3 6 4 8-1 3 6-5 4-1 7-7 3-4 8-6-2-2-9-7-4z" />
          <path d="M34 48l8 2 5 8-3 10-5 13-6-5-2-11-5-8z" />
          <path d="M48 22l8-5 11 2 5 6 11 2 5 9-5 5-9-2-6 6-8-2-5-8-8-3z" />
          <path d="M59 48l8-4 10 4 7 11-5 12-9 7-7-6-3-12-5-5z" />
          <path d="M79 72l7-2 5 5-4 5-8-1z" />
        </g>
        <g clipPath="url(#planetClip)" fill="none" stroke="#48d7b0" strokeWidth=".45" opacity=".72" filter="url(#routeGlow)">
          {paths.map((path) => <path key={path} d={path} strokeDasharray="1.5 1.4" />)}
        </g>
        <g clipPath="url(#planetClip)">
          {markers.map((point, index) => (
            <g key={index}>
              <circle cx={point.x} cy={point.y} r={index % 3 === 0 ? 1.15 : .7} fill={index % 3 === 0 ? "#55e5c1" : "#8ac8d0"} opacity=".9" />
              {index % 3 === 0 && <circle cx={point.x} cy={point.y} r="2.4" fill="none" stroke="#55e5c1" strokeWidth=".25" opacity=".5" />}
            </g>
          ))}
        </g>
      </svg>
      {events.slice(0, 7).map((event, index) => {
        const positions = [
          { left: "27%", top: "34%" }, { left: "62%", top: "29%" }, { left: "73%", top: "53%" },
          { left: "42%", top: "61%" }, { left: "19%", top: "52%" }, { left: "55%", top: "43%" },
          { left: "80%", top: "39%" },
        ];
        const position = positions[index];
        return (
          <button
            key={event.id}
            className={`map-ping ${selectedId === event.id ? "map-ping-selected" : ""}`}
            style={{ left: position.left, top: position.top }}
            onClick={() => onSelect(event)}
            aria-label={`Select ${event.company} event`}
            title={event.company}
          >
            <span />
          </button>
        );
      })}
      <div className="globe-caption"><span className="caption-dot" /> GLOBAL ACTIVITY FIELD <span className="caption-divider">/</span> LIVE VIEW</div>
    </div>
  );
}

function EventRow({ event, selected, onClick }: {
  event: ActivityEvent;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button className={`event-row ${selected ? "event-row-selected" : ""}`} onClick={onClick}>
      <span className={`event-icon event-icon-${event.category}`}>
        {event.category === "funding" ? <TrendingUp size={16} /> :
          event.category === "acquisition" ? <Layers3 size={16} /> :
          event.category === "launch" ? <Zap size={16} /> : <CircleDollarSign size={16} />}
      </span>
      <span className="event-copy">
        <span className="event-topline"><span className="event-company">{event.company}</span><span className="event-time">{event.timeAgo}</span></span>
        <span className="event-title">{event.title}</span>
        <span className="event-meta">{event.location} <span>·</span> {CATEGORY_LABEL[event.category]}</span>
      </span>
      <span className="event-value">{event.value}</span>
      <ChevronRight className="event-chevron" size={15} />
    </button>
  );
}

export default function Home() {
  const [filter, setFilter] = useState<EventCategory | "all">("all");
  const [selected, setSelected] = useState<ActivityEvent>(DEMO_EVENTS[0]);
  const [query, setQuery] = useState("");
  const [detailOpen, setDetailOpen] = useState(false);
  const [mobileFeedOpen, setMobileFeedOpen] = useState(false);

  const filteredEvents = useMemo(() => DEMO_EVENTS.filter((event) => {
    const matchesFilter = filter === "all" || event.category === filter;
    const search = query.toLowerCase();
    const matchesSearch = !search || [event.company, event.title, event.location].some((part) => part.toLowerCase().includes(search));
    return matchesFilter && matchesSearch;
  }), [filter, query]);

  const selectEvent = (event: ActivityEvent) => {
    setSelected(event);
    setDetailOpen(true);
  };

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="#" aria-label="Never Sleep home">
          <span className="brand-mark"><Activity size={19} strokeWidth={2.2} /></span>
          <span className="brand-name">never<span>sleep</span></span>
        </a>
        <div className="topbar-center"><span className="live-indicator"><i /> SYSTEM ONLINE</span><span className="topbar-divider" /> <span className="topbar-tagline">THE WORLD OF MONEY, LIVE</span></div>
        <div className="topbar-actions">
          <span className="demo-pill">DEMO ENVIRONMENT</span>
          <button className="icon-button" aria-label="Notifications"><Bell size={17} /></button>
          <button className="avatar-button" aria-label="Open profile">A</button>
          <button className="mobile-menu icon-button" aria-label="Toggle activity feed" onClick={() => setMobileFeedOpen(!mobileFeedOpen)}><Menu size={18} /></button>
        </div>
      </header>

      <section className="dashboard">
        <aside className={`left-panel ${mobileFeedOpen ? "left-panel-open" : ""}`}>
          <div className="panel-heading">
            <div><div className="eyebrow">THE PULSE</div><h1>World activity</h1></div>
            <span className="feed-count"><i /> {filteredEvents.length} EVENTS</span>
          </div>
          <div className="search-box"><Search size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search companies, deals..." aria-label="Search events" /><kbd>⌘ K</kbd></div>
          <div className="filter-strip" role="group" aria-label="Filter events">
            {FILTERS.map((item) => <button key={item.value} className={filter === item.value ? "filter-active" : ""} onClick={() => setFilter(item.value)}>{item.label}</button>)}
          </div>
          <div className="feed-subhead"><span>HAPPENING NOW</span><span className="sort-label"><Radio size={12} /> LATEST FIRST</span></div>
          <div className="event-list">
            {filteredEvents.map((event) => <EventRow key={event.id} event={event} selected={selected.id === event.id} onClick={() => selectEvent(event)} />)}
            {filteredEvents.length === 0 && <div className="empty-state">No activity matches that search.</div>}
          </div>
          <button className="feed-footer" onClick={() => { setFilter("all"); setQuery(""); }}><Filter size={14} /> RESET FILTERS <ArrowUpRight size={13} /></button>
        </aside>

        <section className="main-stage">
          <div className="stage-heading">
            <div><div className="eyebrow">PLANET EARTH <span className="muted-slash">/</span> ECONOMIC ACTIVITY</div><h2>Money never <em>sleeps.</em></h2><p>Every second, somewhere in the world, something moves.</p></div>
            <div className="stage-controls"><button className="subtle-button"><Globe2 size={14} /> GLOBAL <ChevronDown size={13} /></button><button className="square-button" aria-label="Map settings"><Settings2 size={16} /></button><button className="square-button" aria-label="Expand globe"><Maximize2 size={16} /></button></div>
          </div>
          <div className="globe-container">
            <GlobeVisual events={filteredEvents} selectedId={selected.id} onSelect={selectEvent} />
            <div className="map-legend"><span><i className="legend-funding" /> FUNDING</span><span><i className="legend-deal" /> DEALS</span><span><i className="legend-launch" /> LAUNCHES</span></div>
            <div className="map-scale"><span>LAT 40.7° N</span><span>LON 74.0° W</span><span>ALT 1.0×</span></div>
          </div>
          <div className="stats-row">
            <div className="stat-card"><div className="stat-label">CAPITAL IN MOTION <ArrowUpRight size={13} /></div><div className="stat-value">$2.84<span>B</span></div><div className="stat-foot"><span className="positive"><ArrowUpRight size={12} /> 12.8%</span> <span>vs. previous hour</span></div></div>
            <div className="stat-card"><div className="stat-label">DEALS DETECTED <Activity size={13} /></div><div className="stat-value">1,284</div><div className="stat-foot"><span className="positive"><ArrowUpRight size={12} /> 8.2%</span> <span>activity index</span></div></div>
            <div className="stat-card"><div className="stat-label">ACTIVE REGIONS <Compass size={13} /></div><div className="stat-value">42<span>/ 50</span></div><div className="stat-foot"><span className="neutral">84% coverage</span> <span>tracked markets</span></div></div>
            <div className="stat-card"><div className="stat-label">SIGNAL VELOCITY <Zap size={13} /></div><div className="stat-value">86<span className="unit">/min</span></div><div className="stat-foot"><span className="positive"><ArrowUpRight size={12} /> 4.6%</span> <span>incoming signals</span></div></div>
          </div>
          <div className="bottom-strip"><div className="bottom-strip-label"><span className="pulse-ring" /> LIVE SIGNALS</div><div className="ticker-track">{DEMO_EVENTS.slice(0, 5).map((event) => <span key={event.id}><b>{event.company}</b> {event.title} <i>·</i></span>)}</div><button onClick={() => setMobileFeedOpen(true)}>VIEW FEED <ArrowUpRight size={12} /></button></div>
        </section>

        <aside className={`right-panel ${detailOpen ? "right-panel-open" : ""}`}>
          <div className="right-panel-header"><div><div className="eyebrow">INTELLIGENCE BRIEF</div><h2>Signal details</h2></div><button className="icon-button close-detail" onClick={() => setDetailOpen(false)} aria-label="Close details"><X size={17} /></button></div>
          <div className="selected-event">
            <div className="selected-topline"><span className={`category-tag tag-${selected.category}`}>{CATEGORY_LABEL[selected.category]}</span><span className="selected-time"><span className="live-dot" /> {selected.timeAgo}</span></div>
            <h3>{selected.title}</h3>
            <p>{selected.summary}</p>
            <div className="company-line"><div className="company-monogram">{selected.company.slice(0, 1)}</div><div><strong>{selected.company}</strong><span>{selected.location}</span></div><button className="icon-button" aria-label="Open company link"><ExternalLink size={15} /></button></div>
          </div>
          <div className="detail-divider" />
          <div className="detail-section"><div className="detail-label">DEAL SNAPSHOT</div><div className="deal-amount">{money(selected.value)}</div><div className="detail-grid"><div><span>EVENT TYPE</span><strong>{CATEGORY_LABEL[selected.category]}</strong></div><div><span>MARKET</span><strong>{selected.market}</strong></div><div><span>DETECTED</span><strong>{selected.timeAgo}</strong></div><div><span>CONFIDENCE</span><strong className="confidence">{selected.confidence}%</strong></div></div></div>
          <div className="detail-divider" />
          <div className="detail-section"><div className="detail-label">AI INTELLIGENCE <Sparkles size={13} /></div><div className="ai-note"><span className="ai-note-icon"><ShieldCheck size={15} /></span><p>{selected.insight}</p></div><div className="source-line"><span className="source-indicator" /> SOURCE STATUS <strong>DEMO PLACEHOLDER</strong></div></div>
          <div className="detail-divider" />
          <div className="detail-section"><div className="detail-label">FOLLOW THE MONEY</div><div className="money-flow"><div className="flow-node"><span className="flow-node-icon"><CircleDollarSign size={15} /></span><div><strong>{selected.investor}</strong><span>Capital source</span></div></div><div className="flow-connector"><i /></div><div className="flow-node"><span className="flow-node-icon flow-target"><Target size={15} /></span><div><strong>{selected.company}</strong><span>Recipient / counterparty</span></div></div></div></div>
          <button className="detail-action" onClick={() => setDetailOpen(false)}>EXPLORE MORE SIGNALS <ArrowUpRight size={14} /></button>
          <div className="detail-disclaimer">Illustrative demo content. Not verified live deal data or investment advice.</div>
        </aside>
      </section>

      <footer className="app-footer"><span>NEVER SLEEP <span className="footer-muted">© 2026</span></span><span className="footer-center"><span className="footer-status" /> ALL SYSTEMS NOMINAL <span className="footer-muted">·</span> DEMO DATA</span><span>BUILT FOR THE CURIOUS <span className="footer-muted">✳</span></span></footer>
    </main>
  );
}
