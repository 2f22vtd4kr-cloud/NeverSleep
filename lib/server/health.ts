import { API_VERSION, type EventStoreStatus, type HealthResponse, type ReadinessReason } from "../api-contract.ts";
import { parseSourceRegistry, type RegistryParseResult } from "../source-registry.ts";
import { SOURCE_REGISTRY } from "../source-registry-data.ts";
import { FEEDS } from "./research/sources.ts";
import { runApiHandler, type ApiHandlerDeps } from "./api-handler.ts";
import { createEventRepository } from "./event-repository.ts";
import { jsonResponse } from "./http.ts";

const IMPLEMENTED_SOURCE_IDS = new Set(FEEDS.flatMap((feed) => feed.sourceId ? [feed.sourceId] : []));
export const COLLECTORS_IMPLEMENTED = IMPLEMENTED_SOURCE_IDS.size > 0;

export interface HealthDeps extends ApiHandlerDeps {
  registry?: unknown;
}

function sourceCollectionCheck(registry: RegistryParseResult): HealthResponse["checks"]["sourceCollection"] {
  if (!registry.ok) {
    return { status: "registry_invalid", registeredSources: 0, enabledSources: 0, collectorsImplemented: COLLECTORS_IMPLEMENTED };
  }
  const enabledSources = registry.entries.filter((entry) => entry.enabled);
  const hasEnabledCollector = enabledSources.some((entry) => IMPLEMENTED_SOURCE_IDS.has(entry.id));
  return {
    status: hasEnabledCollector ? "active" : "inactive",
    registeredSources: registry.entries.length,
    enabledSources: enabledSources.length,
    collectorsImplemented: COLLECTORS_IMPLEMENTED,
  };
}

/**
 * GET /api/health — liveness and readiness.
 *
 * HTTP 200 means the application is live and correctly configured; `ready`
 * reflects store availability and an enabled implemented collector. It does not
 * probe model credits or recurring research schedules. HTTP 503 means configuration
 * is invalid. The body contains statuses and counts only — never configuration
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
    else if (sourceCollection.status === "inactive") reasons.push("source_collection_inactive");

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
