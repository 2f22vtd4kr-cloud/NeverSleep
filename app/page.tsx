"use client";

import { useMemo, useState } from "react";
import { ActivityFeed } from "@/components/ActivityFeed";
import { EventDetails } from "@/components/EventDetails";
import { GlobePanel } from "@/components/GlobePanel";
import { StageFooter } from "@/components/StageFooter";
import { StageHeading } from "@/components/StageHeading";
import { TopBar } from "@/components/TopBar";
import { DEMO_EVENTS, type ActivityEvent } from "@/lib/demo-data";
import { filterEvents, type CategoryFilter } from "@/lib/event-format";

/**
 * Owns shared view state: search query, category filter, selected event, and the mobile feed drawer.
 * The feed and globe render the same filtered event set; components receive state via props and callbacks.
 */
export default function Home() {
  const [category, setCategory] = useState<CategoryFilter>("all");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<ActivityEvent | null>(null);
  const [feedOpen, setFeedOpen] = useState(false);
  const filteredEvents = useMemo(() => filterEvents(DEMO_EVENTS, { category, query }), [category, query]);
  const chooseEvent = (event: ActivityEvent) => { setSelected(event); setFeedOpen(false); };
  const resetFilters = () => { setCategory("all"); setQuery(""); };
  return <main className={`app-shell ${selected ? "has-detail" : ""}`}>
    <TopBar onOpenFeed={() => setFeedOpen(true)} />
    <div className="workspace">
      <ActivityFeed events={filteredEvents} totalCount={DEMO_EVENTS.length} selectedId={selected?.id ?? null} onSelect={chooseEvent}
        query={query} onQueryChange={setQuery} category={category} onCategoryChange={setCategory} onResetFilters={resetFilters}
        open={feedOpen} onClose={() => setFeedOpen(false)} />
      <section className="main-stage">
        <StageHeading />
        <GlobePanel events={filteredEvents} selectedId={selected?.id ?? null} onSelect={chooseEvent} />
        <StageFooter />
      </section>
      {selected && <EventDetails event={selected} onClose={() => setSelected(null)} />}
    </div>
    {feedOpen && <button className="scrim feed-scrim" onClick={() => setFeedOpen(false)} aria-label="Close activity feed overlay" />}
  </main>;
}
