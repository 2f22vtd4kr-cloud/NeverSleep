import type { ActivityEvent, EventCategory } from "./demo-data";

/**
 * Single source of truth for event-category presentation and feed filtering.
 * Components must use these helpers instead of redefining labels or matching rules.
 */

/** Category order used by filters and the map key. */
export const EVENT_CATEGORIES: readonly EventCategory[] = ["funding", "acquisition", "deal", "launch"];

interface CategoryMeta {
  /** Singular label for a single event (feed row, detail panel, map key). */
  label: string;
  /** Plural label for a filter option. */
  pluralLabel: string;
}

export const CATEGORY_META: Record<EventCategory, CategoryMeta> = {
  funding: { label: "Funding", pluralLabel: "Funding" },
  acquisition: { label: "Acquisition", pluralLabel: "Acquisitions" },
  deal: { label: "Commercial deal", pluralLabel: "Commercial deals" },
  launch: { label: "Launch", pluralLabel: "Launches" },
};

export type CategoryFilter = EventCategory | "all";

export interface CategoryFilterOption {
  label: string;
  value: CategoryFilter;
}

export const CATEGORY_FILTER_OPTIONS: readonly CategoryFilterOption[] = [
  { label: "All activity", value: "all" },
  ...EVENT_CATEGORIES.map((category) => ({ label: CATEGORY_META[category].pluralLabel, value: category })),
];

export function formatCategory(category: EventCategory): string {
  return CATEGORY_META[category].label;
}

export interface EventFilterCriteria {
  category: CategoryFilter;
  query: string;
}

/** Text fields matched by feed search. */
const SEARCHABLE_FIELDS = ["company", "title", "location", "market"] as const;

/** Case-insensitive search across company, title, location, and market, combined with a category filter. */
export function filterEvents(events: readonly ActivityEvent[], { category, query }: EventFilterCriteria): ActivityEvent[] {
  const normalized = query.trim().toLowerCase();
  return events.filter((event) => {
    const matchesCategory = category === "all" || event.category === category;
    const matchesQuery = !normalized || SEARCHABLE_FIELDS.some((field) => event[field].toLowerCase().includes(normalized));
    return matchesCategory && matchesQuery;
  });
}

/** Count for the feed heading, e.g. 7 → "7 events", 1 → "1 event". */
export function formatEventCount(count: number): string {
  return `${count} ${count === 1 ? "event" : "events"}`;
}

/** Number of events per filter option, including the "all" total. Feeds the counts beside each event-type filter. */
export function countByCategory(events: readonly ActivityEvent[]): Record<CategoryFilter, number> {
  const counts: Record<CategoryFilter, number> = { all: events.length, funding: 0, acquisition: 0, deal: 0, launch: 0 };
  for (const event of events) counts[event.category] += 1;
  return counts;
}

/** First character of an entity name, used as a neutral monogram (no logos are fetched). */
export function entityMonogram(name: string): string {
  return name.slice(0, 1);
}

/** True when search or category filtering is narrowing the event set. */
export function hasActiveFilters({ category, query }: EventFilterCriteria): boolean {
  return category !== "all" || query.trim().length > 0;
}

/** Factual explanation for an empty filtered result, naming the criteria that excluded every event. */
export function describeEmptyResults({ category, query }: EventFilterCriteria): string {
  const trimmed = query.trim();
  const type = category === "all" ? null : CATEGORY_META[category].pluralLabel.toLowerCase();
  if (trimmed && type) return `No demo ${type} match “${trimmed}”.`;
  if (trimmed) return `No demo events match “${trimmed}”.`;
  if (type) return `No demo ${type} in the current set.`;
  return "No demo events to show.";
}
