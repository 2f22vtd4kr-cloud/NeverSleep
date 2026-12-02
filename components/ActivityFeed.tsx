import { X } from "lucide-react";
import type { ActivityEvent } from "@/lib/demo-data";
import type { CategoryFilter } from "@/lib/event-format";
import { EventRow } from "./EventRow";
import { FeedCount, FeedSummary } from "./FeedMetrics";
import { FilterControls } from "./FilterControls";

interface ActivityFeedProps {
  /** Events after search and category filtering. */
  events: ActivityEvent[];
  /** Size of the unfiltered event set. */
  totalCount: number;
  selectedId: string | null;
  onSelect: (event: ActivityEvent) => void;
  query: string;
  onQueryChange: (query: string) => void;
  category: CategoryFilter;
  onCategoryChange: (category: CategoryFilter) => void;
  onResetFilters: () => void;
  /** Whether the feed drawer is open on narrow viewports. */
  open: boolean;
  onClose: () => void;
}

export function ActivityFeed({ events, totalCount, selectedId, onSelect, query, onQueryChange, category, onCategoryChange, onResetFilters, open, onClose }: ActivityFeedProps) {
  return <aside className={`feed-panel ${open ? "feed-open" : ""}`} aria-label="Activity feed">
    <div className="feed-heading"><div><div className="section-kicker">THE LIVE WINDOW <span>·</span> DEMO</div><h1>Activity</h1></div>
      <FeedCount count={events.length} />
      <button className="icon-control feed-close" onClick={onClose} aria-label="Close activity feed"><X size={16} /></button></div>
    <FilterControls query={query} onQueryChange={onQueryChange} category={category} onCategoryChange={onCategoryChange} />
    <div className="feed-subheading"><span>RECENT ACTIVITY</span><span>STATIC FIXTURES</span></div>
    <div className="event-list">{events.map((event) => <EventRow key={event.id} event={event} selected={selectedId === event.id} onSelect={onSelect} />)}
      {events.length === 0 && <div className="empty-state">No demo events match this search.</div>}</div>
    <FeedSummary shownCount={events.length} totalCount={totalCount} onReset={onResetFilters} />
  </aside>;
}
