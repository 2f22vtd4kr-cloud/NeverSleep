import { getDatabase } from "@netlify/database";
import type { EventStoreStatus } from "../api-contract.ts";
import type { ActiveEventRepository, ActiveEventsRead } from "./event-repository.ts";

export interface EventStoreQueryResult<T> {
  rows: T[];
  rowCount: number | null;
}

export interface EventStoreClient {
  query<T extends Record<string, unknown> = Record<string, unknown>>(
    text: string,
    values?: unknown[],
  ): Promise<EventStoreQueryResult<T>>;
  release(): void;
}

/** Narrow structural surface shared by Netlify's Neon and node-postgres pool variants. */
export interface EventStorePool {
  query<T extends Record<string, unknown> = Record<string, unknown>>(
    text: string,
    values?: unknown[],
  ): Promise<EventStoreQueryResult<T>>;
  connect(): Promise<EventStoreClient>;
}

type DbRow = Record<string, unknown> & { payload: unknown };
let cachedPool: EventStorePool | undefined;

/** Netlify selects the correct isolated database branch for each deployment. */
export function getEventPool(): EventStorePool {
  if (!cachedPool) cachedPool = getDatabase().pool as unknown as EventStorePool;
  return cachedPool;
}

export function resetEventPoolForTests(): void {
  cachedPool = undefined;
}

export class NetlifyEventRepository implements ActiveEventRepository {
  private readonly injectedPool?: EventStorePool;

  constructor(injectedPool?: EventStorePool) {
    this.injectedPool = injectedPool;
  }

  private get pool(): EventStorePool {
    return this.injectedPool ?? getEventPool();
  }

  async checkStatus(): Promise<EventStoreStatus> {
    // Verify both migrated tables exist, not merely that a PostgreSQL socket responds.
    await this.pool.query("SELECT 1 FROM active_events LIMIT 0");
    await this.pool.query("SELECT 1 FROM event_dedupe_keys LIMIT 0");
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
