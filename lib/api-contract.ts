import { z } from "zod";
import { CANONICAL_EVENT_SCHEMA_VERSION, LIVE_WINDOW_MS, canonicalEventSchema } from "./event-schema.ts";

/**
 * Public HTTP API contract, version 1 (see docs/ARCHITECTURE.md §12).
 *
 * This module is client-safe: it contains only response shapes, never server
 * configuration. Events are always canonical schema v1 records — the prototype
 * `ActivityEvent` UI type is not an API contract.
 */

export const API_VERSION = 1 as const;

/**
 * - not_configured: no event store exists for this deployment; nothing is live.
 * - available: the store answered; `events` is the current active set (possibly empty).
 * - unavailable: a store is configured but could not be read.
 */
export const EVENT_STORE_STATUSES = ["not_configured", "available", "unavailable"] as const;
export type EventStoreStatus = (typeof EVENT_STORE_STATUSES)[number];

export const eventsResponseSchema = z.strictObject({
  apiVersion: z.literal(API_VERSION),
  schemaVersion: z.literal(CANONICAL_EVENT_SCHEMA_VERSION),
  generatedAt: z.iso.datetime(),
  liveWindowMs: z.literal(LIVE_WINDOW_MS),
  /** True only when events were read from an available store. Never true for fixtures. */
  live: z.boolean(),
  store: z.strictObject({ status: z.enum(EVENT_STORE_STATUSES) }),
  events: z.array(canonicalEventSchema),
}).refine((body) => body.live === (body.store.status === "available"), {
  message: "live must be true exactly when the event store is available",
  path: ["live"],
}).refine((body) => body.store.status === "available" || body.events.length === 0, {
  message: "events must be empty unless the event store is available",
  path: ["events"],
});
export type EventsResponse = z.infer<typeof eventsResponseSchema>;

export const API_ERROR_CODES = ["configuration_invalid", "internal_error"] as const;
export type ApiErrorCode = (typeof API_ERROR_CODES)[number];

export const apiErrorResponseSchema = z.strictObject({
  apiVersion: z.literal(API_VERSION),
  error: z.strictObject({ code: z.enum(API_ERROR_CODES), message: z.string(), requestId: z.string() }),
});
export type ApiErrorResponse = z.infer<typeof apiErrorResponseSchema>;

export const READINESS_REASONS = [
  "configuration_invalid",
  "event_store_not_configured",
  "event_store_unavailable",
  "source_registry_invalid",
  "source_collection_inactive",
] as const;
export type ReadinessReason = (typeof READINESS_REASONS)[number];

/**
 * - active: at least one enabled registry source has an implemented collector.
 * - inactive: the registry is valid but no enabled source has an implemented collector.
 * - registry_invalid: the source registry failed validation, so every source fails closed.
 */
export const SOURCE_COLLECTION_STATUSES = ["active", "inactive", "registry_invalid"] as const;

export const healthResponseSchema = z.strictObject({
  apiVersion: z.literal(API_VERSION),
  checkedAt: z.iso.datetime(),
  /** The application process is running and answering requests. */
  live: z.literal(true),
  /** The store and an enabled collector are configured; model inference and schedule status are not probed. */
  ready: z.boolean(),
  status: z.enum(["ready", "not_ready"]),
  notReadyReasons: z.array(z.enum(READINESS_REASONS)),
  checks: z.strictObject({
    configuration: z.strictObject({ status: z.enum(["valid", "invalid"]) }),
    /** `unknown` when configuration is invalid and the store cannot be resolved. */
    eventStore: z.strictObject({ status: z.enum([...EVENT_STORE_STATUSES, "unknown"]) }),
    sourceCollection: z.strictObject({
      status: z.enum(SOURCE_COLLECTION_STATUSES),
      registeredSources: z.number().int().nonnegative(),
      enabledSources: z.number().int().nonnegative(),
      collectorsImplemented: z.boolean(),
    }),
  }),
}).refine((body) => body.ready === (body.notReadyReasons.length === 0) && body.status === (body.ready ? "ready" : "not_ready"), {
  message: "ready, status and notReadyReasons must agree",
  path: ["ready"],
});
export type HealthResponse = z.infer<typeof healthResponseSchema>;
