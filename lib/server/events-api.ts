import { API_VERSION, type EventStoreStatus, type EventsResponse } from "../api-contract.ts";
import { CANONICAL_EVENT_SCHEMA_VERSION, LIVE_WINDOW_MS, parseCanonicalEvent, type CanonicalEvent } from "../event-schema.ts";
import { runApiHandler, type ApiHandlerDeps } from "./api-handler.ts";
import { createEventRepository, type ActiveEventsRead } from "./event-repository.ts";
import { errorResponse, jsonResponse } from "./http.ts";

export interface ActiveEventSelection {
  events: CanonicalEvent[];
  rejected: {
    /** Failed canonical schema validation. */
    invalid: number;
    /** Demo fixtures can never be served as live events. */
    fixture: number;
    /** Not yet seen, or already expired (`expiresAt <= now`). */
    outsideWindow: number;
    /** Repeated event ID; the first occurrence is kept. */
    duplicateId: number;
  };
  /** Field paths of validation failures, for logs. Never record contents. */
  invalidPaths: string[];
}

/**
 * Turns untrusted store records into the response event set. Each record must
 * pass canonical schema v1 validation, be a pipeline (non-fixture) event, and
 * be inside its live window at `now`. Expiry is enforced here defensively even
 * when the store enforces TTL itself. Output is newest-first by `firstSeenAt`.
 */
export function selectActiveEvents(records: readonly unknown[], now: Date): ActiveEventSelection {
  const rejected = { invalid: 0, fixture: 0, outsideWindow: 0, duplicateId: 0 };
  const invalidPaths = new Set<string>();
  const seen = new Set<string>();
  const events: CanonicalEvent[] = [];
  const nowMs = now.getTime();

  for (const record of records) {
    const result = parseCanonicalEvent(record);
    if (!result.success) {
      rejected.invalid += 1;
      for (const issue of result.issues) invalidPaths.add(issue.path || "(event)");
      continue;
    }
    const event = result.event;
    if (event.origin !== "pipeline") {
      rejected.fixture += 1;
      continue;
    }
    if (Date.parse(event.firstSeenAt) > nowMs || Date.parse(event.expiresAt) <= nowMs) {
      rejected.outsideWindow += 1;
      continue;
    }
    if (seen.has(event.id)) {
      rejected.duplicateId += 1;
      continue;
    }
    seen.add(event.id);
    events.push(event);
  }

  events.sort((a, b) => Date.parse(b.firstSeenAt) - Date.parse(a.firstSeenAt) || a.id.localeCompare(b.id));
  return { events, rejected, invalidPaths: [...invalidPaths].sort().slice(0, 20) };
}

/** GET /api/events — read-only active events in the canonical v1 envelope. */
export function handleEventsRequest(request: Request, deps: ApiHandlerDeps = {}): Promise<Response> {
  return runApiHandler(request, "/api/events", deps, async ({ requestId, log, config, now }) => {
    if (!config.ok) return errorResponse("configuration_invalid", requestId, 503);

    const repository = (deps.createRepository ?? createEventRepository)(config.config);
    const generatedAt = now();
    const envelope = (status: EventStoreStatus, events: CanonicalEvent[]): EventsResponse => ({
      apiVersion: API_VERSION,
      schemaVersion: CANONICAL_EVENT_SCHEMA_VERSION,
      generatedAt: generatedAt.toISOString(),
      liveWindowMs: LIVE_WINDOW_MS,
      live: status === "available",
      store: { status },
      events: status === "available" ? events : [],
    });

    let read: ActiveEventsRead;
    try {
      read = await repository.listActive(generatedAt);
    } catch (error) {
      log.error("events.store_unavailable", { route: "/api/events", error });
      return jsonResponse(envelope("unavailable", []), { status: 503, requestId });
    }

    if (read.status !== "available") {
      if (read.records.length > 0) log.warn("events.records_ignored", { storeStatus: read.status, count: read.records.length });
      log.info("events.served", { storeStatus: read.status, returned: 0 });
      return jsonResponse(envelope(read.status, []), { status: read.status === "unavailable" ? 503 : 200, requestId });
    }

    const selection = selectActiveEvents(read.records, generatedAt);
    if (selection.rejected.invalid > 0) {
      log.warn("events.records_rejected", { reason: "schema_invalid", count: selection.rejected.invalid, paths: selection.invalidPaths });
    }
    if (selection.rejected.fixture > 0) {
      log.warn("events.records_rejected", { reason: "demo_fixture", count: selection.rejected.fixture });
    }
    log.info("events.served", {
      storeStatus: read.status,
      received: read.records.length,
      returned: selection.events.length,
      outsideWindow: selection.rejected.outsideWindow,
      duplicateId: selection.rejected.duplicateId,
    });
    return jsonResponse(envelope("available", selection.events), { requestId });
  });
}
