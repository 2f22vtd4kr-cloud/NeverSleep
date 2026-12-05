import {
  CANONICAL_EVENT_SCHEMA_VERSION,
  LIVE_WINDOW_MS,
  PRIMARY_ROLES,
  deriveDedupeKey,
  parseCanonicalEvent,
  type CanonicalAmount,
  type CanonicalClaim,
  type CanonicalEntity,
  type CanonicalEvent,
  type CanonicalEvidenceStatus,
  type CanonicalLocation,
  type CanonicalSource,
  type SourceType,
} from "../../event-schema.ts";
import type { ExtractedEvent } from "./extract.ts";
import { sha256, type SourceItem } from "./sources.ts";

/**
 * Legitimacy verification. The model proposes; this module decides. A candidate
 * becomes a queued event only if:
 * - every kept entity name is literally present in the cited source text,
 * - a disclosed amount matches a figure stated in the cited text,
 * - at least one cited source is fresh (within FRESHNESS_MS),
 * - at least one cited source is non-social (social alone never publishes),
 * - it has plausible coordinates for the map, and
 * - the assembled record passes the canonical schema, including evidence minimums.
 */

export const FRESHNESS_MS = 72 * 3_600_000;
const PRIMARY_SOURCE_TYPES: readonly SourceType[] = ["official_company", "investor_newsroom", "regulatory_filing"];

export type RejectReason =
  | "no_items" | "ungrounded_primary_entity" | "stale" | "social_only" | "no_location" | "low_confidence" | "schema_invalid";

export interface QueuePayload {
  event: CanonicalEvent;
  modelConfidence: number;
}

export type VerifyResult =
  | { ok: true; groupKey: string; payload: QueuePayload; amountDowngraded: boolean; droppedEntities: string[] }
  | { ok: false; reason: RejectReason; detail?: string };

// ---------- grounding helpers ----------

const LEGAL_SUFFIX = /[,.]?\s+(inc|inc\.|incorporated|corp|corp\.|corporation|co|co\.|company|ltd|ltd\.|limited|llc|l\.l\.c\.|plc|gmbh|ag|sa|s\.a\.|nv|n\.v\.|bv|b\.v\.|oy|ab|as|spa|s\.p\.a\.|pte|pty|holdings?|group)$/i;

export function cleanName(name: string): string {
  let current = name.trim().replace(/\s+/g, " ");
  for (let i = 0; i < 3; i += 1) {
    const next = current.replace(LEGAL_SUFFIX, "").trim();
    if (next === current || !next) break;
    current = next;
  }
  return current;
}

