import { API_VERSION, type EventStoreStatus, type HealthResponse, type ReadinessReason } from "../api-contract.ts";
import { parseSourceRegistry, type RegistryParseResult } from "../source-registry.ts";
import { SOURCE_REGISTRY } from "../source-registry-data.ts";
import { runApiHandler, type ApiHandlerDeps } from "./api-handler.ts";
import { createEventRepository } from "./event-repository.ts";
import { jsonResponse } from "./http.ts";

/**
 * Collectors are not implemented until Phase 10. Until then source collection
 * is inactive even if a registry entry were enabled, and the system is never
 * ready to deliver live events.
 */
export const COLLECTORS_IMPLEMENTED = false;

export interface HealthDeps extends ApiHandlerDeps {
  registry?: unknown;
}

function sourceCollectionCheck(registry: RegistryParseResult): HealthResponse["checks"]["sourceCollection"] {
  if (!registry.ok) {
    return { status: "registry_invalid", registeredSources: 0, enabledSources: 0, collectorsImplemented: COLLECTORS_IMPLEMENTED };
  }
  return {
    status: "inactive",
    registeredSources: registry.entries.length,
    enabledSources: registry.entries.filter((entry) => entry.enabled).length,
    collectorsImplemented: COLLECTORS_IMPLEMENTED,
  };
}

/**
 * GET /api/health — liveness and readiness.
 *
 * HTTP 200 means the application is live and correctly configured; `ready`
 * says whether it can deliver live events. HTTP 503 means configuration is
 * invalid. The body contains statuses and counts only — never configuration
 * values, credentials or driver details.
 */
export function handleHealthRequest(request: Request, deps: HealthDeps = {}): Promise<Response> {
  return runApiHandler(request, "/api/health", deps, async ({ requestId, log, config, now }) => {
    const reasons: ReadinessReason[] = [];

    let storeStatus: EventStoreStatus | "unknown" = "unknown";
    if (config.ok) {
      try {
        storeStatus = await (deps.createRepository ?? createEventRepository)(config.config).checkStatus();
      } catch (error) {
        log.error("health.store_check_failed", { error });
        storeStatus = "unavailable";
      }
    } else {
      reasons.push("configuration_invalid");
    }
    if (storeStatus === "not_configured") reasons.push("event_store_not_configured");
    if (storeStatus === "unavailable") reasons.push("event_store_unavailable");

    const registry = parseSourceRegistry(deps.registry ?? SOURCE_REGISTRY);
    if (!registry.ok) log.error("health.source_registry_invalid", { issueCount: registry.issues.length });
    const sourceCollection = sourceCollectionCheck(registry);
    if (sourceCollection.status === "registry_invalid") reasons.push("source_registry_invalid");
    else reasons.push("source_collection_inactive");

    const ready = reasons.length === 0;
    const body: HealthResponse = {
      apiVersion: API_VERSION,
      checkedAt: now().toISOString(),
      live: true,
      ready,
      status: ready ? "ready" : "not_ready",
      notReadyReasons: reasons,
      checks: {
        configuration: { status: config.ok ? "valid" : "invalid" },
        eventStore: { status: storeStatus },
        sourceCollection,
      },
    };
    log.debug("health.checked", { ready, notReadyReasons: reasons });
    return jsonResponse(body, { status: config.ok ? 200 : 503, requestId });
  });
}
