import test from "node:test";
import assert from "node:assert/strict";
import {
  CANONICAL_EVENT_SCHEMA_VERSION, DEDUPE_KEY_PATTERN, deriveDedupeKey, formatValidationIssues,
  parseCanonicalEvent, parseCanonicalEventJson, type EventParseResult,
} from "../lib/event-schema.ts";
import { CANONICAL_DEMO_EVENTS, cloneFixture } from "./fixtures/canonical-events.ts";

/** A minimal pipeline (non-demo) event with explicit unknowns everywhere they are allowed. */
function pipelineEvent(): Record<string, unknown> {
  return {
    schemaVersion: 1,
    id: "evt-001",
    origin: "pipeline",
    eventType: "funding",
    title: "Example Co raises a seed round",
    summary: "Example Co announced a seed round.",
    entities: [{ entityId: null, name: "Example Co", role: "issuer" }],
    amount: null,
    location: null,
    occurredAt: null,
    publishedAt: "2026-12-02T11:59:00Z",
    detectedAt: "2026-12-02T11:59:30Z",
    evidenceStatus: "confirmed",
    confidence: { score: 0.7, rationale: "Single official announcement." },
    sources: [{
      id: "src-1", sourceType: "official_company", url: "https://example.com/news/seed", publisher: "Example Co",
      author: null, publishedAt: "2026-12-02T11:59:00Z", retrievedAt: "2026-12-02T11:59:30Z", excerpt: null, contentHash: null,
    }],
    claims: [],
    analysis: null,
    firstSeenAt: "2026-12-02T12:00:00Z",
    expiresAt: "2026-12-02T12:01:00Z",
    dedupeKey: "v1:funding:issuer-example_co:undated",
  };
}