const fold = (value: string) => value.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[’']/g, "'");

export function isGrounded(name: string, text: string): boolean {
  const haystack = fold(text);
  const needle = fold(cleanName(name));
  if (needle.length < 2) return false;
  if (haystack.includes(needle)) return true;
  const tokens = needle.split(/[^a-z0-9]+/).filter((token) => token.length >= 3);
  return tokens.length > 0 && tokens.every((token) => new RegExp(`\\b${token.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`).test(haystack));
}

const MULTIPLIERS: Record<string, number> = {
  k: 1e3, thousand: 1e3, m: 1e6, mm: 1e6, mn: 1e6, million: 1e6, b: 1e9, bn: 1e9, billion: 1e9, t: 1e12, trillion: 1e12,
};

/** Every money-like figure stated in text, in major units. */
export function statedAmounts(text: string): number[] {
  const out: number[] = [];
  const pattern = /(?:[$€£¥₹]|\b(?:usd|eur|gbp|cad|aud|inr|jpy|chf|sek|cny|rmb)\s?)\s?(\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?)\s?(k|thousand|mm|mn|m|million|bn|b|billion|t|trillion)?\b|(\d+(?:\.\d+)?)\s?(million|billion|mn|bn)\b/gi;
  for (const match of text.matchAll(pattern)) {
    const digits = (match[1] ?? match[3] ?? "").replace(/,/g, "");
    const unit = (match[2] ?? match[4] ?? "").toLowerCase();
    const value = Number(digits) * (unit ? MULTIPLIERS[unit] ?? 1 : 1);
    if (Number.isFinite(value) && value > 0) out.push(value);
  }
  return out;
}

const CURRENCIES = new Set(Intl.supportedValuesOf("currency"));
const REGION_NAMES = new Intl.DisplayNames(["en"], { type: "region" });

function countryName(code: string): string | null {
  try {
    const name = REGION_NAMES.of(code);
    return name && name !== code ? name : null;
  } catch {
    return null;
  }
}

const clip = (value: string | null | undefined, max: number) => {
  const cleaned = (value ?? "").replace(/[\u0000-\u001F\u007F]/g, " ").replace(/\s+/g, " ").trim();
  return cleaned ? (cleaned.length > max ? `${cleaned.slice(0, max - 1).trimEnd()}…` : cleaned) : null;
};

// ---------- assembly ----------

export function toSource(item: SourceItem, retrievedAt: Date): CanonicalSource {
  const published = item.publishedAt && Date.parse(item.publishedAt) <= retrievedAt.getTime() ? item.publishedAt : item.publishedAt ? retrievedAt.toISOString() : null;
  return {
    id: `src-${sha256(item.url).slice(0, 16)}`,
    sourceType: item.sourceType,
    url: item.url,
    publisher: clip(item.publisher, 160) ?? "Unknown publisher",
    author: clip(item.author, 160),
    publishedAt: published,
    retrievedAt: retrievedAt.toISOString(),
    excerpt: null,
    contentHash: sha256(`${item.title}\n${item.description}`),
  };
}

export function evidenceFor(sources: readonly CanonicalSource[]): CanonicalEvidenceStatus {
  if (sources.some((source) => PRIMARY_SOURCE_TYPES.includes(source.sourceType))) return "confirmed";
  const nonSocial = sources.filter((source) => source.sourceType !== "social");
  if (new Set(nonSocial.map((source) => source.publisher.toLowerCase())).size >= 2) return "corroborated";
  if (nonSocial.length) return "reported";
  return "unverified";
}

const EVIDENCE_BASE: Record<CanonicalEvidenceStatus, number> = { unverified: 0.3, reported: 0.55, corroborated: 0.72, confirmed: 0.82 };

function confidenceFor(status: CanonicalEvidenceStatus, sources: readonly CanonicalSource[], modelConfidence: number) {
  const publishers = new Set(sources.map((source) => source.publisher.toLowerCase())).size;
  const score = Math.min(0.97, EVIDENCE_BASE[status] + 0.12 * Math.max(0, Math.min(1, modelConfidence)) + 0.03 * Math.min(publishers - 1, 3));
  const kinds = [...new Set(sources.map((source) => source.sourceType.replace(/_/g, " ")))].join(", ");
  return {
    score: Math.round(score * 100) / 100,
    rationale: `${status[0].toUpperCase()}${status.slice(1)} by ${publishers} publisher${publishers === 1 ? "" : "s"} (${kinds}); entities and figures checked against source text.`,
  };
}

function primaryName(eventType: CanonicalEvent["eventType"], entities: readonly CanonicalEntity[]): string | null {
  for (const role of PRIMARY_ROLES[eventType]) {
    const entity = entities.find((candidate) => candidate.role === role);
    if (entity) return entity.name;
  }
  return null;
}

/** Stable grouping key across runs and outlets: event type + primary company. Investors and dates vary between reports. */
export function groupKeyFor(eventType: string, primary: string): string {
  // "Modexus" and "Modexus Solutions" are the same company in two outlets' wording: key on the
  // leading distinctive token (two tokens when the first is short or generic).
  const tokens = fold(cleanName(primary)).split(/[^a-z0-9]+/).filter(Boolean);
  const generic = new Set(["the", "new", "global", "first", "american", "national", "united", "international"]);
  const head = tokens.length > 1 && (tokens[0].length < 4 || generic.has(tokens[0])) ? tokens.slice(0, 2) : tokens.slice(0, 1);
  return `g1:${eventType}:${head.join("_") || "unnamed"}`;
}

interface Parts {
  eventType: CanonicalEvent["eventType"];
  title: string;
  summary: string;
  entities: CanonicalEntity[];
  amount: CanonicalAmount | null;
  amountSourceIds: string[];
  location: CanonicalLocation;
  analysis: string | null;
  sources: CanonicalSource[];
  modelConfidence: number;
  detectedAt: Date;
}

function assemble(parts: Parts): CanonicalEvent {
  const status = evidenceFor(parts.sources);
  const primary = primaryName(parts.eventType, parts.entities) ?? parts.entities[0].name;
  const sourceIds = parts.sources.map((source) => source.id);
  const claims: CanonicalClaim[] = [
    {
      id: "claim-type", subject: "event_type", attribution: "model",
      statement: `${primary}: ${parts.eventType.replace("_", " ")} event, classified from the cited reports.`,
      supportingSourceIds: sourceIds, contradictingSourceIds: [],
    },
    {
      id: "claim-parties", subject: "participants", attribution: "source",
      statement: clip(`Named parties: ${parts.entities.map((entity) => `${entity.name} (${entity.role})`).join(", ")}.`, 400)!,
      supportingSourceIds: sourceIds, contradictingSourceIds: [],
    },
  ];
  if (parts.amount?.kind === "disclosed" && parts.amountSourceIds.length) {
    claims.push({
      id: "claim-amount", subject: "amount", attribution: "source",
      statement: `Stated value: ${parts.amount.currency} ${parts.amount.value!.toLocaleString("en-US")}.`,
      supportingSourceIds: parts.amountSourceIds, contradictingSourceIds: [],
    });
  }
  claims.push({
    id: "claim-location", subject: "location", attribution: "model",
    statement: `Headquarters of ${primary} placed at ${parts.location.label} by the model, not by the sources.`,
    supportingSourceIds: [sourceIds[0]], contradictingSourceIds: [],
  });

  const publishedTimes = parts.sources.map((source) => source.publishedAt).filter((value): value is string => !!value).map(Date.parse);
  const detectedAt = parts.detectedAt.toISOString();
  const earliest = publishedTimes.length ? new Date(Math.min(...publishedTimes, parts.detectedAt.getTime())).toISOString() : null;
  const base = {
    schemaVersion: CANONICAL_EVENT_SCHEMA_VERSION,
    origin: "pipeline" as const,
    eventType: parts.eventType,
    title: parts.title,
    summary: parts.summary,
    entities: parts.entities,
    amount: parts.amount,
    location: parts.location,
    occurredAt: null,
    publishedAt: earliest,
    detectedAt,
    evidenceStatus: status,
    confidence: confidenceFor(status, parts.sources, parts.modelConfidence),
    sources: parts.sources,
    claims,
    analysis: parts.analysis ? { text: parts.analysis, basis: "model_interpretation" as const } : null,
    // Placeholder window; the publisher sets the real one when the event goes live.
    firstSeenAt: detectedAt,
    expiresAt: new Date(parts.detectedAt.getTime() + LIVE_WINDOW_MS).toISOString(),
  };
  const dedupeKey = deriveDedupeKey(base);
  return { ...base, id: `evt-${sha256(dedupeKey).slice(0, 20)}`, dedupeKey };
}

function validate(event: CanonicalEvent): VerifyResult | null {
  const parsed = parseCanonicalEvent(event);
  return parsed.success ? null : { ok: false, reason: "schema_invalid", detail: parsed.issues.slice(0, 4).map((issue) => `${issue.path}: ${issue.message}`).join("; ") };
}

export function verifyCandidate(candidate: ExtractedEvent, batch: readonly SourceItem[], now: Date): VerifyResult {
  const items = [...new Set(candidate.itemIndexes)].filter((index) => Number.isInteger(index) && index >= 0 && index < batch.length).map((index) => batch[index]);
  if (!items.length) return { ok: false, reason: "no_items" };
  if (candidate.confidence < 0.5) return { ok: false, reason: "low_confidence", detail: String(candidate.confidence) };

  if (!items.some((item) => item.publishedAt === null || now.getTime() - Date.parse(item.publishedAt) <= FRESHNESS_MS)) {
    return { ok: false, reason: "stale" };
  }
  if (items.every((item) => item.sourceType === "social")) return { ok: false, reason: "social_only" };

  const text = items.map((item) => `${item.title} ${item.description}`).join("\n");
  const droppedEntities: string[] = [];
  const seenEntities = new Set<string>();
  const entities: CanonicalEntity[] = [];
  for (const entity of candidate.entities) {
    const name = clip(cleanName(entity.name), 160);
    if (!name || !isGrounded(name, text)) { droppedEntities.push(entity.name); continue; }
    const key = `${entity.role}|${fold(name)}`;
    if (seenEntities.has(key)) continue;
    seenEntities.add(key);
    entities.push({ entityId: null, name, role: entity.role });
  }
  const primary = primaryName(candidate.eventType, entities);
  if (!primary) return { ok: false, reason: "ungrounded_primary_entity", detail: candidate.entities.map((entity) => entity.name).join(", ") };

  const sources = items.map((item) => toSource(item, now));

  let amount: CanonicalAmount | null = null;
  let amountSourceIds: string[] = [];
  let amountDowngraded = false;
  if (candidate.amountKind === "disclosed") {
    const value = candidate.amountValue;
    const currency = candidate.amountCurrency?.toUpperCase() ?? null;
    if (value && value > 0 && currency && CURRENCIES.has(currency)) {
      amountSourceIds = items
        .filter((item) => statedAmounts(`${item.title} ${item.description}`).some((stated) => Math.abs(stated - value) / value < 0.01))
        .map((item) => toSource(item, now).id);
    }
    if (amountSourceIds.length) amount = { kind: "disclosed", value: value!, currency, estimateSource: null };
    else amountDowngraded = true;
  } else if (candidate.amountKind === "undisclosed" && /not (been )?disclosed|undisclosed|terms were not/i.test(text)) {
    amount = { kind: "undisclosed", value: null, currency: null, estimateSource: null };
  }

  const hq = candidate.headquarters;
  const code = hq.countryCode?.toUpperCase() ?? null;
  const country = code && /^[A-Z]{2}$/.test(code) ? countryName(code) : null;
  const { latitude, longitude } = hq;
  if (latitude === null || longitude === null || Math.abs(latitude) > 90 || Math.abs(longitude) > 180 || (latitude === 0 && longitude === 0) || (!country && !hq.city)) {
    return { ok: false, reason: "no_location", detail: JSON.stringify(hq) };
  }
  const city = clip(hq.city, 120);
  const location: CanonicalLocation = {
    label: clip([city, country].filter(Boolean).join(", "), 120)!,
    country: country ? code : null,
    region: clip(hq.region, 120),
    city,
    market: clip(hq.market, 80) ?? country,
    coordinates: { latitude, longitude, precision: city ? "city" : "country", provenance: "geocoded" },
  };

  const title = clip(candidate.title, 140) ?? clip(items[0].title, 140)!;
  const summary = clip(candidate.summary, 600) ?? title;
  const event = assemble({
    eventType: candidate.eventType, title, summary, entities, amount, amountSourceIds, location,
    analysis: clip(candidate.analysis, 800), sources, modelConfidence: candidate.confidence, detectedAt: now,
  });
  const invalid = validate(event);
  if (invalid) return invalid;
  return { ok: true, groupKey: groupKeyFor(event.eventType, primary), payload: { event, modelConfidence: candidate.confidence }, amountDowngraded, droppedEntities };
}

/** Fold a newly verified report into an already queued event: union sources and parties, upgrade evidence. */
export function mergePayloads(existing: QueuePayload, incoming: QueuePayload): QueuePayload {
  const a = existing.event;
  const b = incoming.event;
  const sources = [...a.sources];
  for (const source of b.sources) if (!sources.some((known) => known.url === source.url)) sources.push(source);
  const entities = [...a.entities];
  for (const entity of b.entities) {
    if (!entities.some((known) => known.role === entity.role && fold(known.name) === fold(entity.name))) entities.push(entity);
  }
  const amount = a.amount?.kind === "disclosed" ? a.amount : b.amount ?? a.amount;
  const amountSourceIds = amount?.kind === "disclosed"
    ? [...new Set([...a.claims, ...b.claims].filter((claim) => claim.subject === "amount").flatMap((claim) => claim.supportingSourceIds))]
    : [];
  const modelConfidence = Math.max(existing.modelConfidence, incoming.modelConfidence);
  const event = assemble({
    eventType: a.eventType, title: a.title, summary: a.summary, entities: entities.slice(0, 50), amount, amountSourceIds,
    location: a.location!, analysis: a.analysis?.text ?? b.analysis?.text ?? null, sources: sources.slice(0, 50), modelConfidence,
    detectedAt: new Date(a.detectedAt),
  });
  return parseCanonicalEvent(event).success ? { event, modelConfidence } : existing;
}

/** Attach a matching SEC 8-K filing (primary evidence) for the primary company, if one was filed. */
export function matchFiling(payload: QueuePayload, filings: readonly SourceItem[], now: Date): QueuePayload {
  const primary = primaryName(payload.event.eventType, payload.event.entities);
  if (!primary) return payload;
  const target = fold(cleanName(primary));
  const filing = filings.find((item) => {
    const filer = /^8-K(?:\/A)?\s+-\s+(.+?)\s+\(\d+\)/.exec(item.title)?.[1];
    return filer ? fold(cleanName(filer)) === target : false;
  });
  if (!filing || payload.event.sources.some((source) => source.url === filing.url)) return payload;
  const extra: QueuePayload = { ...payload, event: { ...payload.event, sources: [toSource(filing, now)], claims: [] } };
  return mergePayloads(payload, extra);
}
