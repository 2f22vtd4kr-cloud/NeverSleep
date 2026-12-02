import { z } from "zod";

/**
 * Canonical production event contract, schema version 1.
 *
 * This is the shape every pipeline stage (collectors, extraction, evidence
 * evaluation, publisher, API) must agree on. The prototype UI still renders
 * `ActivityEvent` from `lib/demo-data.ts`; `lib/event-adapter.ts` converts a
 * canonical event into that UI contract.
 *
 * Rules encoded here:
 * - Unknown values are explicit `null`, never omitted and never guessed. Nullable
 *   keys are required so a producer (including a model) must state "unknown".
 * - Objects are strict: unexpected keys are rejected rather than silently dropped.
 * - Evidence status has minimum structural requirements (see `evidenceIssues`).
 * - Demo fixtures are marked with `origin: "demo_fixture"` and may only cite
 *   fixture sources; pipeline events may not use fixture markers.
 */

export const CANONICAL_EVENT_SCHEMA_VERSION = 1 as const;

/** Visible live-window lifetime (see docs/ARCHITECTURE.md §6). Not a retention policy. */
export const LIVE_WINDOW_MS = 60_000;

export const CANONICAL_EVENT_TYPES = [
  "funding", "acquisition", "commercial_deal", "partnership", "launch", "public_market", "other",
] as const;
export type CanonicalEventType = (typeof CANONICAL_EVENT_TYPES)[number];

/**
 * - issuer: raises capital or issues securities.
 * - investor: provides capital in a funding/public-market event.
 * - buyer / seller / target: acquirer, selling party, and acquired company or asset.
 * - partner: party to a partnership or alliance.
 * - customer / supplier: buying and providing side of a commercial deal.
 * - subject: the primary company of an event without a counterparty (e.g. a launch).
 */
export const ENTITY_ROLES = [
  "issuer", "investor", "buyer", "seller", "target", "partner", "customer", "supplier", "subject",
] as const;
export type EntityRole = (typeof ENTITY_ROLES)[number];

/**
 * Roles that may identify an event's primary entity, in priority order.
 * The first matching entity becomes the "company" shown in the UI.
 */
export const PRIMARY_ROLES: Record<CanonicalEventType, readonly EntityRole[]> = {
  funding: ["issuer"],
  acquisition: ["target", "buyer"],
  commercial_deal: ["supplier", "customer", "partner"],
  partnership: ["partner"],
  launch: ["subject"],
  public_market: ["issuer", "subject"],
  other: ["subject", "issuer", "buyer", "supplier", "partner"],
};

/**
 * - disclosed: the value is stated by a source as the transaction value.
 * - estimated: the value is an estimate; `estimateSource` says who estimated it.
 * - undisclosed: a source says terms were not disclosed; value and currency are null.
 * An entirely unknown amount (nothing reported either way) is `amount: null`.
 */
export const AMOUNT_KINDS = ["disclosed", "estimated", "undisclosed"] as const;
export type AmountKind = (typeof AMOUNT_KINDS)[number];

export const ESTIMATE_SOURCES = ["source", "model"] as const;

/**
 * Minimum criteria (structural; Phase 12 adds corroboration rules and source weights):
 * - unverified: at least one source, of any type.
 * - reported: at least one non-social source.
 * - corroborated: at least two sources from distinct publishers.
 * - confirmed: at least one primary source (official company / investor newsroom / regulatory filing).
 */
export const EVIDENCE_STATUSES = ["unverified", "reported", "corroborated", "confirmed"] as const;
export type CanonicalEvidenceStatus = (typeof EVIDENCE_STATUSES)[number];

export const SOURCE_TYPES = [
  "official_company", "investor_newsroom", "regulatory_filing", "news_media", "licensed_feed", "rss", "social", "fixture",
] as const;
export type SourceType = (typeof SOURCE_TYPES)[number];

const PRIMARY_SOURCE_TYPES: readonly SourceType[] = ["official_company", "investor_newsroom", "regulatory_filing"];

export const CLAIM_SUBJECTS = ["event_type", "participants", "amount", "location", "occurred_at", "status", "other"] as const;