function expectIssue(result: EventParseResult, path: string, messagePart?: string | RegExp) {
  assert.equal(result.success, false, "expected validation to fail");
  if (result.success) return;
  const match = result.issues.find((issue) => issue.path === path
    && (messagePart === undefined || (typeof messagePart === "string" ? issue.message.includes(messagePart) : messagePart.test(issue.message))));
  assert.ok(match, `expected an issue at "${path}"${messagePart ? ` matching ${messagePart}` : ""}; got:\n${formatValidationIssues(result.issues)}`);
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- tests deliberately build malformed, untyped records
type LooseRecord = Record<string, any>;

function withChange(mutate: (event: LooseRecord) => void, base: () => Record<string, unknown> = pipelineEvent) {
  const event = base() as LooseRecord;
  mutate(event);
  return parseCanonicalEvent(event);
}

// ---------- valid ----------

test("every canonical demo fixture parses", () => {
  for (const fixture of CANONICAL_DEMO_EVENTS) {
    const result = parseCanonicalEvent(structuredClone(fixture));
    assert.ok(result.success, `${fixture.id}: ${result.success ? "" : formatValidationIssues(result.issues)}`);
  }
});

test("a minimal pipeline event with unknown amount, location, and dates parses and keeps them null", () => {
  const result = parseCanonicalEvent(pipelineEvent());
  assert.ok(result.success, result.success ? "" : formatValidationIssues(result.issues));
  assert.equal(result.event.amount, null);
  assert.equal(result.event.location, null);
  assert.equal(result.event.occurredAt, null);
  assert.equal(result.event.analysis, null);
  assert.equal(result.event.schemaVersion, CANONICAL_EVENT_SCHEMA_VERSION);
});

test("a location without coordinates and an undisclosed amount stay unknown", () => {
  const result = withChange((event) => {
    event.location = { label: "Germany", country: "DE", region: null, city: null, market: null, coordinates: null };
    event.amount = { kind: "undisclosed", value: null, currency: null, estimateSource: null };
  });
  assert.ok(result.success, result.success ? "" : formatValidationIssues(result.issues));
  assert.equal(result.event.location?.coordinates, null);
  assert.equal(result.event.amount?.value, null);
  assert.equal(result.event.amount?.currency, null);
});

test("text fields are trimmed", () => {
  const result = withChange((event) => { event.title = "  Padded title  "; });
  assert.ok(result.success);
  assert.equal(result.event.title, "Padded title");
});

test("corroborated and confirmed statuses are accepted when their source minimums are met", () => {
  const corroborated = withChange((event) => {
    event.evidenceStatus = "corroborated";
    event.sources.push({ ...event.sources[0], id: "src-2", sourceType: "news_media", publisher: "Example Times", url: "https://news.example.org/a" });
    event.claims = [{ id: "c1", subject: "participants", statement: "Example Co raised a seed round.", attribution: "source", supportingSourceIds: ["src-1", "src-2"], contradictingSourceIds: [] }];
  });
  assert.ok(corroborated.success, corroborated.success ? "" : formatValidationIssues(corroborated.issues));
});

// ---------- incomplete ----------

test("omitting a nullable field is rejected: unknowns must be explicit nulls", () => {
  for (const key of ["amount", "location", "occurredAt", "publishedAt", "analysis"]) {
    expectIssue(withChange((event) => { delete event[key]; }), key);
  }
});

test("omitting required fields is rejected with a path per field", () => {
  const result = parseCanonicalEvent({ schemaVersion: 1 });
  assert.equal(result.success, false);
  if (result.success) return;
  const paths = new Set(result.issues.map((issue) => issue.path));
  for (const key of ["id", "origin", "eventType", "title", "summary", "entities", "detectedAt", "evidenceStatus", "confidence", "sources", "claims", "firstSeenAt", "expiresAt", "dedupeKey"]) {
    assert.ok(paths.has(key), `missing issue for ${key}`);
  }
});

test("non-object input is rejected", () => {
  for (const input of [null, undefined, "event", 42, []]) {
    assert.equal(parseCanonicalEvent(input).success, false);
  }
});

test("empty entity and source lists are rejected", () => {
  expectIssue(withChange((event) => { event.entities = []; }), "entities", "at least one entity");
  expectIssue(withChange((event) => { event.sources = []; }), "sources", "at least one source");
});

// ---------- invalid / malformed ----------

test("malformed JSON returns an issue instead of throwing", () => {
  const result = parseCanonicalEventJson("{\"schemaVersion\": 1, ");
  expectIssue(result, "", "malformed JSON");
  assert.ok(parseCanonicalEventJson(JSON.stringify(pipelineEvent())).success);
});

test("unsupported schema versions and unknown keys are rejected", () => {
  expectIssue(withChange((event) => { event.schemaVersion = 2; }), "schemaVersion", "unsupported schemaVersion");
  expectIssue(withChange((event) => { event.marketCap = "$1B"; }), "", /marketCap/);
  expectIssue(withChange((event) => { event.entities[0].ticker = "EXM"; }), "entities.0", /ticker/);
});

test("enums reject values outside the taxonomy", () => {
  expectIssue(withChange((event) => { event.eventType = "ipo_rumour"; }), "eventType");
  expectIssue(withChange((event) => { event.evidenceStatus = "verified"; }), "evidenceStatus");
  expectIssue(withChange((event) => { event.entities[0].role = "ceo"; }), "entities.0.role");
  expectIssue(withChange((event) => { event.sources[0].sourceType = "blog"; }), "sources.0.sourceType");
});

test("amount semantics are enforced", () => {
  const amount = (value: unknown) => withChange((event) => { event.amount = value; });
  expectIssue(amount({ kind: "disclosed", value: null, currency: "USD", estimateSource: null }), "amount.value", "required");
  expectIssue(amount({ kind: "disclosed", value: 5_000_000, currency: null, estimateSource: null }), "amount.currency", "required");
  expectIssue(amount({ kind: "disclosed", value: 5_000_000, currency: "usd", estimateSource: null }), "amount.currency", "ISO 4217");
  expectIssue(amount({ kind: "disclosed", value: 5_000_000, currency: "US$", estimateSource: null }), "amount.currency");
  expectIssue(amount({ kind: "disclosed", value: 5_000_000, currency: "ZZZ", estimateSource: null }), "amount.currency", "recognized ISO 4217");
  assert.ok(amount({ kind: "disclosed", value: 5_000_000, currency: "EUR", estimateSource: null }).success);
  expectIssue(amount({ kind: "disclosed", value: -1, currency: "USD", estimateSource: null }), "amount.value", "greater than zero");
  expectIssue(amount({ kind: "disclosed", value: 0, currency: "USD", estimateSource: null }), "amount.value");
  expectIssue(amount({ kind: "disclosed", value: "$5M", currency: "USD", estimateSource: null }), "amount.value");
  expectIssue(amount({ kind: "disclosed", value: Number.POSITIVE_INFINITY, currency: "USD", estimateSource: null }), "amount.value");
  expectIssue(amount({ kind: "estimated", value: 5_000_000, currency: "USD", estimateSource: null }), "amount.estimateSource", "required");
  expectIssue(amount({ kind: "disclosed", value: 5_000_000, currency: "USD", estimateSource: "model" }), "amount.estimateSource", "must be null");
  expectIssue(amount({ kind: "undisclosed", value: 5_000_000, currency: "USD", estimateSource: null }), "amount.value", "undisclosed");
  assert.ok(amount({ kind: "estimated", value: 5_000_000, currency: "EUR", estimateSource: "model" }).success);
});

test("geography is validated and an empty place is rejected", () => {
  const loc = (value: Record<string, unknown>) => withChange((event) => {
    event.location = { label: "Somewhere", country: null, region: null, city: null, market: null, coordinates: null, ...value };
  });
  expectIssue(loc({}), "location", "location: null");
  expectIssue(loc({ country: "USA" }), "location.country", "ISO 3166-1");
  expectIssue(loc({ country: "US", coordinates: { latitude: 91, longitude: 0, precision: "city", provenance: "geocoded" } }), "location.coordinates.latitude");
  expectIssue(loc({ country: "US", coordinates: { latitude: 0, longitude: -181, precision: "city", provenance: "geocoded" } }), "location.coordinates.longitude");
  expectIssue(loc({ country: "US", coordinates: { latitude: 0, longitude: 0, precision: "city" } }), "location.coordinates.provenance");
});

test("timestamps must be ISO 8601 with a timezone and in a coherent order", () => {
  expectIssue(withChange((event) => { event.detectedAt = "2026-12-02 11:59"; }), "detectedAt", "ISO 8601");
  expectIssue(withChange((event) => { event.detectedAt = "2026-12-02T11:59:30"; }), "detectedAt", "timezone");
  expectIssue(withChange((event) => { event.detectedAt = 1764676770000; }), "detectedAt");
  expectIssue(withChange((event) => { event.expiresAt = event.firstSeenAt; }), "expiresAt", "after firstSeenAt");
  expectIssue(withChange((event) => { event.expiresAt = "2026-12-02T12:05:00Z"; }), "expiresAt", "60 seconds");
  expectIssue(withChange((event) => { event.firstSeenAt = "2026-12-02T11:00:00Z"; event.expiresAt = "2026-12-02T11:01:00Z"; }), "firstSeenAt", "detectedAt");
  expectIssue(withChange((event) => { event.publishedAt = "2026-12-02T11:59:45Z"; }), "publishedAt", "detectedAt");
  expectIssue(withChange((event) => { event.sources[0].publishedAt = "2026-12-02T11:59:45Z"; }), "sources.0.publishedAt", "retrievedAt");
});

test("confidence must be a 0–1 score with a rationale", () => {
  expectIssue(withChange((event) => { event.confidence = { score: 94, rationale: "x" }; }), "confidence.score");
  expectIssue(withChange((event) => { event.confidence = { score: 0.5, rationale: "   " }; }), "confidence.rationale", "empty");
  expectIssue(withChange((event) => { event.confidence = 0.5; }), "confidence");
});

test("sources need real http(s) URLs unless they are fixtures", () => {
  expectIssue(withChange((event) => { event.sources[0].url = null; }), "sources.0.url", "required");
  expectIssue(withChange((event) => { event.sources[0].url = "javascript:alert(1)"; }), "sources.0.url", "http");
  expectIssue(withChange((event) => { event.sources[0].url = "example.com/news"; }), "sources.0.url");
  expectIssue(withChange((event) => { event.sources[0].contentHash = "abc"; }), "sources.0.contentHash", "SHA-256");
  expectIssue(withChange((event) => { event.sources.push({ ...event.sources[0] }); }), "sources.1.id", "duplicate");
});

test("claims must reference known sources and cannot both support and contradict", () => {
  const claim = { id: "c1", subject: "amount", statement: "The round was $5M.", attribution: "model", supportingSourceIds: ["src-1"], contradictingSourceIds: [] };
  expectIssue(withChange((event) => { event.claims = [{ ...claim, supportingSourceIds: [] }]; }), "claims.0.supportingSourceIds", "at least one supporting source");
  expectIssue(withChange((event) => { event.claims = [{ ...claim, supportingSourceIds: ["src-9"] }]; }), "claims.0.supportingSourceIds.0", "unknown source");
  expectIssue(withChange((event) => { event.claims = [{ ...claim, contradictingSourceIds: ["src-1"] }]; }), "claims.0", "both support and contradict");
  expectIssue(withChange((event) => { event.claims = [claim, claim]; }), "claims.1.id", "duplicate");
});

test("entities need a primary role for the event type and no duplicates", () => {
  expectIssue(withChange((event) => { event.entities = [{ entityId: null, name: "Fund", role: "investor" }]; }), "entities", "\"issuer\"");
  expectIssue(withChange((event) => { event.entities.push({ entityId: null, name: "example co", role: "issuer" }); }), "entities.1", "duplicate");
});

test("evidence status minimums prevent weak sources from looking confirmed", () => {
  const social = { id: "src-1", sourceType: "social", url: "https://social.example/post/1", publisher: "Some account", author: "@someone", publishedAt: null, retrievedAt: "2026-12-02T11:59:30Z", excerpt: null, contentHash: null };
  expectIssue(withChange((event) => { event.sources = [social]; }), "evidenceStatus", "primary source");
  expectIssue(withChange((event) => { event.sources = [social]; event.evidenceStatus = "reported"; }), "evidenceStatus", "non-social");
  expectIssue(withChange((event) => { event.evidenceStatus = "corroborated"; }), "evidenceStatus", "two distinct publishers");
  assert.ok(withChange((event) => { event.sources = [social]; event.evidenceStatus = "unverified"; }).success);
});

test("demo fixtures and pipeline events cannot be mixed", () => {
  expectIssue(withChange((event) => { event.sources[0].sourceType = "fixture"; event.sources[0].url = null; }), "sources.0.sourceType", "demo_fixture");
  expectIssue(withChange((event) => { event.analysis = { text: "x", basis: "fixture" }; }), "analysis.basis", "demo_fixture");
  expectIssue(withChange((event) => {
    event.location = { label: "X", country: "US", region: null, city: null, market: null, coordinates: { latitude: 0, longitude: 0, precision: "country", provenance: "fixture" } };
  }), "location.coordinates.provenance", "demo_fixture");
  expectIssue(withChange((event) => { event.origin = "demo_fixture"; }), "sources.0.sourceType", "only cite fixture sources");
  expectIssue(withChange((event) => { event.sources[0].url = "https://example.com/real"; }, () => cloneFixture()), "sources.0.url", "fixture");
});

test("text fields reject control characters and overlong values", () => {
  expectIssue(withChange((event) => { event.title = "Bad\u0000title"; }), "title", "control characters");
  expectIssue(withChange((event) => { event.title = "x".repeat(141); }), "title", "at most 140");
  expectIssue(withChange((event) => { event.id = "has spaces"; }), "id");
});

test("formatValidationIssues produces one line per issue", () => {
  const result = withChange((event) => { event.title = ""; event.amount = { kind: "disclosed", value: null, currency: null, estimateSource: null }; });
  assert.equal(result.success, false);
  if (result.success) return;
  const lines = formatValidationIssues(result.issues).split("\n");
  assert.equal(lines.length, result.issues.length);
  assert.ok(lines.some((line) => line.startsWith("title: ")));
});

// ---------- dedupe key ----------

test("deriveDedupeKey is deterministic, order-independent, and case/diacritic-folded", () => {
  const a = deriveDedupeKey({ eventType: "acquisition", occurredAt: "2026-12-01T23:30:00-02:00", entities: [
    { entityId: null, name: "Atlas Group", role: "buyer" }, { entityId: null, name: "Méridian Labs", role: "target" },
  ] });
  const b = deriveDedupeKey({ eventType: "acquisition", occurredAt: "2026-12-02T01:30:00Z", entities: [
    { entityId: null, name: "meridian labs", role: "target" }, { entityId: null, name: "ATLAS GROUP", role: "buyer" },
  ] });
  assert.equal(a, b);
  assert.equal(a, "v1:acquisition:buyer-atlas_group.target-meridian_labs:2026-12-02");
  assert.match(a, DEDUPE_KEY_PATTERN);
  assert.equal(deriveDedupeKey({ eventType: "launch", occurredAt: null, entities: [{ entityId: null, name: "Kinetic Pay", role: "subject" }] }), "v1:launch:subject-kinetic_pay:undated");
});

test("dedupe keys must have the right format and match the event fields", () => {
  expectIssue(withChange((event) => { event.dedupeKey = "Funding Example Co"; }), "dedupeKey");
  expectIssue(withChange((event) => { event.dedupeKey = ""; }), "dedupeKey");
  expectIssue(withChange((event) => { event.dedupeKey = "v1:funding:issuer-some_other_company:undated"; }), "dedupeKey", "deriveDedupeKey");
  assert.ok(parseCanonicalEvent(pipelineEvent()).success, "the correctly derived key remains valid");
});
