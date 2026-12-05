import test from "node:test";
import assert from "node:assert/strict";
import { SOURCE_REGISTRY } from "../lib/source-registry-data.ts";
import { collectAll, type FeedDefinition, type FeedResult } from "../lib/server/research/sources.ts";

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

test("default registry disables live collection and prevents feed requests", async () => {
  let calls = 0;
  const results = await collectAll({
    feeds: [secFeed],
    fetcher: async (feed) => { calls += 1; return emptyResult(feed); },
  });

  assert.deepEqual(results, []);
  assert.equal(calls, 0);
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
