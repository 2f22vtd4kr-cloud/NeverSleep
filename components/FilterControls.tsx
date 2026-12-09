"use client";

import { useEffect, useId, useState, type CSSProperties, type KeyboardEvent } from "react";
import { ChevronDown, Filter, Search, X } from "lucide-react";
import { GlassButton } from "@/components/liquid-glass/glass-button";
import { CATEGORY_FILTER_OPTIONS, CATEGORY_META, type CategoryFilter } from "@/lib/event-format";
import { Button as GlisseButton } from "glisse";

/** Stable id so callers can return focus to the search field (e.g. after resetting filters). */
export const SEARCH_INPUT_ID = "activity-search";

interface FilterControlsProps {
  query: string;
  onQueryChange: (query: string) => void;
  category: CategoryFilter;
  onCategoryChange: (category: CategoryFilter) => void;
  /** Events matching the current search, per filter option. Shown beside each option. */
  counts: Record<CategoryFilter, number>;
}

/** Search field plus a disclosed set of event-type filters. Filter values are owned by the caller; only the disclosure state is local. */
export function FilterControls({ query, onQueryChange, category, onCategoryChange, counts }: FilterControlsProps) {
  const [optionsOpen, setOptionsOpen] = useState(false);
  const optionsId = useId();
  // The small clear-search control still uses sampled glass; refresh it once when
  // the solar palette changes, but keep the high-traffic Filter on static Glisse.
  useEffect(() => {
    const shell = document.querySelector(".app-shell");
    if (!shell) return;
    const refresh = () => {
      document.querySelectorAll<HTMLElement>(".feed-tools .glass-control[data-glass-host]")
        .forEach((element) => element.dispatchEvent(new Event("glass-measure")));
    };
    const observer = new MutationObserver(refresh);
    observer.observe(shell, { attributes: true, attributeFilter: ["data-time-mode"] });
    refresh();
    return () => observer.disconnect();
  }, []);
  const clearSearch = () => { onQueryChange(""); document.getElementById(SEARCH_INPUT_ID)?.focus(); };
  // Escape clears a non-empty search first; preventDefault stops the page from also closing an overlay.
  const onSearchKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape" && query) { event.preventDefault(); onQueryChange(""); }
  };
  return <>
    <div className="feed-tools" role="search">
      <div className="search-field"><Search size={16} aria-hidden="true" />
        <input id={SEARCH_INPUT_ID} type="search" value={query} onChange={(event) => onQueryChange(event.target.value)} onKeyDown={onSearchKeyDown}
          placeholder="Search activity" aria-label="Search activity" autoComplete="off" spellCheck={false} />
        {query && <GlassButton asChild size="sm" pull={false} tint={0.4} className="glass-control">
          <button className="search-clear" onClick={clearSearch} aria-label="Clear search"><X size={16} aria-hidden="true" /></button>
        </GlassButton>}</div>
      <GlisseButton size="lg" variant="glass" className={`filter-toggle ${optionsOpen ? "active" : ""}`} onClick={() => setOptionsOpen((value) => !value)} aria-expanded={optionsOpen} aria-controls={optionsId}>
        <Filter size={16} aria-hidden="true" /> Filter
        {category !== "all" && <span className="filter-active"><span aria-hidden="true">·</span> 1<span className="sr-only"> active: {CATEGORY_META[category].pluralLabel}</span></span>}
        <ChevronDown size={16} aria-hidden="true" className="disclosure-chevron" />
      </GlisseButton>
    </div>
    <div id={optionsId} className="filter-options" role="group" aria-label="Filter by event type" hidden={!optionsOpen}>{CATEGORY_FILTER_OPTIONS.map((item) =>
      <button key={item.value} className={category === item.value ? "active" : ""} onClick={() => onCategoryChange(item.value)} aria-pressed={category === item.value}>
        <span className="type-glyph">{item.value !== "all" && <span className={`event-symbol symbol-${item.value}`} aria-hidden="true" />}</span>
        <span className="type-label">{item.label}</span>
        <span className="type-meter" style={{ "--share": counts.all ? counts[item.value] / counts.all : 0 } as CSSProperties} aria-hidden="true" />
        <span className="type-count">{counts[item.value]}<span className="sr-only"> {counts[item.value] === 1 ? "event" : "events"}</span></span>
      </button>)}</div>
  </>;
}
