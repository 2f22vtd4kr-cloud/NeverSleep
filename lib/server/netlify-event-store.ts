import { getDatabase } from "@netlify/database";
import type { QueryResultRow } from "pg";
import type { EventStoreStatus } from "../api-contract.ts";
import type { CanonicalEvent } from "../event-schema.ts";
import type { ActiveEventRepository, ActiveEventsRead } from "./event-repository.ts";

type DbRow = QueryResultRow & { payload: unknown };
type DatabasePool = ReturnType<typeof getDatabase>["pool"];
let cachedPool: DatabasePool | undefined;

/** Netlify selects the correct isolated database branch for each deployment. */
export function getEventPool(): DatabasePool {
  if (!cachedPool) cachedPool = getDatabase().pool;
  return cachedPool;
}

export function resetEventPoolForTests(): void {
  cachedPool = undefined;
}

export class NetlifyEventRepository implements ActiveEventRepository {
  private readonly injectedPool?: DatabasePool;

  constructor(injectedPool?: DatabasePool) {
    this.injectedPool = injectedPool;
  }

  private get pool(): DatabasePool {
    return this.injectedPool ?? getEventPool();
  }

  async checkStatus(): Promise<EventStoreStatus> {
    await this.pool.query("SELECT 1");
    return "available";
  }

  async listActive(now: Date): Promise<ActiveEventsRead> {
    const result = await this.pool.query<DbRow>(
      `SELECT payload
       FROM active_events
       WHERE first_seen_at <= $1 AND expires_at > $1
       ORDER BY first_seen_at DESC, id ASC`,
      [now],
    );
    return { status: "available", records: result.rows.map((row) => row.payload) };
  }
}

export type { CanonicalEvent };
