import { deriveDedupeKey, type CanonicalEvent } from "../../lib/event-schema.ts";

/**
 * Synthetic pipeline-origin records for API tests only. They are not demo
 * fixtures and are never served by the application; tests inject them through
 * a fake repository to exercise validation and live-window filtering.
 */
export const API_TEST_NOW = new Date("2026-12-02T12:00:30.000Z");

export function pipelineRecord(overrides: Partial<CanonicalEvent> & { id: string }): Record<string, unknown> {
  const base: CanonicalEvent = {
    schemaVersion: 1,
    id: overrides.id,
    origin: "pipeline",
    eventType: "funding",
    title: "Example Co raises a seed round",
    summary: "Example Co announced a seed round.",
    entities: [{ entityId: null, name: "Example Co", role: "issuer" }],
    amount: null,
    location: null,
    occurredAt: null,
    publishedAt: "2026-12-02T11:59:00.000Z",
    detectedAt: "2026-12-02T11:59:30.000Z",
    evidenceStatus: "confirmed",
    confidence: { score: 0.7, rationale: "Single official announcement." },
    sources: [{
      id: "src-1", sourceType: "official_company", url: "https://example.com/news/seed", publisher: "Example Co",
      author: null, publishedAt: "2026-12-02T11:59:00.000Z", retrievedAt: "2026-12-02T11:59:30.000Z", excerpt: null, contentHash: null,
    }],
    claims: [],
    analysis: null,
    firstSeenAt: "2026-12-02T12:00:00.000Z",
    expiresAt: "2026-12-02T12:01:00.000Z",
    dedupeKey: "",
  };
  const event = { ...base, ...overrides };
  event.dedupeKey = overrides.dedupeKey ?? deriveDedupeKey(event);
  return JSON.parse(JSON.stringify(event));
}
