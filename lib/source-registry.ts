import { z } from "zod";
import { CANONICAL_EVENT_TYPES, SOURCE_TYPES } from "./event-schema.ts";

/**
 * Source registry contract, version 1 (Phase 6).
 *
 * Describes *where* events may come from and under what terms. It is metadata about
 * a feed or API, not part of an individual event: canonical events still cite their
 * evidence through `sources[]` in `lib/event-schema.ts`. A future adapter records the
 * registry `id` it used in its own provenance; the event schema is not changed here.
 *
 * Rules encoded here (see docs/INGESTION_POLICY.md):
 * - Every entry is disabled unless its terms have been reviewed and dated, its rate
 *   budget is verified from primary documentation, cost/licensing is resolved, a
 *   concrete retention period is set, and it is selected for integration.
 * - Social sources can never confirm an event on their own and must not be enabled
 *   through a scraping access method.
 * - Unknown facts are explicit `null`, never guessed.
 */

export const SOURCE_REGISTRY_VERSION = 1 as const;

/** Registry source types reuse the canonical event source taxonomy, excluding demo fixtures. */
export const REGISTRY_SOURCE_TYPES = SOURCE_TYPES.filter(
  (type): type is Exclude<(typeof SOURCE_TYPES)[number], "fixture"> => type !== "fixture",
);

/** Permitted access methods. There is deliberately no "scrape" or "html" method. */
export const ACCESS_METHODS = ["api", "rss", "atom", "stream", "webhook", "bulk_download", "licensed_feed", "manual_review"] as const;
export type AccessMethod = (typeof ACCESS_METHODS)[number];

export const AUTH_REQUIREMENTS = ["none", "declared_user_agent", "api_key", "oauth", "commercial_contract"] as const;

/**
 * - none: keep only registry-level metadata; no per-item payloads.
 * - metadata_only: canonical URL, title, timestamps, identifiers, hash; no body text.
 * - excerpt: metadata plus a short attributed excerpt (event schema caps it at 500 characters).
 * - full_payload: raw payload may be stored, only where the licence explicitly allows it.
 */
export const RAW_STORAGE_LEVELS = ["none", "metadata_only", "excerpt", "full_payload"] as const;

/**
 * - candidate: researched, not selected.
 * - recommended_initial: proposed for the first integrations; still needs implementation-time checks.
 * - deferred: useful later; blocked on cost, licensing, or complexity.
 * - rejected: not usable under current terms or policy.
 */
export const REGISTRY_STATUSES = ["candidate", "recommended_initial", "deferred", "rejected"] as const;

const CONTROL_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/;
const text = (max: number) =>
  z.string().trim().min(1, "must not be empty").max(max, `must be at most ${max} characters`)
    .refine((value) => !CONTROL_CHARS.test(value), "must not contain control characters");

const httpsUrl = z.url({ protocol: /^https$/, error: "must be an absolute https URL" }).max(2048);
const isoDate = z.iso.date({ error: "must be an ISO 8601 date (YYYY-MM-DD)" });
const positiveInt = z.number().int().positive();

/** Lowercase kebab-case, stable forever once published; never reuse an id for another source. */
export const SOURCE_ID_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;

export const rateLimitSchema = z.strictObject({
  /** Maximum requests per window as published by the operator; null when undocumented. */
  maxRequests: positiveInt.nullable(),
  windowSeconds: positiveInt.nullable(),
  maxConcurrentConnections: positiveInt.nullable(),
  /** True only when the numbers come from the operator's primary documentation. */
  verified: z.boolean(),
  /** Adapter backoff obligations, e.g. "on 429 wait 60 s before reconnecting". */
  notes: text(500),
}).superRefine((limit, ctx) => {
  if ((limit.maxRequests === null) !== (limit.windowSeconds === null)) {
    ctx.addIssue({ code: "custom", path: ["windowSeconds"], message: "maxRequests and windowSeconds must both be set or both be null" });
  }
  if (limit.verified && limit.maxRequests === null && limit.maxConcurrentConnections === null) {
    ctx.addIssue({ code: "custom", path: ["verified"], message: "a verified rate limit must state a request or connection limit" });
  }
});

