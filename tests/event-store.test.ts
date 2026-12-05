import test from "node:test";
import assert from "node:assert/strict";
import { publishCanonicalEvent } from "../lib/server/publisher.ts";
import { cleanupExpiredEventData } from "../lib/server/event-cleanup.ts";
import { PostgresEventRepository } from "../lib/server/postgres-event-store.ts";
import { API_TEST_NOW, pipelineRecord } from "./fixtures/pipeline-events.ts";

type QueryResult = { rows: Array<{ event_id?: string; dedupe_key?: string }>; rowCount: number };
function fakePool(reservationRows = [{ dedupe_key: "v1:funding:issuer-acme:2026-12-02" }]) {
  const statements: string[] = [];
  const client = {
    async query(sql: string): Promise<QueryResult> {
      statements.push(sql.trim().replace(/\s+/g, " "));
      if (sql.includes("INSERT INTO event_dedupe_keys")) return { rows: reservationRows, rowCount: reservationRows.length };
      if (sql.includes("UPDATE event_dedupe_keys")) return { rows: [{ event_id: "evt-existing" }], rowCount: 1 };
      return { rows: [], rowCount: 0 };
    },
    release() { statements.push("RELEASE"); },
  };
  const pool = {
    async connect() { return client; },
    async query(sql: string) {
      statements.push(sql.trim().replace(/\s+/g, " "));
      return { rows: [], rowCount: sql.includes("DELETE FROM active_events") ? 2 : 3 };
    },
  };
  return { pool, statements };
}

test("publisher rejects malformed and demo-fixture records before touching storage", async () => {
  const fake = fakePool();
  assert.equal((await publishCanonicalEvent({ nope: true }, { pool: fake.pool as never })).status, "invalid");
  const fixture = { ...pipelineRecord({ id: "evt-fixture-reject" }), origin: "demo_fixture" };
  assert.equal((await publishCanonicalEvent(fixture, { pool: fake.pool as never })).status, "invalid");
  assert.deepEqual(fake.statements, []);
});

test("publisher rejects future and already-expired records", async () => {
  const fake = fakePool();
  const future = pipelineRecord({ id: "evt-future", firstSeenAt: "2026-12-02T12:01:01.000Z", expiresAt: "2026-12-02T12:02:01.000Z" });
  assert.equal((await publishCanonicalEvent(future, { pool: fake.pool as never, now: () => API_TEST_NOW })).status, "invalid");
  const expired = pipelineRecord({ id: "evt-expired", expiresAt: API_TEST_NOW.toISOString() });
  assert.equal((await publishCanonicalEvent(expired, { pool: fake.pool as never, now: () => API_TEST_NOW })).status, "invalid");
  assert.deepEqual(fake.statements, []);
});

test("publisher reserves dedupe key and stores event in one transaction", async () => {
  const fake = fakePool();
  const event = pipelineRecord({ id: "evt-publish" });
  const result = await publishCanonicalEvent(event, { pool: fake.pool as never, now: () => API_TEST_NOW });
  assert.deepEqual(result, { status: "published", eventId: "evt-publish", expiresAt: event.expiresAt });
  assert.ok(fake.statements[0] === "BEGIN");
  assert.ok(fake.statements.some((sql) => sql.startsWith("DELETE FROM active_events")));
  assert.ok(fake.statements.some((sql) => sql.startsWith("INSERT INTO event_dedupe_keys")));
  assert.ok(fake.statements.some((sql) => sql.startsWith("INSERT INTO active_events")));
  assert.ok(fake.statements.includes("COMMIT"));
  assert.ok(fake.statements.includes("RELEASE"));
});

test("publisher returns duplicate when an unexpired reservation wins the unique-key race", async () => {
  const fake = fakePool([]);
  const result = await publishCanonicalEvent(pipelineRecord({ id: "evt-retry" }), { pool: fake.pool as never, now: () => API_TEST_NOW });
  assert.deepEqual(result, { status: "duplicate", eventId: "evt-existing" });
  assert.ok(fake.statements.includes("COMMIT"));
  assert.ok(!fake.statements.some((sql) => sql.startsWith("INSERT INTO active_events")));
});

test("publisher rolls back on storage failure and does not claim publication", async () => {
  const fake = fakePool();
  const broken = {
    ...fake.pool,
    async connect() {
      return { ...await fake.pool.connect(), async query(sql: string) {
        if (sql.includes("INSERT INTO active_events")) throw new Error("database password must not leak");
        return fake.pool.connect().then((client) => client.query(sql));
      } };
    },
  };
  const result = await publishCanonicalEvent(pipelineRecord({ id: "evt-fail" }), { pool: broken as never, now: () => API_TEST_NOW });
  assert.deepEqual(result, { status: "storage_failure" });
});

test("cleanup uses bounded batches and independent expiry predicates", async () => {
  const fake = fakePool();
  const result = await cleanupExpiredEventData({ pool: fake.pool as never, now: () => API_TEST_NOW, batchSize: 25 });
  assert.deepEqual(result, {
    activeEventsDeleted: 2,
    dedupeKeysDeleted: 3,
    queuedEventsDeleted: 3,
    seenItemsDeleted: 3,
    runDetailsCleared: 3,
  });
  assert.equal(fake.statements.filter((sql) => sql.startsWith("WITH expired AS")).length, 5);
  assert.ok(fake.statements.some((sql) => sql.includes("research_seen_items")));
  assert.ok(fake.statements.some((sql) => sql.includes("research_queue")));
  assert.ok(fake.statements.some((sql) => sql.includes("UPDATE research_runs")));
  await assert.rejects(() => cleanupExpiredEventData({ pool: fake.pool as never, batchSize: 0 }), RangeError);
});

test("cleanup retains source metadata for seven days while run details expire quickly", async () => {
  const calls: Array<{ sql: string; values: unknown[] }> = [];
  const pool = {
    async query(sql: string, values: unknown[] = []) {
      calls.push({ sql, values });
      return { rows: [], rowCount: 0 };
    },
  };
  await cleanupExpiredEventData({ pool: pool as never, now: () => API_TEST_NOW });

  const cutoff = API_TEST_NOW.getTime() - 7 * 86_400_000;
  for (const table of ["research_queue", "research_seen_items"]) {
    const call = calls.find(({ sql }) => sql.includes(`DELETE FROM ${table}`));
    assert.ok(call);
    assert.equal((call.values[0] as Date).getTime(), cutoff);
  }
  const runDetails = calls.find(({ sql }) => sql.includes("UPDATE research_runs"));
  assert.ok(runDetails);
  assert.equal((runDetails.values[0] as Date).getTime(), API_TEST_NOW.getTime() - 60_000);
});

test("repository readiness checks both migrated tables", async () => {
  const fake = fakePool();
  const repository = new PostgresEventRepository(fake.pool as never);
  assert.equal(await repository.checkStatus(), "available");
  assert.equal(fake.statements.filter((statement) => statement.startsWith("SELECT 1 FROM")).length, 2);
});
