import test from "node:test";
import assert from "node:assert/strict";
import { buildIntelligenceStats, readIntelligenceStats } from "../lib/server/intelligence-stats.ts";
import { API_TEST_NOW, pipelineRecord } from "./fixtures/pipeline-events.ts";

const payload = (event: Record<string, unknown>) => ({ event, modelConfidence: 0.8 });

test("intelligence statistics count only verified pipeline events inside the last 24 hours", () => {
  const now = new Date("2026-12-02T12:00:30.000Z");
  const funding = pipelineRecord({ id: "evt-stats-funding", eventType: "funding" });
  const acquisition = pipelineRecord({ id: "evt-stats-acquisition", eventType: "acquisition", entities: [{ entityId: null, name: "Buyer Co", role: "buyer" }, { entityId: null, name: "Target Co", role: "target" }] });
  const outside = pipelineRecord({ id: "evt-stats-old", detectedAt: "2026-11-30T00:00:00.000Z" });
  const fixture = { ...pipelineRecord({ id: "evt-stats-fixture" }), origin: "demo_fixture" };
  const unverified = { ...pipelineRecord({ id: "evt-stats-unverified" }), evidenceStatus: "unverified" };
  const stats = buildIntelligenceStats([
    { verified_at: "2026-12-02T11:59:00.000Z", payload: payload(funding) },
    { verified_at: "2026-12-02T11:58:00.000Z", payload: payload(acquisition) },
    { verified_at: "2026-11-30T11:59:00.000Z", payload: payload(outside) },
    { verified_at: "2026-12-02T11:57:00.000Z", payload: payload(fixture) },
    { verified_at: "2026-12-02T11:56:00.000Z", payload: payload(unverified) },
  ], now);
  assert.equal(stats.verifiedEventCount, 2);
  assert.equal(stats.activitySeries.length, 24);
  assert.equal(stats.activitySeries[23].total, 2);
  assert.equal(stats.activitySeries[23].categories.funding, 1);
  assert.equal(stats.activitySeries[23].categories.acquisition, 1);
  assert.equal(stats.hottestTheme?.count, 1);
  assert.equal(stats.lastVerifiedAt, "2026-12-02T11:59:00.000Z");
  assert.equal(stats.youngestPersonAge.status, "not_collected");
});

test("largest deal does not compare unlike currencies and prefers USD when present", () => {
  const now = new Date("2026-12-02T12:00:30.000Z");
  const usd = pipelineRecord({ id: "evt-usd", eventType: "acquisition", entities: [{ entityId: null, name: "Buyer Co", role: "buyer" }, { entityId: null, name: "Target Co", role: "target" }], amount: { kind: "disclosed", value: 50_000_000, currency: "USD", estimateSource: null } });
  const eur = pipelineRecord({ id: "evt-eur", eventType: "acquisition", entities: [{ entityId: null, name: "Buyer Co", role: "buyer" }, { entityId: null, name: "Target Co", role: "target" }], amount: { kind: "disclosed", value: 90_000_000, currency: "EUR", estimateSource: null } });
  const funding = pipelineRecord({ id: "evt-funding", eventType: "funding", amount: { kind: "disclosed", value: 75_000_000, currency: "USD", estimateSource: null } });
  const rows = [
    { verified_at: "2026-12-02T11:59:00.000Z", payload: payload(usd) },
    { verified_at: "2026-12-02T11:58:00.000Z", payload: payload(eur) },
    { verified_at: "2026-12-02T11:57:00.000Z", payload: payload(funding) },
  ];
  assert.equal(buildIntelligenceStats(rows, now).largestDeal?.currency, "USD");
  assert.equal(buildIntelligenceStats(rows, now).largestDeal?.id, "evt-funding");
  assert.equal(buildIntelligenceStats(rows, now).largestDeal?.amount, 75_000_000);
  const onlyForeign = buildIntelligenceStats([rows[1]], now);
  assert.equal(onlyForeign.largestDeal?.currency, "EUR");
});

test("empty and unconfigured store states never fall back to demo fixtures", async () => {
  const now = () => API_TEST_NOW;
  const noStore = await readIntelligenceStats({ now, env: { EVENT_STORE_DRIVER: "none" } });
  assert.equal(noStore.storeStatus, "not_configured");
  assert.equal(noStore.verifiedEventCount, 0);
  assert.equal(noStore.activitySeries.length, 24);
  assert.equal(noStore.activitySeries.reduce((sum, hour) => sum + hour.total, 0), 0);
  const invalidConfig = await readIntelligenceStats({ now, env: { EVENT_STORE_DRIVER: "invalid" } });
  assert.equal(invalidConfig.storeStatus, "unavailable");
  const unavailable = await readIntelligenceStats({
    now,
    env: { EVENT_STORE_DRIVER: "postgres" },
    pool: { query: async () => { throw new Error("offline"); } },
  });
  assert.equal(unavailable.storeStatus, "unavailable");
  assert.equal(unavailable.hottestTheme, null);
});


test("rarity insight waits for a meaningful comparison sample", () => {
  const now = new Date("2026-12-02T12:00:30.000Z");
  const records = [
    pipelineRecord({ id: "evt-rarity-1", eventType: "funding" }),
    pipelineRecord({ id: "evt-rarity-2", eventType: "funding" }),
    pipelineRecord({ id: "evt-rarity-3", eventType: "funding" }),
    pipelineRecord({ id: "evt-rarity-4", eventType: "acquisition", entities: [{ entityId: null, name: "Buyer Co", role: "buyer" }, { entityId: null, name: "Target Co", role: "target" }] }),
  ];
  const stats = buildIntelligenceStats(records.map((event, index) => ({ verified_at: new Date(now.getTime() - index * 1000).toISOString(), payload: payload(event) })), now);
  assert.equal(stats.unusualSignal?.eventType, "acquisition");
  assert.equal(buildIntelligenceStats([{ verified_at: now.toISOString(), payload: payload(records[0]) }], now).unusualSignal, null);
});


test("underlying category events retain attribution and duplicate queue rows count once", () => {
  const now = new Date("2026-12-02T12:00:30.000Z");
  const event = pipelineRecord({ id: "evt-stats-dedupe", eventType: "funding" });
  const stats = buildIntelligenceStats([
    { verified_at: "2026-12-02T11:58:00.000Z", payload: payload(event) },
    { verified_at: "2026-12-02T11:59:00.000Z", payload: payload(event) },
    { verified_at: "not-a-date", payload: payload(pipelineRecord({ id: "evt-invalid-time" })) },
  ], now);
  assert.equal(stats.verifiedEventCount, 1);
  assert.equal(stats.hottestTheme?.events.length, 1);
  assert.equal(stats.hottestTheme?.events[0].id, "evt-stats-dedupe");
  assert.ok(Array.isArray(stats.hottestTheme?.events[0].companies));
  assert.equal(stats.hottestTheme?.events[0].publishedAt, event.publishedAt);
  assert.equal(stats.lastVerifiedAt, "2026-12-02T11:59:00.000Z");
});
