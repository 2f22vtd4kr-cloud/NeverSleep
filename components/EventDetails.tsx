"use client";

import { useEffect, useRef, type ReactNode } from "react";
import Link from "next/link";
import { ArrowDown, ArrowUpRight, ChevronDown, X } from "lucide-react";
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
  onClose?: () => void;
  /** Compact mobile dialog with just enough context to decide whether to open the full record. */
  modal?: boolean;
  /** Full event record page, with navigation back to the globe. */
  fullPage?: boolean;
}

/** Selected-event panel, mobile quick look, and full event record share the same event presentation. */
export function EventDetails({ event, onClose, modal = false, fullPage = false }: EventDetailsProps) {
  const titleRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => { if (modal) titleRef.current?.focus(); }, [modal, event.id]);
  const panelClassName = `detail-panel${modal ? " detail-quick-look" : ""}${fullPage ? " detail-page-panel" : ""}`;
  const panelContent = <>
    <div className="detail-heading">
      <div>{fullPage && <span className="section-kicker">Event record</span>}<h2>Details</h2></div>
      {fullPage
        ? <Link className="icon-control record-close" href="/" aria-label="Back to globe"><X size={20} aria-hidden="true" /></Link>
        : <button className="icon-control close-detail" onClick={onClose} aria-label="Close event details"><X size={16} aria-hidden="true" /></button>}
    </div>
    <div className="detail-content">
      <div className="detail-type">{formatCategory(event.category)}{event.isDemo && <span>Illustrative fixture</span>}</div>
      <h3 id="event-detail-title" ref={titleRef} tabIndex={-1}>{event.title}</h3><p className="detail-summary">{event.summary}</p>
      <div className="entity-line"><span className="entity-monogram" aria-hidden="true">{entityMonogram(event.company)}</span><span><strong>{event.company}</strong><small>{event.location}</small></span></div>
      {modal && <Link className="quick-look-link" href={`/events/${encodeURIComponent(event.id)}`}>Open full event record <ArrowUpRight size={16} aria-hidden="true" /></Link>}
      <div className="amount-block"><span>Reported value</span><strong>{event.value}</strong></div>
      <div className="detail-facts">
        <div><span>Market</span><strong>{event.market}</strong></div><div><span>Evidence status</span><strong>{event.evidenceStatus}</strong></div>
        <div><span>Pipeline confidence</span><strong>{event.confidence}%</strong></div>
        <div><span>First seen</span><strong>{event.timeAgo}</strong></div>
      </div>
      <DetailDisclosure title="Evidence and sources" defaultOpen>
        <p>{event.isDemo ? "This illustrative fixture has no original source attached." : "These publishers are attributed to this event. Their inclusion is not, by itself, an independent verification of every claim."}</p>
        <ul>{event.sourceNames.map((source) => {
          const linkedSource = event.sourceLinks?.find((item) => item.publisher === source);
          return <li key={source}>{linkedSource
            ? <a href={linkedSource.url} target="_blank" rel="noopener noreferrer">{source}</a>
            : source}</li>;
        })}</ul>
      </DetailDisclosure>
      <DetailDisclosure title="Capital path" bodyClassName="capital-path">
        <span>{event.investor}<small>{event.capitalOrigin ? `${event.capitalOrigin.location} · reported source location` : "Capital origin not specified"}</small></span>
        <ArrowDown size={16} aria-hidden="true" />
        <span>{event.company}<small>{event.location} · reported event location</small></span></DetailDisclosure>
      <DetailDisclosure title="Analysis note">
        <p>{event.insight}</p><small>Pipeline analysis; consult the attributed evidence before drawing conclusions.</small></DetailDisclosure>
    </div>
  </>;

  if (modal) return <div className={panelClassName} role="dialog" aria-modal="true" aria-labelledby="event-detail-title">{panelContent}</div>;
  return <aside className={panelClassName} aria-labelledby="event-detail-title">{panelContent}{fullPage && <div className="detail-footnote">{event.isDemo ? "Illustrative fixture only. Not live deal data or investment advice." : "Event record assembled from attributed sources. Review the linked evidence before drawing conclusions."}</div>}</aside>;
}
