import { getEventPool } from "./postgres-event-store.ts";

export interface CleanupResult {
  activeEventsDeleted: number;
  dedupeKeysDeleted: number;
  queuedEventsDeleted: number;
  seenItemsDeleted: number;
  runDetailsCleared: number;
}

/**
 * Idempotent bounded cleanup. API reads independently filter expires_at, so
 * scheduler delays never extend an event's visible lifetime.
 */
export async function cleanupExpiredEventData(options: {
  now?: () => Date;
  batchSize?: number;
  pool?: ReturnType<typeof getEventPool>;
} = {}): Promise<CleanupResult> {
  const now = (options.now ?? (() => new Date()))();
  const batchSize = options.batchSize ?? 500;
  if (!Number.isInteger(batchSize) || batchSize < 1 || batchSize > 5000) {
    throw new RangeError("batchSize must be an integer between 1 and 5000");
  }
  const pool = options.pool ?? getEventPool();
  const active = await pool.query(
    `WITH expired AS (
       SELECT id FROM active_events WHERE expires_at <= $1
       ORDER BY expires_at LIMIT $2
     )
     DELETE FROM active_events a USING expired e
     WHERE a.id = e.id`,
    [now, batchSize],
  );
  const dedupe = await pool.query(
    `WITH expired AS (
       SELECT dedupe_key FROM event_dedupe_keys WHERE expires_at <= $1
       ORDER BY expires_at LIMIT $2
     )
     DELETE FROM event_dedupe_keys d USING expired e
     WHERE d.dedupe_key = e.dedupe_key`,
    [now, batchSize],
  );
  const metadataRetentionCutoff = new Date(now.getTime() - 7 * 86_400_000);
  const queued = await pool.query(
    `WITH expired AS (
       SELECT dedupe_key FROM research_queue WHERE verified_at <= $1
       ORDER BY verified_at LIMIT $2
     )
     DELETE FROM research_queue q USING expired e
     WHERE q.dedupe_key = e.dedupe_key`,
    [metadataRetentionCutoff, batchSize],
  );
  const seen = await pool.query(
    `WITH expired AS (
       SELECT url_hash FROM research_seen_items WHERE seen_at <= $1
       ORDER BY seen_at LIMIT $2
     )
     DELETE FROM research_seen_items s USING expired e
     WHERE s.url_hash = e.url_hash`,
    [metadataRetentionCutoff, batchSize],
  );
  const detailCutoff = new Date(now.getTime() - 60_000);
  const runDetails = await pool.query(
    `WITH expired AS (
       SELECT id FROM research_runs
       WHERE started_at <= $1 AND detail <> '{}'::jsonb
       ORDER BY started_at LIMIT $2
     )
     UPDATE research_runs r SET detail = '{}'::jsonb
     FROM expired e WHERE r.id = e.id`,
    [detailCutoff, batchSize],
  );
  return {
    activeEventsDeleted: active.rowCount ?? 0,
    dedupeKeysDeleted: dedupe.rowCount ?? 0,
    queuedEventsDeleted: queued.rowCount ?? 0,
    seenItemsDeleted: seen.rowCount ?? 0,
    runDetailsCleared: runDetails.rowCount ?? 0,
  };
}
