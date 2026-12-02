"use client";

import { useMemo, useRef, useState } from "react";
import { ArrowDown, ChevronDown, ChevronRight, Compass, Filter, Menu, RotateCcw, Search, X } from "lucide-react";
import { DEMO_EVENTS, type ActivityEvent, type EventCategory } from "@/lib/demo-data";

const categories: { label: string; value: EventCategory | "all" }[] = [
  { label: "All activity", value: "all" }, { label: "Funding", value: "funding" },
  { label: "Acquisitions", value: "acquisition" }, { label: "Commercial deals", value: "deal" },
  { label: "Launches", value: "launch" },
];
const categoryLabel: Record<EventCategory, string> = { funding: "Funding", acquisition: "Acquisition", deal: "Commercial deal", launch: "Launch" };
const land = [
  [[-167,65],[-145,70],[-125,55],[-123,42],[-111,30],[-98,18],[-83,25],[-78,8],[-96,12],[-108,24],[-119,33],[-130,48],[-150,58]],
  [[-81,12],[-69,8],[-52,-2],[-43,-20],[-51,-42],[-65,-55],[-73,-35],[-78,-10]],
  [[-11,72],[10,70],[31,60],[42,48],[29,36],[12,36],[-5,44],[-17,57]],
  [[-17,35],[5,37],[31,30],[42,10],[34,-15],[18,-35],[3,-34],[-10,-5],[-17,18]],
  [[35,60],[58,68],[90,62],[120,54],[145,48],[160,60],[145,38],[125,24],[112,5],[95,8],[77,8],[62,25],[45,38]],
  [[112,-11],[132,-10],[153,-25],[145,-40],[122,-35]],
  [[-52,82],[-25,78],[-35,60],[-48,58],[-60,70]],
];
function project(latitude: number, longitude: number, rotation: number) {
  const lat = latitude * Math.PI / 180;
  const delta = (longitude - rotation) * Math.PI / 180;
  return { x: 50 + 43 * Math.cos(lat) * Math.sin(delta), y: 50 - 43 * Math.sin(lat), visible: Math.cos(lat) * Math.cos(delta) > -0.015 };
}
function polygonPath(points: number[][], rotation: number) {
  const visible = points.map(([lon, lat]) => project(lat, lon, rotation)).filter((point) => point.visible);
  if (visible.length < 3) return "";
  return visible.map((point, index) => `${index ? "L" : "M"} ${point.x.toFixed(2)} ${point.y.toFixed(2)}`).join(" ") + " Z";
}
function Marker({ category, x, y, selected }: { category: EventCategory; x: number; y: number; selected: boolean }) {
  const common = { fill: selected ? "#315f50" : "#477765", stroke: "#fffdf8", strokeWidth: selected ? 1.1 : 0.7 };
  return <g transform={`translate(${x} ${y})`}>
    {selected && <circle r="3.9" fill="none" stroke="#477765" strokeWidth=".65" />}
    {category === "funding" && <circle r={selected ? 2.2 : 1.65} {...common} />}
    {category === "acquisition" && <rect x="-1.8" y="-1.8" width="3.6" height="3.6" {...common} />}
    {category === "deal" && <path d="M0 -2.3 2.2 0 0 2.3 -2.2 0Z" {...common} />}
    {category === "launch" && <path d="M0 -2.3 2.1 1.7 -2.1 1.7Z" {...common} />}
  </g>;
}
function Globe({ events, selectedId, onSelect }: { events: ActivityEvent[]; selectedId: string | null; onSelect: (event: ActivityEvent) => void }) {
  const [rotation, setRotation] = useState(-15);
  const [showKey, setShowKey] = useState(false);
  const dragX = useRef<number | null>(null);
  const graticule = Array.from({ length: 7 }, (_, index) => 50 + (index - 3) * 12);
  const markers = events.map((event) => ({ event, point: project(event.latitude, event.longitude, rotation) })).filter(({ point }) => point.visible);
  return <section className="globe-panel" aria-label="Global activity map">
    <div className="globe-toolbar">
      <div className="globe-toolbar-label"><Compass size={14} /><span>Global view</span><span className="toolbar-separator">/</span><span className="muted">Orthographic projection</span></div>
      <div className="globe-actions">
        <button className="text-control" onClick={() => setRotation((value) => value - 22)} aria-label="Rotate globe west">← <span>West</span></button>
        <button className="text-control" onClick={() => setRotation((value) => value + 22)} aria-label="Rotate globe east"><span>East</span> →</button>
        <button className="icon-control" onClick={() => setRotation(-15)} aria-label="Reset globe rotation"><RotateCcw size={14} /></button>
        <button className={`key-control ${showKey ? "is-active" : ""}`} onClick={() => setShowKey((value) => !value)} aria-expanded={showKey}>Key <ChevronDown size={13} /></button>
      </div>
    </div>
    <div className="globe-canvas">
      <svg viewBox="0 0 100 100" role="img" aria-label="Rotatable globe with demo business activity markers"
        onPointerDown={(event) => { dragX.current = event.clientX; event.currentTarget.setPointerCapture(event.pointerId); }}
        onPointerMove={(event) => { if (dragX.current !== null) { const delta = event.clientX - dragX.current; if (Math.abs(delta) > 0) setRotation((value) => value - delta * 0.55); dragX.current = event.clientX; } }}
        onPointerUp={() => { dragX.current = null; }} onPointerCancel={() => { dragX.current = null; }} className="globe-svg">
        <defs><clipPath id="earth-clip"><circle cx="50" cy="50" r="43" /></clipPath></defs>
        <circle cx="50" cy="50" r="43" className="earth-disc" />
        <g clipPath="url(#earth-clip)">
          {graticule.map((y) => <ellipse key={`lat-${y}`} cx="50" cy="50" rx="43" ry={Math.sqrt(Math.max(0, 43 * 43 - (y - 50) * (y - 50)))} className="graticule" />)}
          {[12,25,37].map((rx) => <ellipse key={rx} cx="50" cy="50" rx={rx} ry="43" className="graticule" />)}
          <path d="M7 50H93M50 7V93" className="equator" />
          {land.map((points, index) => <path key={index} d={polygonPath(points, rotation)} className="land-shape" />)}
          {markers.map(({ event, point }) => <g key={event.id} onClick={() => onSelect(event)} className="map-marker" role="button" aria-label={`Select ${event.company}`} tabIndex={0}
            onKeyDown={(keyEvent) => { if (keyEvent.key === "Enter" || keyEvent.key === " ") onSelect(event); }}>
            <circle cx={point.x} cy={point.y} r="4.1" fill="transparent" /><Marker category={event.category} x={point.x} y={point.y} selected={selectedId === event.id} />
          </g>)}
        </g>
        <circle cx="50" cy="50" r="43" className="earth-outline" />
      </svg>
      <div className="globe-instruction">DRAG TO ROTATE</div>
      {showKey && <div className="map-key" role="region" aria-label="Map marker key">
        <div><i className="key-dot funding" /> Funding</div><div><i className="key-dot acquisition" /> Acquisition</div>
        <div><i className="key-dot deal" /> Commercial deal</div><div><i className="key-dot launch" /> Launch</div>
        <p>Markers show approximate locations of illustrative demo events.</p>
      </div>}
    </div>
    <div className="globe-footer"><span>{markers.length} visible demo events</span><span>Marker positions use fixture coordinates</span></div>
  </section>;
}
function EventRow({ event, selected, onClick }: { event: ActivityEvent; selected: boolean; onClick: () => void }) {
  return <button className={`event-row ${selected ? "selected" : ""}`} onClick={onClick}>
    <span className={`event-symbol symbol-${event.category}`} aria-hidden="true" />
    <span className="event-main"><span className="event-heading"><strong>{event.company}</strong><time>{event.timeAgo}</time></span>
      <span className="event-description">{event.title}</span><span className="event-location">{event.location}<span>·</span>{categoryLabel[event.category]}</span></span>
    <span className="event-amount">{event.value}</span><ChevronRight size={15} className="row-chevron" />
  </button>;
}
function EventDetails({ event, onClose }: { event: ActivityEvent; onClose: () => void }) {
  return <aside className="detail-panel" aria-label="Selected event details">
    <div className="detail-heading"><div><div className="section-kicker">EVENT RECORD <span>·</span> DEMO</div><h2>Details</h2></div>
      <button className="icon-control close-detail" onClick={onClose} aria-label="Close event details"><X size={16} /></button></div>
    <div className="detail-content">
      <div className="detail-type">{categoryLabel[event.category]} <span>Illustrative fixture</span></div>
      <h3>{event.title}</h3><p className="detail-summary">{event.summary}</p>
      <div className="entity-line"><span className="entity-monogram">{event.company.slice(0, 1)}</span><span><strong>{event.company}</strong><small>{event.location}</small></span></div>
      <div className="amount-block"><span>Reported value</span><strong>{event.value}</strong></div>
      <div className="detail-facts">
        <div><span>Market</span><strong>{event.market}</strong></div><div><span>Evidence status</span><strong>{event.evidenceStatus}</strong></div>
        <div><span>Confidence (demo)</span><strong>{event.confidence}%</strong></div>
        <div><span>First seen (fixture)</span><strong>{new Date(event.firstSeenAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</strong></div>
      </div>
      <details className="disclosure" open><summary>Evidence and sources <ChevronDown size={14} /></summary>
        <div className="disclosure-body"><p>This is static sample content. No external source was queried or verified for this event.</p><ul>{event.sourceNames.map((source) => <li key={source}>{source}</li>)}</ul></div></details>
      <details className="disclosure"><summary>Capital path <ChevronDown size={14} /></summary>
        <div className="disclosure-body capital-path"><span>{event.investor}<small>Illustrative capital source</small></span><ArrowDown size={14} /><span>{event.company}<small>Illustrative recipient / counterparty</small></span></div></details>
      <details className="disclosure"><summary>Analysis note <ChevronDown size={14} /></summary>
        <div className="disclosure-body"><p>{event.insight}</p><small>Illustrative analysis, not a verified conclusion.</small></div></details>
    </div>
    <div className="detail-footnote">Demo fixtures only. Not live deal data or investment advice.</div>
  </aside>;
}
export default function Home() {
  const [filter, setFilter] = useState<EventCategory | "all">("all");
  const [query, setQuery] = useState("");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [selected, setSelected] = useState<ActivityEvent | null>(null);
  const [feedOpen, setFeedOpen] = useState(false);
  const filteredEvents = useMemo(() => DEMO_EVENTS.filter((event) => {
    const matchesCategory = filter === "all" || event.category === filter;
    const normalized = query.trim().toLowerCase();
    const matchesQuery = !normalized || [event.company, event.title, event.location, event.market].some((value) => value.toLowerCase().includes(normalized));
    return matchesCategory && matchesQuery;
  }), [filter, query]);
  const chooseEvent = (event: ActivityEvent) => { setSelected(event); setFeedOpen(false); };
  return <main className={`app-shell ${selected ? "has-detail" : ""}`}>
    <header className="topbar">
      <a className="wordmark" href="/" aria-label="Never Sleep home"><span className="wordmark-symbol">N</span><span>never sleep</span></a>
      <div className="topbar-context"><span className="demo-indicator" />STATIC DEMO <span className="topbar-divider">/</span> GLOBAL ECONOMIC ACTIVITY</div>
      <button className="mobile-feed-toggle" onClick={() => setFeedOpen(true)} aria-label="Open activity feed"><Menu size={17} /><span>Activity</span></button>
      <div className="topbar-date">PROTOTYPE <span>·</span> 01</div>
    </header>
    <div className="workspace">
      <aside className={`feed-panel ${feedOpen ? "feed-open" : ""}`} aria-label="Activity feed">
        <div className="feed-heading"><div><div className="section-kicker">THE LIVE WINDOW <span>·</span> DEMO</div><h1>Activity</h1></div>
          <div className="feed-count">{filteredEvents.length.toString().padStart(2, "0")} <span>EVENTS</span></div>
          <button className="icon-control feed-close" onClick={() => setFeedOpen(false)} aria-label="Close activity feed"><X size={16} /></button></div>
        <div className="feed-tools">
          <label className="search-field"><Search size={15} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search activity" aria-label="Search activity" />
            {query && <button onClick={() => setQuery("")} aria-label="Clear search"><X size={13} /></button>}</label>
          <button className={`filter-toggle ${filtersOpen ? "active" : ""}`} onClick={() => setFiltersOpen((value) => !value)} aria-expanded={filtersOpen}><Filter size={14} /> Filter <ChevronDown size={13} /></button>
        </div>
        {filtersOpen && <div className="filter-options" role="group" aria-label="Filter by event type">{categories.map((item) =>
          <button key={item.value} className={filter === item.value ? "active" : ""} onClick={() => setFilter(item.value)}>{item.label}</button>)}</div>}
        <div className="feed-subheading"><span>RECENT ACTIVITY</span><span>STATIC FIXTURES</span></div>
        <div className="event-list">{filteredEvents.map((event) => <EventRow key={event.id} event={event} selected={selected?.id === event.id} onClick={() => chooseEvent(event)} />)}
          {filteredEvents.length === 0 && <div className="empty-state">No demo events match this search.</div>}</div>
        <div className="feed-bottom"><span>Showing {filteredEvents.length} of {DEMO_EVENTS.length} sample events</span><button onClick={() => { setFilter("all"); setQuery(""); }}>Reset</button></div>
      </aside>
      <section className="main-stage">
        <div className="stage-heading"><div><div className="section-kicker">PLANET EARTH <span>·</span> BUSINESS ACTIVITY</div><h1>Global activity</h1>
          <p>Explore illustrative events by location. Select a marker or feed item for context.</p></div><div className="stage-note">NO LIVE SOURCES CONNECTED</div></div>
        <Globe events={filteredEvents} selectedId={selected?.id ?? null} onSelect={chooseEvent} />
        <div className="stage-footnote"><span>NEVER SLEEP</span><span>Spatial view and feed share the same demo event set.</span></div>
      </section>
      {selected && <EventDetails event={selected} onClose={() => setSelected(null)} />}
    </div>
    {feedOpen && <button className="scrim feed-scrim" onClick={() => setFeedOpen(false)} aria-label="Close activity feed overlay" />}
  </main>;
}
