import test from "node:test";
import assert from "node:assert/strict";
import { isSourceEnabled, parseSourceRegistry, type SourceRegistryEntry } from "../lib/source-registry.ts";
import { SOURCE_REGISTRY } from "../lib/source-registry-data.ts";

const base = (): SourceRegistryEntry => ({ ...structuredClone(SOURCE_REGISTRY[0]), enabled: false, retention: { ...SOURCE_REGISTRY[0].retention, maxDays: 365 } });

test("seed registry is valid and only the approved SEC source is enabled", () => {
  const result = parseSourceRegistry(SOURCE_REGISTRY);
  assert.equal(result.ok, true);
  assert.deepEqual(SOURCE_REGISTRY.filter((entry) => entry.enabled).map((entry) => entry.id), ["sec-edgar-filings"]);
  assert.equal(SOURCE_REGISTRY[0].retention.maxDays, 7);
  const aiSources = SOURCE_REGISTRY.filter((entry) => entry.id.endsWith("-rss") && ["openai-news-rss", "google-ai-news-rss", "deepmind-blog-rss", "huggingface-blog-rss", "mistral-news-rss"].includes(entry.id));
  assert.equal(aiSources.length, 5);
  assert.ok(aiSources.every((entry) => !entry.enabled && entry.status === "candidate" && entry.termsReviewedAt === null && !entry.rateLimit.verified));
});

test("rejects duplicate ids", () => {
  const result = parseSourceRegistry([base(), base()]);
  assert.equal(result.ok, false);
  if (!result.ok) assert.match(result.issues[0].message, /duplicate source id/);
});

test("rejects fixture source type, unknown keys, non-https URLs and bad ids", () => {
  for (const patch of [
    { sourceType: "fixture" }, { scraped: true }, { documentationUrl: "http://example.com" }, { id: "SEC_Edgar" },
    { accessMethod: "scrape" },
  ]) {
    assert.equal(parseSourceRegistry([{ ...base(), ...patch }]).ok, false, JSON.stringify(patch));
  }
});

test("enabling requires reviewed terms, verified rate limit and recommended status", () => {
  assert.equal(parseSourceRegistry([{ ...base(), enabled: true }]).ok, true);
  const unreviewed = { ...base(), enabled: true, termsReviewedAt: null };
  const unverified = { ...base(), enabled: true, rateLimit: { ...base().rateLimit, verified: false } };
  const deferred = { ...base(), enabled: true, status: "deferred" as const };
  const noTerms = { ...base(), enabled: true, termsUrl: null };
  const noRetention = { ...base(), enabled: true, retention: { ...base().retention, maxDays: null } };
  const unknownCost = { ...base(), enabled: true, cost: null };
  for (const entry of [unreviewed, unverified, deferred, noTerms, noRetention, unknownCost]) {
    assert.equal(parseSourceRegistry([entry]).ok, false);
  }
});

test("rate limit window must be paired and verified limits must state a number", () => {
  const unpaired = { ...base(), rateLimit: { ...base().rateLimit, windowSeconds: null } };
  const empty = { ...base(), rateLimit: { maxRequests: null, windowSeconds: null, maxConcurrentConnections: null, verified: true, notes: "x" } };
  assert.equal(parseSourceRegistry([unpaired]).ok, false);
  assert.equal(parseSourceRegistry([empty]).ok, false);
});

test("isSourceEnabled is per source", () => {
  const entries = parseSourceRegistry([{ ...base(), enabled: true }, { ...base(), id: "other-source" }]);
  assert.equal(isSourceEnabled(entries, "sec-edgar-filings"), true);
  assert.equal(isSourceEnabled(entries, "other-source"), false);
  assert.equal(isSourceEnabled(entries, "missing"), false);
  assert.equal(isSourceEnabled({ ok: false, issues: [{ path: "0.id", message: "invalid" }] }, "sec-edgar-filings"), false);
});
