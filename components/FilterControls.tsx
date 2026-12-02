"use client";

import { useState } from "react";
import { ChevronDown, Filter, Search, X } from "lucide-react";
import { CATEGORY_FILTER_OPTIONS, type CategoryFilter } from "@/lib/event-format";

interface FilterControlsProps {
  query: string;
  onQueryChange: (query: string) => void;
  category: CategoryFilter;
  onCategoryChange: (category: CategoryFilter) => void;
}

/** Search field plus a disclosed set of event-type filters. Filter values are owned by the caller; only the disclosure state is local. */
export function FilterControls({ query, onQueryChange, category, onCategoryChange }: FilterControlsProps) {
  const [optionsOpen, setOptionsOpen] = useState(false);
  return <>
    <div className="feed-tools">
      <label className="search-field"><Search size={15} /><input value={query} onChange={(event) => onQueryChange(event.target.value)} placeholder="Search activity" aria-label="Search activity" />
        {query && <button onClick={() => onQueryChange("")} aria-label="Clear search"><X size={13} /></button>}</label>
      <button className={`filter-toggle ${optionsOpen ? "active" : ""}`} onClick={() => setOptionsOpen((value) => !value)} aria-expanded={optionsOpen}><Filter size={14} /> Filter <ChevronDown size={13} /></button>
    </div>
    {optionsOpen && <div className="filter-options" role="group" aria-label="Filter by event type">{CATEGORY_FILTER_OPTIONS.map((item) =>
      <button key={item.value} className={category === item.value ? "active" : ""} onClick={() => onCategoryChange(item.value)}>{item.label}</button>)}</div>}
  </>;
}
