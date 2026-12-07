"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { GlassLayer } from "@/components/liquid-glass/glass-layer";
import type { ActivityEvent } from "@/lib/demo-data";
import { formatCategory } from "@/lib/event-format";
import { eventSector, isEmeraldEvent, isAiProductLaunch } from "@/lib/event-signals";

interface EventRowProps {
  event: ActivityEvent;
  selected: boolean;
  onSelect: (event: ActivityEvent) => void;
  freshRank?: number;
}

export function EventRow({ event, selected, onSelect, freshRank }: EventRowProps) {
  const emerald = isEmeraldEvent(event);
  const aiProduct = isAiProductLaunch(event);
  const ticker = `${eventSector(event)} · ${event.title} · ${event.summary}`;
  const fresh = freshRank !== undefined && freshRank <= 4;
  const responseVariant = freshRank !== undefined && freshRank <= 2 ? "deep" : "soft";
  const responseRefraction = responseVariant === "deep" ? 1.18 : 0.9;
  const [responseActive, setResponseActive] = useState(false);
  const [pulse, setPulse] = useState(0);
  const wasFresh = useRef(false);
  useEffect(() => {
    const eligible = emerald && fresh;
    if (eligible && !wasFresh.current) {
      setPulse(0);
      setResponseActive(true);
    } else if (!eligible) {
      setResponseActive(false);
      setPulse(0);
    }
    wasFresh.current = eligible;
  }, [emerald, fresh]);
  // Mount the still glass at rest, then change its pulse token on the next render.
  // It answers once for a real arrival without reacting to hover or pointer movement.
  useEffect(() => {
    if (responseActive && pulse === 0) setPulse(1);
  }, [responseActive, pulse]);
  const style = fresh ? ({ "--fresh-rank": freshRank } as CSSProperties) : undefined;
  return <button
    data-glass-host={responseActive ? "" : undefined}
    data-response-pulse={responseActive ? "active" : undefined}
    data-response-variant={responseActive ? responseVariant : undefined}
    className={`event-row ${selected ? "selected" : ""} ${emerald ? "is-emerald" : ""} ${aiProduct ? "is-ai-product" : ""} ${fresh ? "is-new" : ""}`}
    style={style}
    data-fresh-rank={freshRank}
    onClick={() => onSelect(event)}
    aria-pressed={selected}
    data-event-id={event.id}
    onAnimationEnd={(event) => {
      if (event.animationName === "event-glass-wave") setResponseActive(false);
    }}
  >
    {responseActive && <GlassLayer
      material="clear"
      tint={0.16}
      blur={1.2}
      backdrop=".event-list"
      except=".event-row, .event-ticker, .feed-heading"
      swell={false}
      pull={false}
      pulse={pulse}
      pulseHold={responseVariant === "deep" ? 0.24 : 0.18}
      optics={{
        bendMode: "radial",
        refraction: responseRefraction,
        bendDepth: responseVariant === "deep" ? 0.58 : 0.42,
        bendCurve: responseVariant === "deep" ? 10 : 7,
        dispersion: responseVariant === "deep" ? 0.08 : 0.035,
        saturation: 1.2,
        borderColor: "#e5fff1",
        borderAlpha: 0.28,
        light: 0.2,
        dark: { tintColor: "#26364b", tint: 0.2, borderColor: "#dfffee", borderAlpha: 0.24, outlineColor: "#16283b", outlineAlpha: 0.12 },
      }}
    />}
    <span className="event-card-head">
      <span className={`event-symbol symbol-${event.category}`} aria-hidden="true" />
      <strong className="event-company">{event.company}</strong>
      <strong className="event-amount">{event.value}</strong>
    </span>
    <span className="event-card-meta">
      <span>{formatCategory(event.category)}{aiProduct ? " · AI product" : ""}</span>
      <span>{event.location}</span>
    </span>
    <span className="event-ticker" aria-label={ticker}>
      <span className="event-ticker-track"><span>{ticker}</span><span aria-hidden="true">{ticker}</span></span>
    </span>
    <span className="event-card-time">{event.timeAgo}</span>
  </button>;
}
