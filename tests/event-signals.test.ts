import test from "node:test";
import assert from "node:assert/strict";
import { isAiProductLaunch, isEmeraldEvent, eventSector } from "../lib/event-signals.ts";
import type { ActivityEvent } from "../lib/demo-data.ts";

const event = (overrides: Partial<ActivityEvent> = {}): ActivityEvent => ({
  id: "e1", category: "launch", title: "New AI product released", company: "Example",
  location: "London, UK", market: "Europe", value: "Not reported", timeAgo: "just now",
  summary: "A generative AI assistant is now available.", insight: "", investor: "", confidence: 90,
  evidenceStatus: "reported", latitude: 51.5, longitude: 0, sourceNames: [], firstSeenAt: new Date().toISOString(),
  expiresAt: new Date(Date.now() + 60_000).toISOString(), ...overrides,
});

test("AI product launches receive the emerald signal and sector label", () => {
  const item = event();
  assert.equal(isAiProductLaunch(item), true);
  assert.equal(isEmeraldEvent(item), true);
  assert.equal(eventSector(item), "AI & software");
});

test("ordinary product launches remain blue", () => {
  assert.equal(isEmeraldEvent(event({ title: "New payment card released", summary: "A new card is available." })), false);
});

test("large disclosed financial events receive the emerald signal", () => {
  assert.equal(isEmeraldEvent(event({ category: "funding", value: "$120M" })), true);
  assert.equal(isEmeraldEvent(event({ category: "funding", value: "$120M est." })), false);
  assert.equal(isEmeraldEvent(event({ category: "funding", value: "€120M" })), false);
});
