import test from "node:test";
import assert from "node:assert/strict";
import { DEMO_EVENTS } from "../lib/demo-data.ts";
import { UNKNOWN_TEXT, formatAmount, formatTimeAgo, toActivityEvent, toActivityEvents } from "../lib/event-adapter.ts";
import { deriveDedupeKey, parseCanonicalEvent, type CanonicalEvent } from "../lib/event-schema.ts";
import { CANONICAL_DEMO_EVENTS, FIXTURE_NOW, cloneFixture } from "./fixtures/canonical-events.ts";

function parsed(event: unknown): CanonicalEvent {
  const result = parseCanonicalEvent(event);
  assert.ok(result.success, "fixture must be valid");
  return result.event;
}

test("canonical demo fixtures adapt to the same UI values as the prototype fixtures", () => {
  const { events, skipped } = toActivityEvents(CANONICAL_DEMO_EVENTS.map(parsed), FIXTURE_NOW);
  assert.deepEqual(skipped, []);
  for (const adapted of events) {
    const prototype = DEMO_EVENTS.find((event) => event.id === adapted.id);
    assert.ok(prototype, adapted.id);
    for (const key of ["category", "title", "company", "location", "market", "evidenceStatus", "confidence", "latitude", "longitude", "sourceNames"] as const) {
      assert.deepEqual(adapted[key], prototype[key], `${adapted.id}.${key}`);
    }
  }
});

test("adapted values follow canonical semantics", () => {
  const [funding, acquisition, deal, , launch, partnership] = toActivityEvents(CANONICAL_DEMO_EVENTS.map(parsed), FIXTURE_NOW).events;
  assert.equal(funding.value, "$120M");
  assert.equal(funding.investor, "Horizon Ventures");
  assert.equal(funding.timeAgo, "12s ago");
  assert.equal(acquisition.company, "Meridian Labs", "target is the primary entity");
  assert.equal(acquisition.investor, "Atlas Group", "buyer is the capital source");
  assert.equal(deal.investor, "Pacific Energy");
  assert.equal(launch.value, UNKNOWN_TEXT.amount, "unknown amount is not invented");
  assert.equal(launch.investor, UNKNOWN_TEXT.counterparty, "no counterparty is invented");
  assert.equal(partnership.value, "$32M est.");
  assert.equal(partnership.company, "Cloudline");
  assert.equal(partnership.investor, "Nexa Systems");
  assert.equal(funding.firstSeenAt, CANONICAL_DEMO_EVENTS[0].firstSeenAt);
  assert.equal(funding.expiresAt, CANONICAL_DEMO_EVENTS[0].expiresAt);
});


test("adapter retains canonical source URLs without inventing URLs for fixtures", () => {
  const fixtureResult = toActivityEvent(parsed(cloneFixture()), FIXTURE_NOW);
  assert.ok(fixtureResult.ok);
  assert.deepEqual(fixtureResult.event.sourceLinks, []);

  const sourced = cloneFixture();
  sourced.origin = "pipeline";
  sourced.analysis = null;
  sourced.location!.coordinates!.provenance = "geocoded";
  sourced.sources = [{
    ...sourced.sources[0],
    sourceType: "official_company",
    url: "https://news.example.com/northstar-series-b",
    publisher: "Northstar newsroom",
  }];
  sourced.dedupeKey = deriveDedupeKey(sourced);
  const liveResult = toActivityEvent(parsed(sourced), FIXTURE_NOW);
  assert.ok(liveResult.ok);
  assert.deepEqual(liveResult.event.sourceLinks, [{
    publisher: "Northstar newsroom",
    url: "https://news.example.com/northstar-series-b",
  }]);
});

test("events without coordinates are skipped rather than placed at invented positions", () => {
  const noCoordinates = cloneFixture();
  noCoordinates.location = { ...noCoordinates.location!, coordinates: null };
  const noLocation = cloneFixture(1);
  noLocation.location = null;
  assert.deepEqual(toActivityEvent(parsed(noCoordinates), FIXTURE_NOW), { ok: false, id: "demo-001", reason: "missing_coordinates" });
  assert.deepEqual(toActivityEvent(parsed(noLocation), FIXTURE_NOW), { ok: false, id: "demo-002", reason: "missing_coordinates" });
});

test("event types without a UI category are skipped", () => {
  const other = cloneFixture(4);
  other.eventType = "other";
  other.dedupeKey = deriveDedupeKey(other);
  const result = toActivityEvents([parsed(other), parsed(cloneFixture(0))], FIXTURE_NOW);
  assert.deepEqual(result.skipped, [{ id: "demo-005", reason: "unsupported_event_type" }]);
  assert.deepEqual(result.events.map((event) => event.id), ["demo-001"]);
});

test("corroborated maps down to reported, never up", () => {
  const event = parsed(cloneFixture());
  const result = toActivityEvent({ ...event, evidenceStatus: "corroborated" }, FIXTURE_NOW);
  assert.ok(result.ok);
  assert.equal(result.event.evidenceStatus, "reported");
});

test("missing market and analysis use explicit unknown labels", () => {
  const event = cloneFixture();
  event.location = { ...event.location!, market: null };
  event.analysis = null;
  const result = toActivityEvent(parsed(event), FIXTURE_NOW);
  assert.ok(result.ok);
  assert.equal(result.event.market, UNKNOWN_TEXT.market);
  assert.equal(result.event.insight, UNKNOWN_TEXT.analysis);
});

test("formatAmount distinguishes disclosed, estimated, model-estimated, undisclosed, and unknown", () => {
  assert.equal(formatAmount(null), "Not reported");
  assert.equal(formatAmount({ kind: "undisclosed", value: null, currency: null, estimateSource: null }), "Undisclosed");
  assert.equal(formatAmount({ kind: "disclosed", value: 18_000_000, currency: "EUR", estimateSource: null }), "€18M");
  assert.equal(formatAmount({ kind: "disclosed", value: 1_250_000_000, currency: "USD", estimateSource: null }), "$1.3B");
  assert.equal(formatAmount({ kind: "estimated", value: 32_000_000, currency: "USD", estimateSource: "source" }), "$32M est.");
  assert.equal(formatAmount({ kind: "estimated", value: 32_000_000, currency: "USD", estimateSource: "model" }), "$32M model est.");
});

test("formatTimeAgo", () => {
  const at = (seconds: number) => new Date(FIXTURE_NOW - seconds * 1000).toISOString();
  assert.equal(formatTimeAgo(at(0), FIXTURE_NOW), "just now");
  assert.equal(formatTimeAgo(at(-5), FIXTURE_NOW), "just now");
  assert.equal(formatTimeAgo(at(12), FIXTURE_NOW), "12s ago");
  assert.equal(formatTimeAgo(at(75), FIXTURE_NOW), "1m ago");
  assert.equal(formatTimeAgo(at(7200), FIXTURE_NOW), "2h ago");
});
