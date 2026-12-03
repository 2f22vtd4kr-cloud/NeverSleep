import { parseCanonicalEvent, type CanonicalEvent } from "../event-schema.ts";
import { getEventPool, type EventStoreClient } from "./netlify-event-store.ts";

export type PublishResult =
  | { status: "published"; eventId: string; expiresAt: string }
  | { status: "duplicate"; eventId: string }
  | { status: "invalid"; issues: string[] }
  | { status: "storage_failure" };

export interface PublishOptions {
  now?: () => Date;
  dedupeTtlSeconds?: number;
  pool?: ReturnType<typeof getEventPool>;
  onError?: (error: unknown) => void;
}

/**
 * Internal pipeline boundary. This is deliberately not exposed as a public
 * HTTP route. The reservation and active payload are committed atomically.
 */
export async function publishCanonicalEvent(candidate: unknown, options: PublishOptions = {}): Promise<PublishResult> {
  const parsed = parseCanonicalEvent(candidate);
  if (!parsed.success) return { status: "invalid", issues: parsed.issues.map((issue) => issue.path || "(event)") };
  const event: CanonicalEvent = parsed.event;
  if (event.origin !== "pipeline" || event.sources.some((source) => source.sourceType === "fixture")) {
    return { status: "invalid", issues: ["origin"] };
  }

  const now = (options.now ?? (() => new Date()))();
  const firstSeen = Date.parse(event.firstSeenAt);
  const expiresAt = Date.parse(event.expiresAt);
  if (firstSeen > now.getTime() || expiresAt <= now.getTime()) {
    return { status: "invalid", issues: [firstSeen > now.getTime() ? "firstSeenAt" : "expiresAt"] };
  }

  const ttl = options.dedupeTtlSeconds ?? 86_400;
  if (!Number.isInteger(ttl) || ttl < 300 || ttl > 2_592_000) {
    return { status: "invalid", issues: ["dedupeTtlSeconds"] };
  }

  let client: PoolClient | undefined;
  try {
    client = await (options.pool ?? getEventPool()).connect();
    await client.query("BEGIN");
    // Expired active payloads must not block a rediscovery after the dedupe
    // reservation expires. Visibility is still enforced by every read.
    await client.query(
      "DELETE FROM active_events WHERE dedupe_key = $1 AND expires_at <= $2",
      [event.dedupeKey, now],
    );

    const reservation = await client.query(
      `INSERT INTO event_dedupe_keys
         (dedupe_key, event_id, reserved_at, expires_at, last_seen_at, duplicate_count)
       VALUES ($1, $2, $3, $4, $3, 0)
       ON CONFLICT (dedupe_key) DO UPDATE
         SET event_id = EXCLUDED.event_id,
             reserved_at = EXCLUDED.reserved_at,
             expires_at = EXCLUDED.expires_at,
             last_seen_at = EXCLUDED.last_seen_at,
             duplicate_count = 0
       WHERE event_dedupe_keys.expires_at <= $3
       RETURNING dedupe_key`,
      [event.dedupeKey, event.id, now, new Date(now.getTime() + ttl * 1000)],
    );

    if (reservation.rowCount === 0) {
      const existing = await client.query<{ event_id: string }>(
        `UPDATE event_dedupe_keys
         SET last_seen_at = $2, duplicate_count = duplicate_count + 1
         WHERE dedupe_key = $1 AND expires_at > $2
         RETURNING event_id`,
        [event.dedupeKey, now],
      );
      await client.query("COMMIT");
      return { status: "duplicate", eventId: existing.rows[0]?.event_id ?? event.id };
    }

    await client.query(
      `INSERT INTO active_events
         (id, dedupe_key, schema_version, first_seen_at, expires_at, stored_at, payload)
       VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb)`,
      [event.id, event.dedupeKey, event.schemaVersion, event.firstSeenAt, event.expiresAt, now, JSON.stringify(event)],
    );
    await client.query("COMMIT");
    return { status: "published", eventId: event.id, expiresAt: event.expiresAt };
  } catch (error) {
    options.onError?.(error);
    if (client) {
      try { await client.query("ROLLBACK"); } catch { /* preserve original failure */ }
    }
    return { status: "storage_failure" };
  } finally {
    client?.release();
  }
}

/** Runtime entry point for pipeline workers: applies server configuration and fails closed. */
export async function publishPipelineEvent(candidate: unknown): Promise<PublishResult> {
  const { loadServerConfig } = await import("./config.ts");
  const config = loadServerConfig();
  if (!config.ok) return { status: "storage_failure" };
  const runtimeConfig = config.config as { eventStoreDriver: string; dedupeTtlSeconds: number };
  if (runtimeConfig.eventStoreDriver !== "netlify") return { status: "storage_failure" };
  return publishCanonicalEvent(candidate, { dedupeTtlSeconds: runtimeConfig.dedupeTtlSeconds });
}