export const COORDINATE_PRECISIONS = ["exact", "city", "region", "country"] as const;
export const COORDINATE_PROVENANCES = ["source_stated", "geocoded", "fixture"] as const;

export const EVENT_ORIGINS = ["pipeline", "demo_fixture"] as const;

// ---------- primitives ----------

const CONTROL_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/;

/** Trimmed, non-empty, bounded display text with no control characters. Rendering must still escape it. */
const text = (max: number) =>
  z.string().trim().min(1, "must not be empty").max(max, `must be at most ${max} characters`)
    .refine((value) => !CONTROL_CHARS.test(value), "must not contain control characters");

const identifier = z.string().regex(/^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/, "must be 1–128 characters of letters, digits, '.', '_', ':' or '-'");

const timestamp = z.iso.datetime({ offset: true, error: "must be an ISO 8601 date-time with a timezone (e.g. 2026-12-02T16:00:00Z)" });

// Use the runtime's ICU currency registry rather than accepting any three-letter token.
const ISO_4217_CURRENCY_CODES = new Set(Intl.supportedValuesOf("currency"));
const currencyCode = z.string().refine(
  (code) => ISO_4217_CURRENCY_CODES.has(code),
  "must be a recognized ISO 4217 currency code such as USD",
);

const countryCode = z.string().regex(/^[A-Z]{2}$/, "must be an ISO 3166-1 alpha-2 code such as US");

const httpUrl = z.url({ protocol: /^https?$/, error: "must be an absolute http(s) URL" }).max(2048);

const sha256 = z.string().regex(/^[a-f0-9]{64}$/, "must be a lowercase hex SHA-256 digest");

/** Lowercase segments separated by ':'; produced by `deriveDedupeKey`. */
export const DEDUPE_KEY_PATTERN = /^[a-z0-9_]+(:[a-z0-9_.-]+)+$/;

// ---------- parts ----------

export const entitySchema = z.strictObject({
  /** Canonical entity id once resolved (Phase 14); null while unresolved. */
  entityId: identifier.nullable(),
  name: text(160),
  role: z.enum(ENTITY_ROLES),
});

export const amountSchema = z.strictObject({
  kind: z.enum(AMOUNT_KINDS),
  /** Major currency units (e.g. 120000000 for $120M). Null only when undisclosed. */
  value: z.number().finite().positive("must be greater than zero").nullable(),
  currency: currencyCode.nullable(),
  /** Who produced an estimate. Required for `estimated`, null otherwise. */
  estimateSource: z.enum(ESTIMATE_SOURCES).nullable(),
}).superRefine((amount, ctx) => {
  if (amount.kind === "undisclosed") {
    if (amount.value !== null) ctx.addIssue({ code: "custom", path: ["value"], message: "must be null when the amount is undisclosed" });
    if (amount.currency !== null) ctx.addIssue({ code: "custom", path: ["currency"], message: "must be null when the amount is undisclosed" });
  } else {
    if (amount.value === null) ctx.addIssue({ code: "custom", path: ["value"], message: `is required for a ${amount.kind} amount; use kind "undisclosed" or amount: null when unknown` });
    if (amount.currency === null) ctx.addIssue({ code: "custom", path: ["currency"], message: `is required for a ${amount.kind} amount` });
  }
  if (amount.kind === "estimated" && amount.estimateSource === null) {
    ctx.addIssue({ code: "custom", path: ["estimateSource"], message: "is required for an estimated amount" });
  }
  if (amount.kind !== "estimated" && amount.estimateSource !== null) {
    ctx.addIssue({ code: "custom", path: ["estimateSource"], message: "must be null unless the amount is estimated" });
  }
});

export const coordinatesSchema = z.strictObject({
  latitude: z.number().finite().min(-90).max(90),
  longitude: z.number().finite().min(-180).max(180),
  precision: z.enum(COORDINATE_PRECISIONS),
  provenance: z.enum(COORDINATE_PROVENANCES),
});

