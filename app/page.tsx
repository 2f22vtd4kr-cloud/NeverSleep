"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ActivityFeed } from "@/components/ActivityFeed";
import { EventDetails } from "@/components/EventDetails";
import { GlobePanel } from "@/components/GlobePanel";
import { StageFooter } from "@/components/StageFooter";
import { IntelligenceObservatory } from "@/components/IntelligenceObservatory";
import { StageHeading } from "@/components/StageHeading";
import { TopBar } from "@/components/TopBar";
import { DEMO_EVENTS, type ActivityEvent } from "@/lib/demo-data";
import { toActivityEvents } from "@/lib/event-adapter";
import { eventsResponseSchema } from "@/lib/api-contract";
import { countByCategory, filterEvents, type CategoryFilter } from "@/lib/event-format";
import { COMPACT_LAYOUT_QUERY, useMediaQuery } from "@/lib/use-media-query";
import type { SolarPhase } from "@/lib/solar-time";

/** An element can take focus back only if it is still mounted and not inside an inert region. */
function canRestoreFocus(element: Element | null): element is HTMLElement | SVGElement {
  return !!element && element.isConnected && !element.closest("[inert]") && "focus" in element;
}

export default function Home() {
  const [category, setCategory] = useState<CategoryFilter>("all");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<ActivityEvent | null>(null);
  const [events, setEvents] = useState<ActivityEvent[]>(DEMO_EVENTS);
  const [feedMode, setFeedMode] = useState<"live" | "demo">("demo");
  const [newEventIds, setNewEventIds] = useState<string[]>([]);
  const [timeMode, setTimeMode] = useState<SolarPhase>("day");
  const compact = useMediaQuery(COMPACT_LAYOUT_QUERY, false);
  const seenIds = useRef<Set<string> | null>(null);
  const newEventsTimer = useRef<number | null>(null);
  const polling = useRef(false);

  const filteredEvents = useMemo(() => filterEvents(events, { category, query }), [events, category, query]);
  const categoryCounts = useMemo(() => countByCategory(filterEvents(events, { category: "all", query })), [events, query]);

  const detailReturnFocus = useRef<Element | null>(null);
  const restoreDetailFocus = useRef(false);

  const chooseEvent = useCallback((event: ActivityEvent) => {
    if (!detailReturnFocus.current || !selected) detailReturnFocus.current = document.activeElement;
    setSelected(event);
  }, [selected]);
  const closeDetails = useCallback(() => { restoreDetailFocus.current = true; setSelected(null); }, []);
  const resetFilters = () => { setCategory("all"); setQuery(""); };
  const detailModal = compact && !!selected;

  const handleSolarPhase = useCallback((phase: SolarPhase) => setTimeMode(phase), []);

  const scrollToFeed = useCallback(() => {
    document.getElementById("activity-feed")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  // The first live response establishes a baseline. Only later arrivals receive the new-event treatment.
  useEffect(() => {
    let active = true;
    const refresh = async () => {
      if (polling.current) return;
      polling.current = true;
      try {
        const response = await fetch("/api/events", { cache: "no-store" });
        const raw: unknown = await response.json();
        const parsed = eventsResponseSchema.safeParse(raw);
        if (!active || !parsed.success) return;
        if (parsed.data.store.status !== "available") {
          setEvents(DEMO_EVENTS);
          setFeedMode("demo");
          seenIds.current = null;
          setNewEventIds([]);
          return;
        }
        const adapted = toActivityEvents(parsed.data.events, Date.now()).events;
        const current = new Set(adapted.map((event) => event.id));
        if (seenIds.current) {
          const arrivals = adapted
            .filter((event) => !seenIds.current?.has(event.id))
            .map((event) => event.id);
          if (arrivals.length) {
            setNewEventIds(arrivals);
            if (newEventsTimer.current !== null) window.clearTimeout(newEventsTimer.current);
            newEventsTimer.current = window.setTimeout(() => setNewEventIds([]), 12_000);
          }
        }
        seenIds.current = current;
        setEvents(adapted);
        setFeedMode("live");
      } catch {
        if (active && !seenIds.current) {
          setEvents(DEMO_EVENTS);
          setFeedMode("demo");
        }
      } finally {
        polling.current = false;
      }
    };
    void refresh();
    const interval = window.setInterval(() => { if (document.visibilityState === "visible") void refresh(); }, 15_000);
    return () => {
      active = false;
      window.clearInterval(interval);
      if (newEventsTimer.current !== null) window.clearTimeout(newEventsTimer.current);
    };
  }, []);

  useEffect(() => {
    if (selected || !restoreDetailFocus.current) return;
    restoreDetailFocus.current = false;
    const previous = detailReturnFocus.current;
    detailReturnFocus.current = null;
    if (canRestoreFocus(previous)) previous.focus();
    else if (previous?.closest(".feed-panel")) document.querySelector<HTMLElement>("#activity-feed h2")?.focus();
    else document.querySelector<SVGElement>(".globe-svg")?.focus();
  }, [selected]);

  useEffect(() => {
    if (!detailModal) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Tab") return;
      const dialog = document.querySelector<HTMLElement>(".detail-panel[role='dialog']");
      if (!dialog) return;
      const focusable = Array.from(dialog.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex]:not([tabindex="-1"]), [contenteditable="true"]',
      )).filter((element) =>
        !element.closest("[hidden], [inert], [aria-hidden='true']") && element.getClientRects().length > 0,
      );
      if (!focusable.length) { event.preventDefault(); dialog.focus(); return; }
      const first = focusable[0], last = focusable[focusable.length - 1], active = document.activeElement;
      if (event.shiftKey && (active === first || !dialog.contains(active))) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && (active === last || !dialog.contains(active))) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [detailModal]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && selected) { event.preventDefault(); closeDetails(); }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [selected, closeDetails]);

  return <main className="app-shell" data-time-mode={timeMode}>
    <div className="atmosphere-backdrop" aria-hidden="true">
      <span className="atmosphere-layer atmosphere-dawn" />
      <span className="atmosphere-layer atmosphere-day" />
      <span className="atmosphere-layer atmosphere-dusk" />
      <span className="atmosphere-layer atmosphere-night" />
    </div>
    <TopBar feedMode={feedMode} />
    <div className="workspace">
      <section className="main-stage" inert={detailModal} aria-label="Global activity">
        <GlobePanel events={filteredEvents} demoMode={feedMode === "demo"} selectedId={selected?.id ?? null} onSelect={chooseEvent}
          onOpenFeed={scrollToFeed} feedOpen={false} newEventIds={newEventIds} onSolarPhaseChange={handleSolarPhase} />
        <div className="supporting-scroll">
          <StageHeading feedMode={feedMode} />
          <ActivityFeed events={filteredEvents} totalCount={events.length} categoryCounts={categoryCounts} selectedId={selected?.id ?? null} onSelect={chooseEvent}
            query={query} onQueryChange={setQuery} category={category} onCategoryChange={setCategory} onResetFilters={resetFilters}
            open={true} onClose={() => {}} modal={false} inert={detailModal} feedMode={feedMode} newEventIds={newEventIds} />
          <IntelligenceObservatory />
          <StageFooter feedMode={feedMode} />
        </div>
      </section>
      {selected && <EventDetails event={selected} onClose={closeDetails} modal={detailModal} />}
    </div>
    {detailModal && <div className="scrim detail-scrim" onClick={closeDetails} aria-hidden="true" />}
  </main>;
}
