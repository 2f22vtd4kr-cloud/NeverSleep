"use client";

import Link from "next/link";
import { useEffect, useRef, type ReactNode } from "react";
import { ArrowDown, ArrowUpRight, ChevronDown, X } from "lucide-react";
import type { ActivityEvent } from "@/lib/demo-data";
import { GlassButton } from "@/components/liquid-glass/glass-button";
import { GlassCard } from "@/components/liquid-glass/glass-card";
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
  /** Full event record route, with navigation back to the globe. */
  fullPage?: boolean;
}

/** Selected-event panel, mobile quick look, and full event record share the same event presentation. */
export function EventDetails({ event, onClose, modal = false, fullPage = false }: EventDetailsProps) {
  const titleRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => { if (modal) titleRef.current?.focus(); }, [modal, event.id]);
  const isDemo = event.isDemo !== false;
  const panelClassName = `detail-panel${modal ? " detail-quick-look" : ""}${fullPage ? " detail-page-panel" : ""}`;
  const panelContent = <>
    <div className="detail-heading">
      <div><div className="section-kicker">Event record <span aria-hidden="true">·</span> {isDemo ? "illustrative" : "accepted"}</div><h2>Details</h2></div>
      {fullPage ? <GlassButton asChild size="md" pull={false} tint={0.42} className="glass-control">
        <Link className="icon-control record-close" href="/" aria-label="Back to globe"><X size={20} aria-hidden="true" /></Link>
      </GlassButton> : <GlassButton asChild size="md" pull={false} tint={0.42} className="glass-control">
        <button className="icon-control close-detail" onClick={onClose} aria-label="Close event details"><X size={16} aria-hidden="true" /></button>
      </GlassButton>}
    </div>
    <div className="detail-content">
      <div className="detail-type">{formatCategory(event.category)} <span>{isDemo ? "Illustrative fixture" : "Accepted pipeline record"}</span></div>
      <h3 id="event-detail-title" ref={titleRef} tabIndex={-1}>{event.title}</h3><p className="detail-summary">{event.summary}</p>
      <div className="entity-line"><span className="entity-monogram" aria-hidden="true">{entityMonogram(event.company)}</span><span><strong>{event.company}</strong><small>{event.location}</small></span></div>
      {modal && <GlassButton asChild size="lg" material="clear" pull={false} tint={0.46}
        backdrop=".app-shell"
        except=".feed-panel, .stage-heading, .stage-footnote, .globe-toolbar, .globe-footer, .globe-instruction, .map-key, .detail-panel"
        className="glass-control">
        <Link className="quick-look-link" href={`/events/${event.id}`}>Open full event record <ArrowUpRight size={16} aria-hidden="true" /></Link>
      </GlassButton>}
      <div className="amount-block"><span>Reported value</span><strong>{event.value}</strong></div>
      <div className="detail-facts">
        <div><span>Market</span><strong>{event.market}</strong></div><div><span>Evidence status</span><strong>{event.evidenceStatus}</strong></div>
        <div><span>{isDemo ? "Confidence (illustrative)" : "Pipeline confidence"}</span><strong>{event.confidence}%</strong></div>
        <div><span>First seen</span><strong>{event.timeAgo}</strong></div>
      </div>
      <DetailDisclosure title="Evidence and sources" defaultOpen>
        <p>{isDemo ? "This is static sample content. No external source was queried or verified for this event." : "These publishers are attributed to the accepted pipeline record. Their inclusion is not, by itself, an independent verification of every claim."}</p><ul>{event.sourceNames.map((source) => <li key={source}>{source}</li>)}</ul></DetailDisclosure>
      <DetailDisclosure title="Capital path" bodyClassName="capital-path">
        <span>{event.investor}<small>{event.capitalOrigin ? `${event.capitalOrigin.location}${isDemo ? " · illustrative capital source" : " · reported source location"}` : "Capital origin not specified"}</small></span>
        <ArrowDown size={16} aria-hidden="true" />
        <span>{event.company}<small>{event.location}{isDemo ? " · illustrative recipient / counterparty" : " · reported event location"}</small></span></DetailDisclosure>
      <DetailDisclosure title="Analysis note">
        <p>{event.insight}</p><small>{isDemo ? "Illustrative analysis, not a verified conclusion." : "Pipeline analysis; consult the attributed evidence before drawing conclusions."}</small></DetailDisclosure>
    </div>
    <div className="detail-footnote">{isDemo ? "Illustrative fixture only. Not live deal data or investment advice." : "Accepted pipeline record. Inclusion is not a guarantee of accuracy or investment advice."}</div>
  </>;

  if (modal) return <GlassCard className={panelClassName} role="dialog" aria-modal="true" aria-labelledby="event-detail-title" blur={5} tint={0.76} backdrop=".app-shell" except=".feed-panel, .stage-heading, .stage-footnote, .globe-toolbar, .globe-footer, .globe-instruction, .map-key" optics={{ refraction: 0, dark: { tintColor: "#263653", tint: 0.9, borderColor: "#dceaff", borderAlpha: 0.34, outlineColor: "#081326", outlineAlpha: 0.42 } }}>{panelContent}</GlassCard>;
  return <aside className={panelClassName} aria-labelledby="event-detail-title">{panelContent}</aside>;
}
