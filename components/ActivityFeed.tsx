"use client";

import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import { GlassButton } from "@/components/liquid-glass/glass-button";
import type { ActivityEvent } from "@/lib/demo-data";
import { describeEmptyResults, hasActiveFilters, type CategoryFilter } from "@/lib/event-format";
import { EventRow } from "./EventRow";
import { FeedCount, FeedSummary } from "./FeedMetrics";
import { FilterControls, SEARCH_INPUT_ID } from "./FilterControls";

interface ActivityFeedProps {
  /** Events after search and category filtering. */
  events: ActivityEvent[];
  /** Size of the unfiltered event set. */
  totalCount: number;
  /** Events matching the current search, per filter option. */
  categoryCounts: Record<CategoryFilter, number>;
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
  /** True when the open drawer is a modal dialog (compact layout). Focus moves into it on open. */
  modal?: boolean;
  /** Removes the feed from focus order and the accessibility tree (e.g. closed drawer on compact layouts). */
  inert?: boolean;
}

export function ActivityFeed({ events, totalCount, categoryCounts, selectedId, onSelect, query, onQueryChange, category, onCategoryChange, onResetFilters, open, onClose, modal = false, inert = false }: ActivityFeedProps) {
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => { if (modal) closeRef.current?.focus(); }, [modal]);
  const filtered = hasActiveFilters({ category, query });
  // Both reset controls disappear or become disabled after use, so keep focus in the feed on the search field.
  const resetAndFocusSearch = () => { onResetFilters(); document.getElementById(SEARCH_INPUT_ID)?.focus(); };
  return <aside id="activity-feed" className={`feed-panel ${open ? "feed-open" : ""}`} inert={inert}
    {...(modal ? { role: "dialog", "aria-modal": true, "aria-labelledby": "activity-feed-title" } : { "aria-labelledby": "activity-feed-title" })}>
    <div className="feed-heading"><div><div className="section-kicker">The live window <span aria-hidden="true">·</span> demo</div><h2 id="activity-feed-title">Activity</h2></div>
      <FeedCount count={events.length} />
      <GlassButton asChild size="md" tint={0.4} className="glass-control">
        <button ref={closeRef} className="icon-control feed-close" onClick={onClose} aria-label="Close activity feed"><X size={16} aria-hidden="true" /></button>
      </GlassButton></div>
    <FilterControls query={query} onQueryChange={onQueryChange} category={category} onCategoryChange={onCategoryChange} counts={categoryCounts} />
    <div className="feed-subheading" aria-hidden="true"><span>Recent activity</span><span>Static fixtures</span></div>
    <div className="event-list">
      {events.length > 0 && <ul className="event-items" aria-label="Demo events">{events.map((event) => <li key={event.id}><EventRow event={event} selected={selectedId === event.id} onSelect={onSelect} /></li>)}</ul>}
      {events.length === 0 && <div className="empty-state"><p>{describeEmptyResults({ category, query })}</p>
        {filtered && <button className="text-link" onClick={resetAndFocusSearch}>Clear search and filters</button>}</div>}
    </div>
    <FeedSummary shownCount={events.length} totalCount={totalCount} onReset={resetAndFocusSearch} canReset={filtered} />
  </aside>;
}
