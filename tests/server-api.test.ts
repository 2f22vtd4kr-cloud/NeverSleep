import test from "node:test";
import assert from "node:assert/strict";
import { handleEventsRequest, selectActiveEvents } from "../lib/server/events-api.ts";
import { handleHealthRequest } from "../lib/server/health.ts";
import { eventsResponseSchema, healthResponseSchema } from "../lib/api-contract.ts";
import { API_TEST_NOW, pipelineRecord } from "./fixtures/pipeline-events.ts";

const request = (path: string) => new Request(`https://never-sleep.test${path}`, {
  headers: { "x-request-id": "test-request-0001" },
});
const demoFixture = (id: string) => ({
  ...pipelineRecord({ id }),
  origin: "demo_fixture",
  evidenceStatus: "unverified",
  sources: [{
    id: "src-fixture", sourceType: "fixture", url: null, publisher: "Demo fixture",
    author: null, publishedAt: null, retrievedAt: API_TEST_NOW.toISOString(), excerpt: null, contentHash: null,
  }],
});

const deps = (records: readonly unknown[] = [], status: "available" | "not_configured" | "unavailable" = "available") => ({
  env: { EVENT_STORE_DRIVER: "none", LOG_LEVEL: "debug" },
  now: () => API_TEST_NOW,
  createRepository: () => ({
    checkStatus: async () => status,
    listActive: async () => ({ status, records }),
  }),
  logSink: () => undefined,
});

test("GET /api/events returns a canonical empty envelope when the store is not configured", async () => {
  const response = await handleEventsRequest(request("/api/events"), deps([], "not_configured"));
  assert.equal(response.status, 200);
  assert.match(response.headers.get("cache-control") ?? "", /no-store/);
  assert.equal(response.headers.get("x-request-id"), "test-request-0001");
  const body: unknown = await response.json();
  const parsed = eventsResponseSchema.safeParse(body);
  assert.equal(parsed.success, true);
  if (parsed.success) {
    assert.equal(parsed.data.live, false);
    assert.equal(parsed.data.store.status, "not_configured");
    assert.deepEqual(parsed.data.events, []);
  }
});

test("GET /api/events returns only valid, pipeline-origin, in-window, unique canonical records", async () => {
  const valid = pipelineRecord({ id: "evt-api-valid" });
  const duplicate = pipelineRecord({ id: "evt-api-valid", title: "Duplicate should be dropped" });
  const expired = pipelineRecord({ id: "evt-api-expired", expiresAt: "2026-12-02T12:00:30.000Z" });
  const future = pipelineRecord({ id: "evt-api-future", firstSeenAt: "2026-12-02T12:00:31.000Z", expiresAt: "2026-12-02T12:01:31.000Z" });
  const malformed = { ...pipelineRecord({ id: "evt-api-invalid" }), surprise: "no" };
  const fixture = demoFixture("evt-api-fixture");
  const response = await handleEventsRequest(request("/api/events"), deps([valid, duplicate, expired, future, malformed, fixture]));
  assert.equal(response.status, 200);
  assert.match(response.headers.get("cache-control") ?? "", /no-store/);
  const body: unknown = await response.json();
  const parsed = eventsResponseSchema.safeParse(body);
  assert.equal(parsed.success, true);
  if (parsed.success) {
    assert.equal(parsed.data.live, true);
    assert.equal(parsed.data.store.status, "available");
    assert.deepEqual(parsed.data.events.map((event) => event.id), ["evt-api-valid"]);
  }
});

test("active-event selection reports invalid, fixture, out-of-window and duplicate records", () => {
  const selection = selectActiveEvents([
    pipelineRecord({ id: "evt-select" }),
    pipelineRecord({ id: "evt-select" }),
    { ...pipelineRecord({ id: "evt-select-bad" }), unexpected: true },
    demoFixture("evt-select-fixture"),
    pipelineRecord({ id: "evt-select-expired", expiresAt: API_TEST_NOW.toISOString() }),
  ], API_TEST_NOW);
  assert.equal(selection.events.length, 1);
  assert.deepEqual(selection.rejected, { invalid: 1, fixture: 1, outsideWindow: 1, duplicateId: 1 });
});

test("GET /api/events reports an unavailable store without claiming data is live", async () => {
  const response = await handleEventsRequest(request("/api/events"), {
    ...deps([], "unavailable"),
    createRepository: () => ({ checkStatus: async () => "unavailable" as const, listActive: async () => { throw new Error("offline"); } }),
  });
  assert.equal(response.status, 503);
  assert.match(response.headers.get("cache-control") ?? "", /no-store/);
  const body = await response.json() as { live: boolean; store: { status: string }; events: unknown[] };
  assert.equal(body.live, false);
  assert.equal(body.store.status, "unavailable");
  assert.deepEqual(body.events, []);
});

test("invalid server configuration returns a generic error and never leaks the invalid value", async () => {
  const secret = "postgres://admin:do-not-leak@private-db.invalid/events";
  const response = await handleEventsRequest(request("/api/events"), {
    ...deps(),
    env: { EVENT_STORE_DRIVER: secret, LOG_LEVEL: "info" },
  });
  assert.equal(response.status, 503);
  const text = await response.text();
  assert.ok(!text.includes(secret) && !text.includes("do-not-leak") && !text.includes("private-db"));
  assert.match(response.headers.get("cache-control") ?? "", /no-store/);
});

test("GET /api/health reports liveness separately from readiness and exposes no config values", async () => {
  const response = await handleHealthRequest(request("/api/health"), {
    ...deps(),
    createRepository: () => ({ checkStatus: async () => "not_configured" as const, listActive: async () => ({ status: "not_configured" as const, records: [] }) }),
  });
  assert.equal(response.status, 200);
  assert.match(response.headers.get("cache-control") ?? "", /no-store/);
  const body: unknown = await response.json();
  const parsed = healthResponseSchema.safeParse(body);
  assert.equal(parsed.success, true);
  if (parsed.success) {
    assert.equal(parsed.data.live, true);
    assert.equal(parsed.data.ready, false);
    assert.equal(parsed.data.status, "not_ready");
    assert.deepEqual(parsed.data.notReadyReasons, ["event_store_not_configured"]);
    assert.equal(parsed.data.checks.sourceCollection.status, "active");
    assert.equal(parsed.data.checks.sourceCollection.registeredSources, 13);
    assert.equal(parsed.data.checks.sourceCollection.enabledSources, 1);
    assert.equal(parsed.data.checks.sourceCollection.collectorsImplemented, true);
  }
  const serialized = JSON.stringify(body);
  assert.ok(!serialized.includes("DATABASE_URL") && !serialized.includes("private-db"));
});

test("GET /api/health returns 503 on invalid configuration without exposing its value", async () => {
  const secret = "redis://user:do-not-leak@private-db.invalid";
  const response = await handleHealthRequest(request("/api/health"), {
    ...deps(),
    env: { EVENT_STORE_DRIVER: secret },
  });
  assert.equal(response.status, 503);
  const text = await response.text();
  assert.ok(!text.includes(secret) && !text.includes("do-not-leak") && !text.includes("private-db"));
  const body = JSON.parse(text) as { live: boolean; ready: boolean; checks: { configuration: { status: string } } };
  assert.equal(body.live, true);
  assert.equal(body.ready, false);
  assert.equal(body.checks.configuration.status, "invalid");
});
