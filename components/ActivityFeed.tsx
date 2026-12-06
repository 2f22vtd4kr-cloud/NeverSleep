"use client";

import { useEffect, useMemo, useRef } from "react";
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
  /** Whether the inline feed is active. */
  open: boolean;
  onClose: () => void;
  /** True only when the feed is presented as a modal dialog. */
  modal?: boolean;
  /** Removes the feed from focus order and the accessibility tree when another modal is open. */
  inert?: boolean;
  feedMode?: "live" | "demo";
  newEventIds?: string[];
}

export function ActivityFeed({ events, totalCount, categoryCounts, selectedId, onSelect, query, onQueryChange, category, onCategoryChange, onResetFilters, open, onClose, modal = false, inert = false, feedMode = "demo", newEventIds = [] }: ActivityFeedProps) {
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => { if (modal) closeRef.current?.focus(); }, [modal]);
  const filtered = hasActiveFilters({ category, query });
  const freshRanks = useMemo(() => {
    const fresh = events.filter((event) => newEventIds.includes(event.id))
      .sort((a, b) => Date.parse(b.firstSeenAt) - Date.parse(a.firstSeenAt));
    return new Map(fresh.map((event, index) => [event.id, index + 1]));
  }, [events, newEventIds]);
  // Both reset controls disappear or become disabled after use, so keep focus in the feed on the search field.
  const resetAndFocusSearch = () => { onResetFilters(); document.getElementById(SEARCH_INPUT_ID)?.focus(); };
  return <aside id="activity-feed" className={`feed-panel ${open ? "feed-open" : ""}`} inert={inert}
    {...(modal ? { role: "dialog", "aria-modal": true, "aria-labelledby": "activity-feed-title" } : { "aria-labelledby": "activity-feed-title" })}>
    <div className="feed-heading"><div><div className="section-kicker">{feedMode === "live" ? "Verified pipeline · live window" : "Illustrative examples · not live"}</div><h2 id="activity-feed-title" tabIndex={-1}>Activity</h2></div>
      <FeedCount count={events.length} />
      <GlassButton asChild size="md" tint={0.4} className="glass-control">
        <button ref={closeRef} className="icon-control feed-close" onClick={onClose} aria-label="Close activity feed"><X size={16} aria-hidden="true" /></button>
      </GlassButton></div>
    <FilterControls query={query} onQueryChange={onQueryChange} category={category} onCategoryChange={onCategoryChange} counts={categoryCounts} />
    <div className="feed-subheading" aria-hidden="true"><span>{feedMode === "live" ? "Recently spotted" : "Sample events"}</span><span>{events.length} {feedMode === "live" ? "accepted" : "illustrative"}</span></div>
    <div className="event-list">
      {events.length > 0 && <ul className="event-items" aria-label={feedMode === "live" ? "Live accepted events" : "Illustrative demo events"}>{events.map((event) => <li key={event.id}><EventRow event={event} selected={selectedId === event.id} onSelect={onSelect} freshRank={freshRanks.get(event.id)} /></li>)}</ul>}
      {events.length === 0 && <div className="empty-state"><p>{feedMode === "live" ? "No accepted live events are in the current window." : describeEmptyResults({ category, query })}</p>
        {filtered && <button className="text-link" onClick={resetAndFocusSearch}>Clear search and filters</button>}</div>}
    </div>
    <FeedSummary shownCount={events.length} totalCount={totalCount} onReset={resetAndFocusSearch} canReset={filtered} feedMode={feedMode} />
  </aside>;
}
