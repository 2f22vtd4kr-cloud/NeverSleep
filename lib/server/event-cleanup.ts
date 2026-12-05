import { getEventPool } from "./postgres-event-store.ts";

export interface CleanupResult {
  activeEventsDeleted: number;
  dedupeKeysDeleted: number;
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
  return { activeEventsDeleted: active.rowCount ?? 0, dedupeKeysDeleted: dedupe.rowCount ?? 0 };
}