export const locationSchema = z.strictObject({
  /** Human-readable place label, e.g. "Berlin, Germany". */
  label: text(120),
  country: countryCode.nullable(),
  region: text(120).nullable(),
  city: text(120).nullable(),
  /** Broader market grouping, e.g. "Europe" or "Asia Pacific". */
  market: text(80).nullable(),
  coordinates: coordinatesSchema.nullable(),
}).refine((location) => location.country !== null || location.region !== null || location.city !== null, {
  message: "needs at least one of country, region, or city; use location: null when the place is unknown",
});

export const sourceSchema = z.strictObject({
  id: identifier,
  sourceType: z.enum(SOURCE_TYPES),
  /** Canonical URL. Null only for fixture sources, which must not pretend to be real. */
  url: httpUrl.nullable(),
  publisher: text(160),
  /** Author or account handle when the source attributes one. */
  author: text(160).nullable(),
  publishedAt: timestamp.nullable(),
  retrievedAt: timestamp,
  /** Short excerpt only where the source licence permits it. */
  excerpt: text(500).nullable(),
  contentHash: sha256.nullable(),
}).superRefine((source, ctx) => {
  if (source.sourceType !== "fixture" && source.url === null) {
    ctx.addIssue({ code: "custom", path: ["url"], message: "is required for non-fixture sources" });
  }
  if (source.sourceType === "fixture" && source.url !== null) {
    ctx.addIssue({ code: "custom", path: ["url"], message: "must be null for fixture sources (do not cite real URLs for demo data)" });
  }
});

export const claimSchema = z.strictObject({
  id: identifier,
  subject: z.enum(CLAIM_SUBJECTS),
  statement: text(400),
  /** "source" = stated by the cited sources; "model" = extracted/inferred by a model from them. */
  attribution: z.enum(["source", "model"]),
  supportingSourceIds: z.array(identifier).min(1, "every claim needs at least one supporting source"),
  contradictingSourceIds: z.array(identifier),
});

export const confidenceSchema = z.strictObject({
  /** 0–1. Not a substitute for evidence status. */
  score: z.number().finite().min(0).max(1),
  rationale: text(400),
});

export const analysisSchema = z.strictObject({
  text: text(800),
  basis: z.enum(["model_interpretation", "fixture"]),
});

// ---------- event ----------

const canonicalEventObject = z.strictObject({
  schemaVersion: z.literal(CANONICAL_EVENT_SCHEMA_VERSION, { error: `unsupported schemaVersion; expected ${CANONICAL_EVENT_SCHEMA_VERSION}` }),
  id: identifier,
  origin: z.enum(EVENT_ORIGINS),
  eventType: z.enum(CANONICAL_EVENT_TYPES),
  title: text(140),
  summary: text(600),
  entities: z.array(entitySchema).min(1, "at least one entity is required").max(50),
  amount: amountSchema.nullable(),
  location: locationSchema.nullable(),
  /** When the underlying event happened, if known. */
  occurredAt: timestamp.nullable(),
  /** Earliest publication time among sources, if known. */
  publishedAt: timestamp.nullable(),
  /** When the pipeline first detected a signal for this event. */
  detectedAt: timestamp,
  evidenceStatus: z.enum(EVIDENCE_STATUSES),
  confidence: confidenceSchema,
  sources: z.array(sourceSchema).min(1, "at least one source is required").max(50),
  claims: z.array(claimSchema).max(100),
  analysis: analysisSchema.nullable(),
  /** Start of the live presentation window. */
  firstSeenAt: timestamp,
  /** End of the live presentation window; at most LIVE_WINDOW_MS after firstSeenAt. */
  expiresAt: timestamp,
  dedupeKey: z.string().max(240).regex(DEDUPE_KEY_PATTERN, "must be a lowercase ':'-separated key (see deriveDedupeKey)"),
});

type EventShape = z.infer<typeof canonicalEventObject>;
type Issue = { path: (string | number)[]; message: string };

function duplicates<T>(values: readonly T[]): Set<T> {
  const seen = new Set<T>();
  const repeated = new Set<T>();
  for (const value of values) (seen.has(value) ? repeated : seen).add(value);
  return repeated;
}

