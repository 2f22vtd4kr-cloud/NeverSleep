import test from "node:test";
import assert from "node:assert/strict";
import { DEMO_EVENTS, type ActivityEvent } from "../lib/demo-data.ts";
import {
  CATEGORY_FILTER_OPTIONS, CATEGORY_META, EVENT_CATEGORIES, countByCategory, describeEmptyResults, entityMonogram, filterEvents, formatCategory, formatEventCount,
  hasActiveFilters,
} from "../lib/event-format.ts";

test("every category has metadata and appears once in the filter options after 'all'", () => {
  assert.deepEqual(Object.keys(CATEGORY_META).sort(), [...EVENT_CATEGORIES].sort());
  assert.deepEqual(CATEGORY_FILTER_OPTIONS.map((option) => option.value), ["all", ...EVENT_CATEGORIES]);
  assert.deepEqual(CATEGORY_FILTER_OPTIONS.map((option) => option.label), ["All activity", "Funding", "Acquisitions", "Commercial deals", "Launches"]);
});

test("formatCategory returns the singular label", () => {
  assert.equal(formatCategory("deal"), "Commercial deal");
  assert.equal(formatCategory("acquisition"), "Acquisition");
});

test("filterEvents with no criteria returns every event in order", () => {
  assert.deepEqual(filterEvents(DEMO_EVENTS, { category: "all", query: "" }), DEMO_EVENTS);
  assert.deepEqual(filterEvents(DEMO_EVENTS, { category: "all", query: "   " }), DEMO_EVENTS);
});

test("filterEvents by category", () => {
  const funding = filterEvents(DEMO_EVENTS, { category: "funding", query: "" });
  assert.ok(funding.length > 0);
  assert.ok(funding.every((event) => event.category === "funding"));
  assert.equal(funding.length, DEMO_EVENTS.filter((event) => event.category === "funding").length);
});

test("filterEvents search is case-insensitive and trims across company, title, location, and market", () => {
  const event: ActivityEvent = { ...DEMO_EVENTS[0], company: "Acme", title: "Round closes", location: "Lisbon, PT", market: "Europe", value: "Undisclosed" };
  const events = [event];
  for (const query of ["ACME", " round ", "lisbon", "europe"]) {
    assert.equal(filterEvents(events, { category: "all", query }).length, 1, query);
  }
  assert.equal(filterEvents(events, { category: "all", query: "undisclosed" }).length, 0, "value is not searchable");
  assert.equal(filterEvents(events, { category: "launch", query: "acme" }).length, 0, "category still applies");
});

test("filterEvents combines category and query", () => {
  assert.deepEqual(filterEvents(DEMO_EVENTS, { category: "acquisition", query: "london" }).map((event) => event.id), ["demo-002"]);
  assert.deepEqual(filterEvents(DEMO_EVENTS, { category: "funding", query: "london" }), []);
});

test("formatEventCount states the count with a singular or plural noun", () => {
  assert.equal(formatEventCount(0), "0 events");
  assert.equal(formatEventCount(1), "1 event");
  assert.equal(formatEventCount(7), "7 events");
});

test("countByCategory totals every filter option, including empty ones", () => {
  assert.deepEqual(countByCategory(DEMO_EVENTS), { all: 7, funding: 3, acquisition: 1, deal: 2, launch: 1 });
  assert.deepEqual(countByCategory([]), { all: 0, funding: 0, acquisition: 0, deal: 0, launch: 0 });
  const london = filterEvents(DEMO_EVENTS, { category: "all", query: "london" });
  assert.deepEqual(countByCategory(london), { all: 1, funding: 0, acquisition: 1, deal: 0, launch: 0 });
});

test("entityMonogram uses the first character", () => {
  assert.equal(entityMonogram("Meridian Labs"), "M");
  assert.equal(entityMonogram(""), "");
});

test("hasActiveFilters ignores whitespace-only queries", () => {
  assert.equal(hasActiveFilters({ category: "all", query: "" }), false);
  assert.equal(hasActiveFilters({ category: "all", query: "   " }), false);
  assert.equal(hasActiveFilters({ category: "all", query: "berlin" }), true);
  assert.equal(hasActiveFilters({ category: "launch", query: "" }), true);
});

test("describeEmptyResults names the criteria that excluded every event", () => {
  assert.equal(describeEmptyResults({ category: "all", query: " zzz " }), "No demo events match “zzz”.");
  assert.equal(describeEmptyResults({ category: "deal", query: "zzz" }), "No demo commercial deals match “zzz”.");
  assert.equal(describeEmptyResults({ category: "launch", query: "" }), "No demo launches in the current set.");
  assert.equal(describeEmptyResults({ category: "all", query: "" }), "No demo events to show.");
});
