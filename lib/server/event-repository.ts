import type { EventStoreStatus } from "../api-contract.ts";
import type { ServerConfig } from "./config.ts";
import { PostgresEventRepository } from "./postgres-event-store.ts";

/**
 * Storage boundary for active (live-window) events. The API depends only on
 * this interface; Phase 8 adds a concrete store implementation and registers
 * it in `createEventRepository` without changing the route handlers.
 *
 * Records are returned as `unknown`: storage is treated as an untrusted
 * boundary, and the API validates every record against the canonical schema
 * before it is returned to a client.
 */
export interface ActiveEventsRead {
  status: EventStoreStatus;
  records: readonly unknown[];
}

export interface ActiveEventRepository {
  /** Cheap reachability check used by the health endpoint. Must not throw for "not configured". */
  checkStatus(): Promise<EventStoreStatus>;
  /** Records the store considers active at `now`. May throw when the store is unavailable. */
  listActive(now: Date): Promise<ActiveEventsRead>;
}

/** Used when no event store is configured: honestly empty, never fixtures. */
export class UnconfiguredEventRepository implements ActiveEventRepository {
  async checkStatus(): Promise<EventStoreStatus> {
    return "not_configured";
  }

  async listActive(): Promise<ActiveEventsRead> {
    return { status: "not_configured", records: [] };
  }
}

export type EventRepositoryFactory = (config: ServerConfig) => ActiveEventRepository;

export const createEventRepository: EventRepositoryFactory = (config) => {
  switch (config.eventStoreDriver) {
    case "none":
      return new UnconfiguredEventRepository();
    case "postgres":
      return new PostgresEventRepository();
  }
};
