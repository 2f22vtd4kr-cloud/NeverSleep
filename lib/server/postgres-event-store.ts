import { Pool } from "pg";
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

/** Narrow structural surface of a node-postgres pool, so tests can inject a fake. */
export interface EventStorePool {
  query<T extends Record<string, unknown> = Record<string, unknown>>(
    text: string,
    values?: unknown[],
  ): Promise<EventStoreQueryResult<T>>;
  connect(): Promise<EventStoreClient>;
}

type DbRow = Record<string, unknown> & { payload: unknown };

// Reused across warm serverless invocations and dev hot reloads.
const globalForPool = globalThis as unknown as { __neverSleepPool?: EventStorePool };

/** Pooled Neon connection string, read lazily so builds never require it. */
export function databaseUrl(env: Readonly<Record<string, string | undefined>> = process.env): string | undefined {
  return env.DATABASE_URL || env.POSTGRES_URL || undefined;
}

export function getEventPool(): EventStorePool {
  if (!globalForPool.__neverSleepPool) {
    const connectionString = databaseUrl();
    if (!connectionString) throw new Error("DATABASE_URL is not set");
    globalForPool.__neverSleepPool = new Pool({
      connectionString,
      max: 5,
      idleTimeoutMillis: 10_000,
      connectionTimeoutMillis: 8_000,
    }) as unknown as EventStorePool;
  }
  return globalForPool.__neverSleepPool;
}

export function resetEventPoolForTests(): void {
  globalForPool.__neverSleepPool = undefined;
}

export class PostgresEventRepository implements ActiveEventRepository {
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