export const sourceRegistryEntrySchema = z.strictObject({
  id: z.string().regex(SOURCE_ID_PATTERN, "must be lowercase kebab-case such as sec-edgar-filings"),
  displayName: text(120),
  sourceType: z.enum(REGISTRY_SOURCE_TYPES),
  /** Organisation that operates the source. */
  publisher: text(160),
  coverage: z.strictObject({
    /** ISO 3166-1 alpha-2 codes; empty array means global or not country-specific. */
    countries: z.array(z.string().regex(/^[A-Z]{2}$/, "must be an ISO 3166-1 alpha-2 code")),
    description: text(240),
  }),
  eventTypes: z.array(z.enum(CANONICAL_EVENT_TYPES)).min(1),
  accessMethod: z.enum(ACCESS_METHODS),
  documentationUrl: httpsUrl,
  /** Terms, licence, or fair-access policy; null when no terms page could be found (blocks enablement). */
  termsUrl: httpsUrl.nullable(),
  auth: z.enum(AUTH_REQUIREMENTS),
  rateLimit: rateLimitSchema,
  /** Cost/licensing summary; null when unknown. */
  cost: text(300).nullable(),
  attribution: z.strictObject({
    required: z.boolean(),
    /** Display format, e.g. "Source: SEC EDGAR — {formType} filed {publishedAt}". */
    format: text(200),
  }),
  retention: z.strictObject({
    rawStorage: z.enum(RAW_STORAGE_LEVELS),
    /** Maximum days to retain per-item provenance; null means unresolved and blocks enablement. */
    maxDays: positiveInt.nullable(),
    notes: text(400),
  }),
  expectedFreshness: text(200),
  reliabilityNotes: text(600),
  status: z.enum(REGISTRY_STATUSES),
  /** Date a person last checked the terms against primary documentation; null = not reviewed. */
  termsReviewedAt: isoDate.nullable(),
  enabled: z.boolean(),
}).superRefine((entry, ctx) => {
  if (!entry.enabled) return;
  const block = (path: string, message: string) => ctx.addIssue({ code: "custom", path: [path], message });
  if (entry.status !== "recommended_initial") block("enabled", "only recommended_initial sources may be enabled");
  if (entry.termsUrl === null) block("termsUrl", "is required before a source can be enabled");
  if (entry.termsReviewedAt === null) block("termsReviewedAt", "is required before a source can be enabled");
  if (!entry.rateLimit.verified) block("rateLimit", "must be verified before a source can be enabled");
  if (entry.accessMethod === "manual_review") block("accessMethod", "manual_review sources are not collected automatically");
  if (entry.cost === null) block("cost", "cost/licensing must be resolved before a source can be enabled");
  if (entry.retention.maxDays === null) block("retention.maxDays", "a concrete retention period is required before a source can be enabled");
});

export type SourceRegistryEntry = z.infer<typeof sourceRegistryEntrySchema>;

export interface RegistryIssue { path: string; message: string }
export type RegistryParseResult =
  | { ok: true; entries: SourceRegistryEntry[] }
  | { ok: false; issues: RegistryIssue[] };

/** Validates a full registry, including uniqueness of ids. Never throws. */
export function parseSourceRegistry(input: unknown): RegistryParseResult {
  const result = z.array(sourceRegistryEntrySchema).safeParse(input);
  if (!result.success) {
    return { ok: false, issues: result.error.issues.map((issue) => ({ path: issue.path.join("."), message: issue.message })) };
  }
  const seen = new Set<string>();
  const issues: RegistryIssue[] = [];
  result.data.forEach((entry, index) => {
    if (seen.has(entry.id)) issues.push({ path: `${index}.id`, message: `duplicate source id "${entry.id}"` });
    seen.add(entry.id);
  });
  return issues.length ? { ok: false, issues } : { ok: true, entries: result.data };
}

/** The only gate adapters may use: invalid registries fail closed, and only validated enabled entries pass. */
export function isSourceEnabled(registry: RegistryParseResult, id: string): boolean {
  return registry.ok && registry.entries.some((entry) => entry.id === id && entry.enabled);
}
