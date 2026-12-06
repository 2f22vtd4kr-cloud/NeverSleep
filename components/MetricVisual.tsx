import type { CSSProperties } from "react";

type MetricVisualProps = { kind: "theme" | "deal" | "unusual" | "founder"; share?: number; hasDeal: boolean; hasOutlier: boolean };

/** Small, data-aware visual instrument for each Observatory metric; never fabricates a value. */
export function MetricVisual({ kind, share = 0, hasDeal, hasOutlier }: MetricVisualProps) {
  if (kind === "theme") {
    return <div className="metric-visual metric-visual-ring" aria-hidden="true">
      <svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="17" className="metric-track"/><circle cx="22" cy="22" r="17" pathLength="100" className="metric-progress" style={{ strokeDasharray: `${Math.max(0, Math.min(100, share))} 100` } as CSSProperties}/><text x="22" y="25" textAnchor="middle">{Math.round(share)}%</text></svg>
      <span>share of accepted events</span>
    </div>;
  }
  if (kind === "deal") {
    return <div className={`metric-visual metric-visual-trace ${hasDeal ? "has-signal" : "is-empty"}`} aria-hidden="true">
      <svg viewBox="0 0 180 42" preserveAspectRatio="none"><path d="M2 31 C18 31 18 12 34 20 S54 34 70 19 S93 8 108 20 S129 35 145 16 S164 20 178 8"/><path d="M2 36 H178" className="trace-base"/><circle cx="178" cy="8" r="3" /></svg>
      <span>{hasDeal ? "Reported transaction signal" : "Awaiting comparable deal value"}</span>
    </div>;
  }
  if (kind === "unusual") {
    return <div className={`metric-visual metric-visual-radar ${hasOutlier ? "has-signal" : "is-empty"}`} aria-hidden="true">
      <span className="radar-sweep"/><i/><b/>
      <span>{hasOutlier ? "Rarity signal detected" : "Awaiting enough events to compare"}</span>
    </div>;
  }
  return <div className="metric-visual metric-visual-gap" aria-hidden="true"><span/><span/><span/><small>AGE DATA NOT COLLECTED</small></div>;
}