function evidenceIssues(event: EventShape): Issue[] {
  const { evidenceStatus, sources } = event;
  const at: Issue["path"] = ["evidenceStatus"];
  if (evidenceStatus === "reported" && sources.every((source) => source.sourceType === "social")) {
    return [{ path: at, message: "\"reported\" requires at least one non-social source" }];
  }
  if (evidenceStatus === "corroborated" && new Set(sources.map((source) => source.publisher.toLowerCase())).size < 2) {
    return [{ path: at, message: "\"corroborated\" requires sources from at least two distinct publishers" }];
  }
  if (evidenceStatus === "confirmed" && !sources.some((source) => PRIMARY_SOURCE_TYPES.includes(source.sourceType))) {
    return [{ path: at, message: "\"confirmed\" requires a primary source (official_company, investor_newsroom, or regulatory_filing)" }];
  }
  return [];
}

function crossFieldIssues(event: EventShape): Issue[] {
  const issues: Issue[] = [];

  // Entities: a primary entity for the event type, no duplicate role/name pairs.
  const primaryRoles = PRIMARY_ROLES[event.eventType];
  if (!event.entities.some((entity) => primaryRoles.includes(entity.role))) {
    issues.push({ path: ["entities"], message: `a ${event.eventType} event needs an entity with role ${primaryRoles.map((role) => `"${role}"`).join(" or ")}` });
  }
  const entityKeys = event.entities.map((entity) => `${entity.role}|${entity.name.toLowerCase()}`);
  const repeatedEntities = duplicates(entityKeys);
  entityKeys.forEach((key, index) => {
    if (repeatedEntities.has(key)) issues.push({ path: ["entities", index], message: "duplicate entity with the same name and role" });
  });

  // Sources and claims: unique ids, claim references resolve.
  const sourceIds = event.sources.map((source) => source.id);
  const repeatedSources = duplicates(sourceIds);
  sourceIds.forEach((id, index) => {
    if (repeatedSources.has(id)) issues.push({ path: ["sources", index, "id"], message: `duplicate source id "${id}"` });
  });
  const knownSources = new Set(sourceIds);
  const repeatedClaims = duplicates(event.claims.map((claim) => claim.id));
  event.claims.forEach((claim, index) => {
    if (repeatedClaims.has(claim.id)) issues.push({ path: ["claims", index, "id"], message: `duplicate claim id "${claim.id}"` });
    for (const key of ["supportingSourceIds", "contradictingSourceIds"] as const) {
      claim[key].forEach((id, refIndex) => {
        if (!knownSources.has(id)) issues.push({ path: ["claims", index, key, refIndex], message: `references unknown source id "${id}"` });
      });
    }
    const both = claim.supportingSourceIds.filter((id) => claim.contradictingSourceIds.includes(id));
    if (both.length) issues.push({ path: ["claims", index], message: `source ${both.map((id) => `"${id}"`).join(", ")} cannot both support and contradict a claim` });
  });

  // Timestamps.
  const ms = (value: string) => Date.parse(value);
  const firstSeen = ms(event.firstSeenAt);
  const expires = ms(event.expiresAt);
  if (expires <= firstSeen) {
    issues.push({ path: ["expiresAt"], message: "must be after firstSeenAt" });
  } else if (expires - firstSeen > LIVE_WINDOW_MS) {
    issues.push({ path: ["expiresAt"], message: `must be at most ${LIVE_WINDOW_MS / 1000} seconds after firstSeenAt (live window)` });
  }
  if (firstSeen < ms(event.detectedAt)) issues.push({ path: ["firstSeenAt"], message: "must not be before detectedAt" });
  if (event.publishedAt !== null && ms(event.publishedAt) > ms(event.detectedAt)) {
    issues.push({ path: ["publishedAt"], message: "must not be after detectedAt" });
  }
  event.sources.forEach((source, index) => {
    if (source.publishedAt !== null && ms(source.publishedAt) > ms(source.retrievedAt)) {
      issues.push({ path: ["sources", index, "publishedAt"], message: "must not be after retrievedAt" });
    }
  });

  // The supplied key is part of the contract, not merely a well-shaped hint.
  // It must be reproducible from the event fields used for grouping.
  if (event.dedupeKey !== deriveDedupeKey(event)) {
    issues.push({ path: ["dedupeKey"], message: "must match deriveDedupeKey(event)" });
  }

  // Evidence minimums.
  issues.push(...evidenceIssues(event));

  // Demo/live separation.
  const fixtureSources = event.sources.map((source, index) => ({ index, fixture: source.sourceType === "fixture" }));
  if (event.origin === "pipeline") {
    for (const { index, fixture } of fixtureSources) {
      if (fixture) issues.push({ path: ["sources", index, "sourceType"], message: "fixture sources are only allowed when origin is \"demo_fixture\"" });
    }
    if (event.location?.coordinates?.provenance === "fixture") {
      issues.push({ path: ["location", "coordinates", "provenance"], message: "fixture coordinates are only allowed when origin is \"demo_fixture\"" });
    }
    if (event.analysis?.basis === "fixture") {
      issues.push({ path: ["analysis", "basis"], message: "fixture analysis is only allowed when origin is \"demo_fixture\"" });
    }
  } else {
    for (const { index, fixture } of fixtureSources) {
      if (!fixture) issues.push({ path: ["sources", index, "sourceType"], message: "demo fixtures may only cite fixture sources" });
    }
  }

  return issues;
}

