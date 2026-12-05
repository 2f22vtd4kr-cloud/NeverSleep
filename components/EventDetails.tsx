"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { ArrowDown, ChevronDown, X } from "lucide-react";
import type { ActivityEvent } from "@/lib/demo-data";
import { entityMonogram, formatCategory } from "@/lib/event-format";

interface DetailDisclosureProps {
  title: string;
  defaultOpen?: boolean;
  bodyClassName?: string;
  children: ReactNode;
}

/** Native <details> disclosure for secondary event context. */
function DetailDisclosure({ title, defaultOpen = false, bodyClassName, children }: DetailDisclosureProps) {
  return <details className="disclosure" open={defaultOpen}><summary>{title} <ChevronDown size={16} aria-hidden="true" /></summary>
    <div className={bodyClassName ? `disclosure-body ${bodyClassName}` : "disclosure-body"}>{children}</div></details>;
}

interface EventDetailsProps {
  event: ActivityEvent;
  onClose: () => void;
  /** True on compact layouts, where the panel is a modal bottom sheet: focus moves into it and the page behind is inert. */
  modal?: boolean;
}

/** Selected-event panel: side panel on desktop, bottom sheet on mobile (layout handled in CSS). */
export function EventDetails({ event, onClose, modal = false }: EventDetailsProps) {
  const titleRef = useRef<HTMLHeadingElement>(null);
  // As a modal sheet, move focus to the event title so screen readers start at the new content.
  useEffect(() => { if (modal) titleRef.current?.focus(); }, [modal, event.id]);
  return <aside className="detail-panel" aria-labelledby="event-detail-title"
    {...(modal ? { role: "dialog", "aria-modal": true } : {})}>
    <div className="detail-heading"><div><div className="section-kicker">Event record <span aria-hidden="true">·</span> demo</div><h2>Details</h2></div>
      <button className="icon-control close-detail" onClick={onClose} aria-label="Close event details"><X size={16} aria-hidden="true" /></button></div>
    <div className="detail-content">
      <div className="detail-type">{formatCategory(event.category)} <span>Illustrative fixture</span></div>
      <h3 id="event-detail-title" ref={titleRef} tabIndex={-1}>{event.title}</h3><p className="detail-summary">{event.summary}</p>
      <div className="entity-line"><span className="entity-monogram" aria-hidden="true">{entityMonogram(event.company)}</span><span><strong>{event.company}</strong><small>{event.location}</small></span></div>
      <div className="amount-block"><span>Reported value</span><strong>{event.value}</strong></div>
      <div className="detail-facts">
        <div><span>Market</span><strong>{event.market}</strong></div><div><span>Evidence status</span><strong>{event.evidenceStatus}</strong></div>
        <div><span>Confidence (demo)</span><strong>{event.confidence}%</strong></div>
        <div><span>First seen (fixture)</span><strong>{event.timeAgo}</strong></div>
      </div>
      <DetailDisclosure title="Evidence and sources" defaultOpen>
        <p>This is static sample content. No external source was queried or verified for this event.</p><ul>{event.sourceNames.map((source) => <li key={source}>{source}</li>)}</ul></DetailDisclosure>
      <DetailDisclosure title="Capital path" bodyClassName="capital-path">
        <span>{event.investor}<small>{event.capitalOrigin ? `${event.capitalOrigin.location} · illustrative capital source` : "Illustrative capital source"}</small></span>
        <ArrowDown size={16} aria-hidden="true" />
        <span>{event.company}<small>{event.location} · illustrative recipient / counterparty</small></span></DetailDisclosure>
      <DetailDisclosure title="Analysis note">
        <p>{event.insight}</p><small>Illustrative analysis, not a verified conclusion.</small></DetailDisclosure>
    </div>
    <div className="detail-footnote">Demo fixtures only. Not live deal data or investment advice.</div>
  </aside>;
}
