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
import { countByCategory, filterEvents, type CategoryFilter } from "@/lib/event-format";
import { COMPACT_LAYOUT_QUERY, useMediaQuery } from "@/lib/use-media-query";

/** An element can take focus back only if it is still mounted and not inside an inert region. */
function canRestoreFocus(element: Element | null): element is HTMLElement | SVGElement {
  return !!element && element.isConnected && !element.closest("[inert]") && "focus" in element;
}

/**
 * Owns shared view state: search query, category filter, selected event, and the mobile feed drawer.
 * The feed and globe render the same filtered event set; components receive state via props and callbacks.
 *
 * Focus model: on compact (mobile) layouts the feed drawer and the detail sheet are modal — the rest of the
 * page is made inert, focus moves into the overlay, Escape closes it, and focus returns to where the user was.
 * On wider layouts the detail panel is non-modal: selection keeps focus in place and Escape closes the panel.
 */
export default function Home() {
  const [category, setCategory] = useState<CategoryFilter>("all");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<ActivityEvent | null>(null);
  const [feedOpen, setFeedOpen] = useState(false);
  const compact = useMediaQuery(COMPACT_LAYOUT_QUERY, false);
  const filteredEvents = useMemo(() => filterEvents(DEMO_EVENTS, { category, query }), [category, query]);
  const categoryCounts = useMemo(() => countByCategory(filterEvents(DEMO_EVENTS, { category: "all", query })), [query]);

  const feedToggleRef = useRef<HTMLButtonElement>(null);
  /** Element focused when the current selection was made; focus returns here when details close. */
  const detailReturnFocus = useRef<Element | null>(null);
  const restoreDetailFocus = useRef(false);
  const restoreFeedFocus = useRef(false);

  const chooseEvent = useCallback((event: ActivityEvent) => {
    if (!detailReturnFocus.current || !selected) detailReturnFocus.current = document.activeElement;
    setSelected(event);
    setFeedOpen(false);
  }, [selected]);
  const closeDetails = useCallback(() => { restoreDetailFocus.current = true; setSelected(null); }, []);
  const closeFeed = useCallback(() => { restoreFeedFocus.current = true; setFeedOpen(false); }, []);
  const resetFilters = () => { setCategory("all"); setQuery(""); };
  const feedModal = compact && feedOpen;
  const detailModal = compact && !!selected;
  const backgroundInert = feedModal || detailModal;

  // Restore focus after the overlay has unmounted and inert attributes have been cleared.
  useEffect(() => {
    if (selected || !restoreDetailFocus.current) return;
    restoreDetailFocus.current = false;
    const previous = detailReturnFocus.current;
    detailReturnFocus.current = null;
    if (canRestoreFocus(previous)) previous.focus();
    else if (previous?.closest(".feed-panel") && compact) feedToggleRef.current?.focus();
    else document.querySelector<SVGElement>(".globe-svg")?.focus();
  }, [selected, compact]);
  useEffect(() => {
    if (feedOpen || !restoreFeedFocus.current) return;
    restoreFeedFocus.current = false;
    if (compact) feedToggleRef.current?.focus();
  }, [feedOpen, compact]);
  // Leaving the compact layout dismisses the drawer, which has no wide-layout equivalent.
  useEffect(() => { if (!compact) setFeedOpen(false); }, [compact]);

  // Keep keyboard focus inside the active compact-layout modal until it closes.
  useEffect(() => {
    const selector = detailModal ? ".detail-panel[role='dialog']" : feedModal ? "#activity-feed[role='dialog']" : null;
    if (!selector) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Tab") return;
      const dialog = document.querySelector<HTMLElement>(selector);
      if (!dialog) return;
      const focusable = Array.from(dialog.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex]:not([tabindex="-1"]), [contenteditable="true"]',
      )).filter((element) =>
        !element.closest("[hidden], [inert], [aria-hidden='true']") && element.getClientRects().length > 0,
      );
      if (!focusable.length) {
        event.preventDefault();
        dialog.focus();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;
      if (event.shiftKey && (active === first || !dialog.contains(active))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (active === last || !dialog.contains(active))) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [detailModal, feedModal]);

  // Escape closes the top-most overlay. Controls that consume Escape themselves (e.g. clearing search) call preventDefault.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      if (selected) { event.preventDefault(); closeDetails(); }
      else if (feedOpen) { event.preventDefault(); closeFeed(); }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [selected, feedOpen, closeDetails, closeFeed]);

  return <main className={`app-shell ${selected ? "has-detail" : ""}`}>
    <TopBar />
    <div className="workspace">
      <ActivityFeed events={filteredEvents} totalCount={DEMO_EVENTS.length} categoryCounts={categoryCounts} selectedId={selected?.id ?? null} onSelect={chooseEvent}
        query={query} onQueryChange={setQuery} category={category} onCategoryChange={setCategory} onResetFilters={resetFilters}
        open={feedOpen} onClose={closeFeed} modal={feedModal} inert={compact ? !feedOpen || detailModal : false} />
      <section className="main-stage" inert={backgroundInert} aria-label="Global activity">
        <StageHeading />
        <GlobePanel events={filteredEvents} selectedId={selected?.id ?? null} onSelect={chooseEvent} onOpenFeed={() => setFeedOpen(true)} feedOpen={feedOpen} toggleRef={feedToggleRef} />
        <IntelligenceObservatory />
        <StageFooter />
      </section>
      {selected && <EventDetails event={selected} onClose={closeDetails} modal={detailModal} />}
    </div>
    {feedModal && <div className="scrim feed-scrim" onClick={closeFeed} aria-hidden="true" />}
    {detailModal && <div className="scrim detail-scrim" onClick={closeDetails} aria-hidden="true" />}
  </main>;
}
