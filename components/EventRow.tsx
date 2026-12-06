import { ChevronRight } from "lucide-react";
import type { ActivityEvent } from "@/lib/demo-data";
import { formatCategory } from "@/lib/event-format";

interface EventRowProps {
  event: ActivityEvent;
  selected: boolean;
  onSelect: (event: ActivityEvent) => void;
}

/** Category is conveyed by marker shape and by the written category label, not by colour alone. */
export function EventRow({ event, selected, onSelect }: EventRowProps) {
  return <button className={`event-row ${selected ? "selected" : ""}`} onClick={() => onSelect(event)} aria-pressed={selected} data-event-id={event.id}>
    <span className={`event-symbol symbol-${event.category}`} aria-hidden="true" />
    <span className="event-main"><span className="event-heading"><strong>{event.company}</strong></span>
      <span className="event-description">{event.title}</span><span className="event-location">{event.location}<span aria-hidden="true">·</span>{formatCategory(event.category)}</span></span>
    <span className="event-meta"><time>{event.timeAgo}</time><strong className="event-amount">{event.value}</strong></span><ChevronRight size={15} className="row-chevron" aria-hidden="true" />
  </button>;
}
