import { cleanupExpiredEventData } from "../../lib/server/event-cleanup.ts";

/** Sweep both independent TTL tables once per minute; reads enforce expiry regardless. */
export default async function cleanupExpiredEvents(_request: Request): Promise<void> {
  const result = await cleanupExpiredEventData({ batchSize: 1000 });
  console.log(JSON.stringify({
    event: "event_store.cleanup_completed",
    activeEventsDeleted: result.activeEventsDeleted,
    dedupeKeysDeleted: result.dedupeKeysDeleted,
  }));
}

export const config = { schedule: "*/1 * * * *" };
