import test from "node:test";
import assert from "node:assert/strict";
import { SOURCE_REGISTRY } from "../lib/source-registry-data.ts";
import { collectAll, looksLikeBusinessEvent, type FeedDefinition, type FeedResult, type SourceItem } from "../lib/server/research/sources.ts";
import { runResearch } from "../lib/server/research/run.ts";
import { fillCoordinates } from "../lib/server/research/geocode.ts";
import { verifyCandidate } from "../lib/server/research/verify.ts";
import { DEFAULT_RESEARCH_MODEL, researchModelId } from "../lib/server/research/extract.ts";

const secFeed: FeedDefinition = {
  id: "sec-8k",
  label: "SEC EDGAR 8-K",
  url: "https://www.sec.gov/cgi-bin/browse-edgar?action=getcurrent&type=8-K&count=60&output=atom",
  sourceId: "sec-edgar-filings",
  kind: "atom",
  publisher: "SEC EDGAR",
  sourceType: "regulatory_filing",
  maxItems: 60,
};

const enabledSecRegistry = [{
  ...SOURCE_REGISTRY[0],
  enabled: true,
  retention: { ...SOURCE_REGISTRY[0].retention, maxDays: 7 },
}];

const emptyResult = (feed: FeedDefinition): FeedResult => ({ feedId: feed.id, ok: true, items: [], ms: 0 });

test("default registry enables only the approved SEC feed", async () => {
  let calls = 0;
  const results = await collectAll({
    feeds: [secFeed],
    fetcher: async (feed) => { calls += 1; return emptyResult(feed); },
  });

  assert.deepEqual(results.map((result) => result.feedId), ["sec-8k"]);
  assert.equal(calls, 1);
});

test("only feeds linked to a validated, enabled registry entry are collected", async () => {
  let calls = 0;
  const results = await collectAll({
    feeds: [secFeed, { ...secFeed, id: "unregistered", sourceId: undefined }],
    registry: enabledSecRegistry,
    fetcher: async (feed) => { calls += 1; return emptyResult(feed); },
  });

  assert.deepEqual(results.map((result) => result.feedId), ["sec-8k"]);
  assert.equal(calls, 1);
});

test("SEC 8-K signals are eligible for extraction", () => {
  const item: SourceItem = {
    url: "https://www.sec.gov/Archives/edgar/data/1/example.htm",
    title: "8-K - Example Corporation (0000000001)",
    description: "Item 1.01 Entry into a Material Definitive Agreement",
    publishedAt: "2026-12-05T12:00:00.000Z",
    publisher: "SEC EDGAR",
    sourceType: "regulatory_filing",
    feedId: "sec-8k",
    author: null,
  };
  assert.equal(looksLikeBusinessEvent(item), true);
});

test("SEC metadata alone cannot verify a model-proposed deal", () => {
  const item: SourceItem = {
    url: "https://www.sec.gov/Archives/edgar/data/1/example.htm",
    title: "8-K - Example Corporation (0000000001)",
    description: "Item 1.01 Entry into a Material Definitive Agreement",
    publishedAt: "2026-12-05T12:00:00.000Z",
    publisher: "SEC EDGAR", sourceType: "regulatory_filing", feedId: "sec-8k", author: null,
  };
  const result = verifyCandidate({
    itemIndexes: [0], eventType: "commercial_deal", title: "Example signs a deal", summary: "Example signed a deal.",
    entities: [{ name: "Example Corporation", role: "supplier" }], amountKind: "unknown", amountValue: null, amountCurrency: null,
    headquarters: { city: "New York", region: null, countryCode: "US", market: null, latitude: 40.7, longitude: -74 },
    analysis: "Interpretation", confidence: 0.9,
  }, [item], new Date("2026-12-05T12:00:01.000Z"));
  assert.deepEqual(result, { ok: false, reason: "insufficient_evidence", detail: "SEC feed item categories do not describe the underlying transaction" });
});

test("research model defaults to an OpenAI model and remains configurable", () => {
  assert.equal(researchModelId({}), DEFAULT_RESEARCH_MODEL);
  assert.equal(researchModelId({ RESEARCH_MODEL: "openai/gpt-5.5" }), "openai/gpt-5.5");
});

