import test from "node:test";
import assert from "node:assert/strict";
import { createResearchStatusHandler } from "../lib/server/research-status.ts";

const request = (token?: string) => new Request("https://example.test/api/research-status", {
  headers: token ? { authorization: `Bearer ${token}` } : {},
});

const run = {
  id: "7", started_at: new Date("2026-12-06T08:00:00Z"), finished_at: null,
  status: "running", sources_polled: 1, sources_failed: 0, items_fetched: 40,
  items_new: 13, candidates: 0, verified: 0, rejected: 0,
  detail: { error: "private-source-detail" }, model: "private-model-name",
};

test("status fails closed when its secret is missing or incorrect", async () => {
  let calls = 0;
  const readRuns = async () => { calls++; return { runs: [], queue: {} }; };
  assert.equal((await createResearchStatusHandler({ readRuns })(request("x"))).status, 503);
  const handler = createResearchStatusHandler({ secret: "test-secret", readRuns });
  assert.equal((await handler(request())).status, 401);
  assert.equal((await handler(request("wrong"))).status, 401);
  assert.equal(calls, 0);
});

test("status fails closed when monitoring and cleanup secrets match", async () => {
  let calls = 0;
  const handler = createResearchStatusHandler({
    secret: "shared-secret", cleanupSecret: "shared-secret",
    readRuns: async () => { calls++; return { runs: [], queue: {} }; },
  });
  const response = await handler(request("shared-secret"));
  assert.equal(response.status, 503);
  assert.deepEqual(await response.json(), { error: "monitoring_unavailable" });
  assert.equal(calls, 0);
});

test("status returns bounded aggregate counts and flags stale runs without leaking details", async () => {
  const handler = createResearchStatusHandler({
    secret: "test-secret", cleanupSecret: "cleanup-secret", now: () => new Date("2026-12-06T08:11:00Z"),
    readRuns: async () => ({ runs: [run], queue: { queued: 2 } }),
  });
  const response = await handler(request("test-secret"));
  assert.equal(response.status, 200);
  assert.match(response.headers.get("cache-control") ?? "", /no-store/);
  const text = await response.text();
  assert.ok(!text.includes("private-source-detail") && !text.includes("private-model-name"));
  const body = JSON.parse(text);
  assert.equal(body.runs[0].stale, true);
  assert.equal(body.runs[0].itemsFetched, 40);
  assert.deepEqual(body.queue, { queued: 2 });
});

test("status reports empty history and hides database errors", async () => {
  const empty = createResearchStatusHandler({ secret: "test-secret", readRuns: async () => ({ runs: [], queue: {} }) });
  assert.deepEqual((await (await empty(request("test-secret"))).json()).runs, []);
  const failed = createResearchStatusHandler({ secret: "test-secret", readRuns: async () => { throw new Error("secret database detail"); } });
  const response = await failed(request("test-secret"));
  assert.equal(response.status, 503);
  assert.deepEqual(await response.json(), { error: "monitoring_failed" });
});