export const canonicalEventSchema = canonicalEventObject.superRefine((event, ctx) => {
  for (const issue of crossFieldIssues(event)) ctx.addIssue({ code: "custom", ...issue });
});

export type CanonicalEvent = z.infer<typeof canonicalEventSchema>;
export type CanonicalEntity = z.infer<typeof entitySchema>;
export type CanonicalAmount = z.infer<typeof amountSchema>;
export type CanonicalLocation = z.infer<typeof locationSchema>;
export type CanonicalSource = z.infer<typeof sourceSchema>;
export type CanonicalClaim = z.infer<typeof claimSchema>;

// ---------- parsing ----------

export interface EventValidationIssue {
  /** Dotted path to the offending field, e.g. "amount.currency" or "sources.0.url"; "" for the whole record. */
  path: string;
  message: string;
}

export type EventParseResult =
  | { success: true; event: CanonicalEvent }
  | { success: false; issues: EventValidationIssue[] };

function toIssues(error: z.ZodError): EventValidationIssue[] {
  return error.issues.map((issue) => ({ path: issue.path.map(String).join("."), message: issue.message }));
}

/** Validate an untrusted value (e.g. parsed model or API output) against the canonical schema. Never throws. */
export function parseCanonicalEvent(input: unknown): EventParseResult {
  const result = canonicalEventSchema.safeParse(input);
  return result.success ? { success: true, event: result.data } : { success: false, issues: toIssues(result.error) };
}

/** Validate raw JSON text, reporting malformed JSON as a validation issue instead of throwing. */
export function parseCanonicalEventJson(json: string): EventParseResult {
  let value: unknown;
  try {
    value = JSON.parse(json);
  } catch (error) {
    return { success: false, issues: [{ path: "", message: `malformed JSON: ${error instanceof Error ? error.message : String(error)}` }] };
  }
  return parseCanonicalEvent(value);
}

/** One line per issue, suitable for logs and error responses. */
export function formatValidationIssues(issues: readonly EventValidationIssue[]): string {
  return issues.map((issue) => `${issue.path || "(event)"}: ${issue.message}`).join("\n");
}

// ---------- deduplication ----------

function slug(value: string): string {
  return value.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "") || "unnamed";
}

/**
 * Deterministic grouping key for reports about one underlying event:
 * `v1:<eventType>:<sorted role=name pairs>:<occurred UTC date | undated>`.
 * Entity names are case/diacritic-folded so differently formatted reports collide.
 * Alias resolution (Phase 14) and fuzzy matching (Phase 8) can refine this; the
 * schema only requires the key's format.
 */
export function deriveDedupeKey(input: Pick<CanonicalEvent, "eventType" | "entities" | "occurredAt">): string {
  const parties = [...new Set(input.entities.map((entity) => `${entity.role}-${slug(entity.name)}`))].sort().join(".");
  const date = input.occurredAt ? new Date(input.occurredAt).toISOString().slice(0, 10) : "undated";
  return `v${CANONICAL_EVENT_SCHEMA_VERSION}:${input.eventType}:${parties}:${date}`;
}
