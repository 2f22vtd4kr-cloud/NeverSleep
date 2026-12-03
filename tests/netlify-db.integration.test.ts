import test from "node:test";
import assert from "node:assert/strict";
import { getEventPool, NetlifyEventRepository } from "../lib/server/netlify-event-store.ts";
import { publishCanonicalEvent } from "../lib/server/publisher.ts";
import { pipelineRecord } from "./fixtures/pipeline-events.ts";

const enabled = process.env.RUN_NETLIFY_DB_INTEGRATION === "1";

test("Netlify Postgres atomically deduplicates concurrent publishes and hides expired rows", { skip: !enabled }, async () => {
  const pool = getEventPool();
  const now = new Date();
  const iso = (date: Date) => date.toISOString();
  const firstSeenAt = iso(new Date(now.getTime() - 59_000));
  const detectedAt = iso(new Date(now.getTime() - 60_000));
  const retrievedAt = iso(now);
  const expiresAt = iso(new Date(now.getTime() + 1000));
  const id = `evt-it-${crypto.randomUUID().replace(/-/g, "")}`;
  const base = pipelineRecord({
    id, detectedAt, firstSeenAt, expiresAt,
    sources: [{
      id: "src-it", sourceType: "official_company", url: "https://example.com/it",
      publisher: "Integration test", author: null, publishedAt: null,
      retrievedAt, excerpt: null, contentHash: null,
    }],
  });
  const results = await Promise.all([
    publishCanonicalEvent(base, { now: () => now }),
    publishCanonicalEvent({ ...base, id: `${id}-racer` }, { now: () => now }),
  ]);
  assert.deepEqual(results.map((result) => result.status).sort(), ["duplicate", "published"]);

  const repository = new NetlifyEventRepository(pool);
  const active = await repository.listActive(now);
  assert.equal(active.records.filter((record) => (record as { dedupeKey?: string }).dedupeKey === (base as { dedupeKey: string }).dedupeKey).length, 1);

  await pool.query("UPDATE active_events SET expires_at = $2 WHERE dedupe_key = $1", [(base as { dedupeKey: string }).dedupeKey, new Date(now.getTime() - 1)]);
  const afterExpiry = await repository.listActive(now);
  assert.equal(afterExpiry.records.some((record) => (record as { dedupeKey?: string }).dedupeKey === (base as { dedupeKey: string }).dedupeKey), false);

  await pool.query("DELETE FROM active_events WHERE dedupe_key = $1", [(base as { dedupeKey: string }).dedupeKey]);
  await pool.query("DELETE FROM event_dedupe_keys WHERE dedupe_key = $1", [(base as { dedupeKey: string }).dedupeKey]);
});
