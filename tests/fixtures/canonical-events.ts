import { CANONICAL_EVENT_SCHEMA_VERSION, deriveDedupeKey, type CanonicalEvent, type CanonicalEntity } from "../../lib/event-schema.ts";

/**
 * Canonical-schema versions of the illustrative demo fixtures in lib/demo-data.ts.
 * They are fictional: every source is a `fixture` source with no URL, and the
 * origin is `demo_fixture`. Timestamps are fixed so tests are deterministic.
 */
export const FIXTURE_NOW = Date.parse("2026-12-02T12:00:00.000Z");

const iso = (offsetMs: number) => new Date(FIXTURE_NOW + offsetMs).toISOString();

const entity = (name: string, role: CanonicalEntity["role"]): CanonicalEntity => ({ entityId: null, name, role });

interface FixtureInput {
  id: string;
  eventType: CanonicalEvent["eventType"];
  title: string;
  summary: string;
  analysis: string;
  entities: CanonicalEntity[];
  amount: CanonicalEvent["amount"];
  location: CanonicalEvent["location"];
  evidenceStatus: CanonicalEvent["evidenceStatus"];
  confidence: number;
  ageMs: number;
}

/** Builds a plain JSON-compatible object (as an API or model would send it). */
function fixture(input: FixtureInput): CanonicalEvent {
  const firstSeenAt = iso(-input.ageMs);
  const detectedAt = iso(-input.ageMs - 2_000);
  const base = {
    schemaVersion: CANONICAL_EVENT_SCHEMA_VERSION,
    id: input.id,
    origin: "demo_fixture" as const,
    eventType: input.eventType,
    title: input.title,
    summary: input.summary,
    entities: input.entities,
    amount: input.amount,
    location: input.location,
    occurredAt: null,
    publishedAt: null,
    detectedAt,
    evidenceStatus: input.evidenceStatus,
    confidence: { score: input.confidence, rationale: "Illustrative fixture score; not computed from evidence." },
    sources: [{
      id: "src-demo", sourceType: "fixture" as const, url: null, publisher: "Demo source", author: null,
      publishedAt: null, retrievedAt: detectedAt, excerpt: null, contentHash: null,
    }],
    claims: [{
      id: "claim-participants", subject: "participants" as const, statement: `Illustrative participants: ${input.entities.map((e) => e.name).join(", ")}.`,
      attribution: "source" as const, supportingSourceIds: ["src-demo"], contradictingSourceIds: [],
    }],
    analysis: { text: input.analysis, basis: "fixture" as const },
    firstSeenAt,
    expiresAt: iso(-input.ageMs + 60_000),
  };
  return { ...base, dedupeKey: deriveDedupeKey(base) };
}

const place = (label: string, country: string, city: string, market: string, latitude: number, longitude: number): CanonicalEvent["location"] => ({
  label, country, region: null, city, market,
  coordinates: { latitude, longitude, precision: "city", provenance: "fixture" },
});

const usd = (value: number, kind: "disclosed" | "estimated" = "disclosed"): CanonicalEvent["amount"] => ({
  kind, value, currency: "USD", estimateSource: kind === "estimated" ? "source" : null,
});

export const CANONICAL_DEMO_EVENTS: CanonicalEvent[] = [
  fixture({
    id: "demo-001", eventType: "funding", title: "Series B funding round announced",
    summary: "An illustrative AI infrastructure funding announcement.", analysis: "Demo analysis: illustrative only.",
    entities: [entity("Northstar AI", "issuer"), entity("Horizon Ventures", "investor")],
    amount: usd(120_000_000), location: place("San Francisco, US", "US", "San Francisco", "United States", 37.7749, -122.4194),
    evidenceStatus: "reported", confidence: 0.94, ageMs: 12_000,
  }),
  fixture({
    id: "demo-002", eventType: "acquisition", title: "Strategic acquisition completed",
    summary: "An illustrative acquisition event.", analysis: "Demo analysis: illustrative only.",
    entities: [entity("Atlas Group", "buyer"), entity("Meridian Labs", "target")],
    amount: usd(480_000_000), location: place("London, UK", "GB", "London", "United Kingdom", 51.5072, -0.1276),
    evidenceStatus: "reported", confidence: 0.88, ageMs: 28_000,
  }),
  fixture({
    id: "demo-003", eventType: "commercial_deal", title: "Multi-year infrastructure contract",
    summary: "An illustrative commercial contract event.", analysis: "Demo analysis: illustrative only.",
    entities: [entity("VoltGrid", "supplier"), entity("Pacific Energy", "customer")],
    amount: usd(65_000_000), location: place("Singapore", "SG", "Singapore", "Asia Pacific", 1.3521, 103.8198),
    evidenceStatus: "unverified", confidence: 0.81, ageMs: 41_000,
  }),
  fixture({
    id: "demo-004", eventType: "funding", title: "Seed round backs climate platform",
    summary: "An illustrative seed investment event.", analysis: "Demo analysis: illustrative only.",
    entities: [entity("TerraForm", "issuer"), entity("Greenline Capital", "investor")],
    amount: usd(18_000_000), location: place("Berlin, Germany", "DE", "Berlin", "Europe", 52.52, 13.405),
    evidenceStatus: "reported", confidence: 0.91, ageMs: 53_000,
  }),
  fixture({
    id: "demo-005", eventType: "launch", title: "New payments product enters market",
    summary: "An illustrative product launch event.", analysis: "Demo analysis: illustrative only.",
    entities: [entity("Kinetic Pay", "subject")],
    amount: null, location: place("New York, US", "US", "New York", "United States", 40.7128, -74.006),
    evidenceStatus: "reported", confidence: 0.86, ageMs: 59_000,
  }),
  fixture({
    id: "demo-006", eventType: "partnership", title: "Distribution partnership signed",
    summary: "An illustrative partnership event with an estimated value.", analysis: "Demo analysis: illustrative only.",
    entities: [entity("Cloudline", "partner"), entity("Nexa Systems", "partner")],
    amount: usd(32_000_000, "estimated"), location: place("Tokyo, Japan", "JP", "Tokyo", "Asia Pacific", 35.6762, 139.6503),
    evidenceStatus: "unverified", confidence: 0.76, ageMs: 30_000,
  }),
];

/** Deep copy so tests can mutate a fixture freely. */
export function cloneFixture(index = 0): Record<string, unknown> & CanonicalEvent {
  return structuredClone(CANONICAL_DEMO_EVENTS[index]) as Record<string, unknown> & CanonicalEvent;
}
