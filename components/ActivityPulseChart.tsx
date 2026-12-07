"use client";

import { useMemo, useState } from "react";
import type { IntelligenceStats } from "@/lib/intelligence-stats";

const SERIES = [
  ["funding", "Funding", "#4e86b7"],
  ["acquisition", "Acquisitions", "#7c9fb9"],
  ["commercial_deal", "Commercial", "#a5b9c8"],
  ["partnership", "Partnerships", "#6c9b91"],
  ["launch", "Launches", "#b5a0c4"],
  ["public_market", "Markets", "#c6aa83"],
  ["other", "Other", "#9ba3aa"],
] as const;

export function ActivityPulseChart({ stats }: { stats: IntelligenceStats }) {
  const [active, setActive] = useState<number | null>(null);
  const rows = stats.activitySeries ?? [];
  const max = Math.max(1, ...rows.map((row) => row.total));
  const total = rows.reduce((sum, row) => sum + row.total, 0);
  const selected = active === null ? null : rows[active];
  const label = useMemo(() => selected ? new Date(selected.hour).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "Select a column", [selected]);

  return <section className="activity-pulse" aria-label="Hourly accepted event activity">
    <div className="activity-pulse-head">
      <div><span className="activity-pulse-kicker">ACCEPTED PIPELINE · 24 HOURS</span><h3>Event activity</h3><p>{stats.storeStatus === "available" ? `${total} accepted records across the last 24 hours` : "Waiting for verified records from the research store"}</p></div>
      <div className="activity-pulse-total" aria-live="polite"><strong>{stats.storeStatus === "available" ? total.toLocaleString() : "—"}</strong><span>events</span></div>
    </div>
    {stats.storeStatus === "available" && total > 0 ? <>
      <div className="activity-pulse-chart" role="group" aria-label="Hourly stacked columns. Focus or tap a column to inspect its event types.">
        <svg viewBox="0 0 720 170" role="img" aria-label="Stacked hourly event counts by canonical event type">
          <line x1="12" y1="144" x2="708" y2="144" className="pulse-axis" />
          {[0,1,2].map((line) => <line key={line} x1="12" x2="708" y1={144-line*48} y2={144-line*48} className="pulse-gridline" />)}
          {rows.map((row, index) => {
            let y = 144;
            const x = 16 + index * 28.7;
            const height = Math.max(0, row.total / max * 112);
            return <g key={row.hour} className={`pulse-column ${active === index ? "is-active" : ""}`} tabIndex={0} role="button"
              aria-label={`${new Date(row.hour).toLocaleTimeString([], {hour:"2-digit"})}: ${row.total} accepted events`}
              onPointerEnter={() => setActive(index)} onFocus={() => setActive(index)} onClick={() => setActive(index)}
              onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); setActive(index); } }}>
              <rect className="pulse-hit" x={x-5} y="8" width="24" height="140" rx="5" />
              {SERIES.map(([key, name, color]) => {
                const count = row.categories[key] ?? 0;
                if (!count) return null;
                const h = count / max * 112;
                y -= h;
                return <rect key={key} x={x} y={y} width="14" height={Math.max(2,h-1)} rx="3" fill={color} className="pulse-segment" style={{"--bar-delay": `${index*18}ms`} as React.CSSProperties}><title>{name}: {count}</title></rect>;
              })}
              <rect x={x-1} y={144-height} width="16" height={Math.max(1,height)} fill="transparent" />
            </g>;
          })}
        </svg>
      </div>
      <div className="activity-pulse-detail" aria-live="polite">
        <strong>{selected ? label : "24-hour distribution"}</strong>
        {selected ? <span>{selected.total} accepted · {SERIES.filter(([key]) => (selected.categories[key] ?? 0) > 0).map(([key,name]) => `${name} ${selected.categories[key]}`).join(" · ") || "No category detail"}</span> : <span>Move across the columns or focus one to inspect the hour</span>}
      </div>
      <div className="activity-pulse-legend">{SERIES.map(([key,name,color]) => <span key={key}><i style={{background:color}} />{name}</span>)}</div>
    </> : <div className="activity-pulse-empty"><span className="pulse-empty-orbit" /><p>{stats.storeStatus === "available" ? "No accepted events in this 24-hour window" : "Live chart will animate when verified events arrive"}</p></div>}
  </section>;
}
