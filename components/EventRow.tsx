"use client";

import type { CSSProperties } from "react";
import type { ActivityEvent } from "@/lib/demo-data";
import { formatCategory } from "@/lib/event-format";
import { eventSector, isEmeraldEvent, isAiProductLaunch } from "@/lib/event-signals";

interface EventRowProps {
  event: ActivityEvent;
  selected: boolean;
  onSelect: (event: ActivityEvent) => void;
  freshRank?: number;
}

/** A one-shot, CSS-only arrival response. No live backdrop capture or WebGL lens is mounted. */
export function EventRow({ event, selected, onSelect, freshRank }: EventRowProps) {
  const emerald = isEmeraldEvent(event);
  const aiProduct = isAiProductLaunch(event);
  const ticker = `${eventSector(event)} · ${event.title} · ${event.summary}`;
  const fresh = freshRank !== undefined && freshRank <= 5;
  const style = fresh ? ({ "--fresh-rank": freshRank } as CSSProperties) : undefined;
  return <button
    className={`event-row ${selected ? "selected" : ""} ${emerald ? "is-emerald" : ""} ${aiProduct ? "is-ai-product" : ""} ${fresh ? "is-new" : ""}`}
    style={style}
    data-fresh-rank={freshRank}
    onClick={() => onSelect(event)}
    aria-pressed={selected}
    data-event-id={event.id}
  >
    {fresh && <>
      <span className="event-arrival-bloom" aria-hidden="true" />
      <span className="event-arrival-rim" aria-hidden="true" />
    </>}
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