test("SEC-only research runs pass eligible filings to the extractor", async () => {
  const queries: string[] = [];
  const pool = {
    async query(sql: string) {
      queries.push(sql);
      if (sql.includes("INSERT INTO research_runs")) return { rows: [{ id: "7" }], rowCount: 1 };
      return { rows: [], rowCount: 0 };
    },
  };
  const item: SourceItem = {
    url: "https://www.sec.gov/Archives/edgar/data/1/example.htm",
    title: "8-K - Example Corporation (0000000001)",
    description: "Item 1.01 Entry into a Material Definitive Agreement",
    publishedAt: "2026-12-05T12:00:00.000Z",
    publisher: "SEC EDGAR",
    sourceType: "regulatory_filing",
    feedId: "sec-8k",
    author: null,
  };
  let extractedFeedIds: string[] = [];
  const summary = await runResearch({
    pool: pool as never,
    force: true,
    now: () => new Date("2026-12-05T12:00:01.000Z"),
    collect: async () => [{ feedId: "sec-8k", ok: true, items: [item], ms: 1 }],
    extract: async (items) => {
      extractedFeedIds = items.map((source) => source.feedId);
      return { events: [], usage: { inputTokens: 1, outputTokens: 1 } };
    },
  });

  assert.equal(summary?.status, "completed");
  assert.equal(summary?.itemsNew, 1);
  assert.deepEqual(extractedFeedIds, ["sec-8k"]);
  assert.ok(queries.some((sql) => sql.includes("INSERT INTO research_seen_items")));
});

test("Gateway extraction failures mark a run failed and leave SEC items retryable", async () => {
  const queries: string[] = [];
  const pool = {
    async query(sql: string) {
      queries.push(sql);
      if (sql.includes("INSERT INTO research_runs")) return { rows: [{ id: "8" }], rowCount: 1 };
      return { rows: [], rowCount: 0 };
    },
  };
  const item: SourceItem = {
    url: "https://www.sec.gov/Archives/edgar/data/1/retry.htm",
    title: "8-K - Example Corporation (0000000001)",
    description: "Item 2.01 Completion of Acquisition or Disposition of Assets",
    publishedAt: "2026-12-05T12:00:00.000Z",
    publisher: "SEC EDGAR",
    sourceType: "regulatory_filing",
    feedId: "sec-8k",
    author: null,
  };
  const summary = await runResearch({
    pool: pool as never,
    force: true,
    now: () => new Date("2026-12-05T12:00:01.000Z"),
    collect: async () => [{ feedId: "sec-8k", ok: true, items: [item], ms: 1 }],
    extract: async () => { throw new Error("gateway unavailable"); },
  });

  assert.equal(summary?.status, "failed");
  assert.equal(summary?.sourcesFailed[0]?.feedId, "llm-batch-0");
  assert.equal(queries.some((sql) => sql.includes("INSERT INTO research_seen_items")), false);
});

test("an invalid source registry fails closed", async () => {
  let calls = 0;
  const results = await collectAll({
    feeds: [secFeed],
    registry: [{ ...enabledSecRegistry[0], termsUrl: null }],
    fetcher: async (feed) => { calls += 1; return emptyResult(feed); },
  });

  assert.deepEqual(results, []);
  assert.equal(calls, 0);
});

test("a research run fails when every approved source feed fails", async () => {
  const pool = {
    async query(sql: string) {
      if (sql.includes("INSERT INTO research_runs")) return { rows: [{ id: "9" }], rowCount: 1 };
      return { rows: [], rowCount: 0 };
    },
  };
  const summary = await runResearch({
    pool: pool as never,
    force: true,
    now: () => new Date("2026-12-05T12:00:01.000Z"),
    collect: async () => [{ feedId: "sec-8k", ok: false, items: [], error: "HTTP 503", ms: 1 }],
  });

  assert.equal(summary?.status, "failed");
  assert.equal(summary?.sourcesFailed.length, 1);
  assert.equal(summary?.error, "All approved source feeds failed");
});

test("model coordinates are replaced by geocoder results or cleared on lookup failure", async () => {
  const candidate: Parameters<typeof fillCoordinates>[0] = {
    itemIndexes: [0], eventType: "funding", title: "Example raises funding", summary: "Example raised funding.",
    entities: [{ name: "Example", role: "issuer" }], amountKind: "unknown", amountValue: null, amountCurrency: null,
    headquarters: { city: "Audit Test City", region: null, countryCode: "US", market: null, latitude: 12, longitude: 34 },
    analysis: "Test", confidence: 0.8,
  };
  const originalFetch = globalThis.fetch;
  try {
    globalThis.fetch = (async () => Response.json({ results: [{ latitude: 37.7749, longitude: -122.4194, country_code: "US" }] })) as typeof fetch;
    const resolved = await fillCoordinates(candidate);
    assert.equal(resolved.headquarters.latitude, 37.7749);
    assert.equal(resolved.headquarters.longitude, -122.4194);

    globalThis.fetch = (async () => Response.json({})) as typeof fetch;
    const unresolved = await fillCoordinates({ ...candidate, headquarters: { ...candidate.headquarters, city: "No Such Audit City" } });
    assert.equal(unresolved.headquarters.latitude, null);
    assert.equal(unresolved.headquarters.longitude, null);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
