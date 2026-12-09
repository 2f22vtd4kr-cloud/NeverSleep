import type { ActivityEvent, EventCategory, EvidenceStatus } from "./demo-data";
import {
  PRIMARY_ROLES,
  type CanonicalAmount,
  type CanonicalEntity,
  type CanonicalEvent,
  type CanonicalEventType,
  type CanonicalEvidenceStatus,
  type EntityRole,
} from "./event-schema.ts";

/**
 * Adapter from the canonical event schema (`lib/event-schema.ts`) to the
 * prototype UI contract (`ActivityEvent`). Components keep consuming
 * `ActivityEvent` unchanged.
 *
 * The UI contract has no room for unknown categories or unknown coordinates, so
 * such events are reported as skipped instead of being given invented values.
 */

/** Canonical types the current UI can show. `public_market` and `other` have no UI category yet. */
const CATEGORY_BY_TYPE: Partial<Record<CanonicalEventType, EventCategory>> = {
  funding: "funding",
  acquisition: "acquisition",
  commercial_deal: "deal",
  partnership: "deal",
  launch: "launch",
};

/**
 * The UI has three statuses. "corroborated" maps down to "reported" so the UI
 * never shows a stronger status than the evidence supports.
 */
const EVIDENCE_BY_STATUS: Record<CanonicalEvidenceStatus, EvidenceStatus> = {
  unverified: "unverified",
  reported: "reported",
  corroborated: "reported",
  confirmed: "confirmed",
};

/** Roles shown as the counterparty / capital source, in priority order. */
const COUNTERPARTY_ROLES: Record<CanonicalEventType, readonly EntityRole[]> = {
  funding: ["investor"],
  acquisition: ["buyer", "seller"],
  commercial_deal: ["customer", "partner", "supplier"],
  partnership: ["partner"],
  launch: ["partner", "investor"],
  public_market: ["investor"],
  other: ["investor", "buyer", "customer", "partner", "seller"],
};

/** Display text for values the canonical record does not know. */
export const UNKNOWN_TEXT = {
  amount: "Not reported",
  undisclosedAmount: "Undisclosed",
  counterparty: "Not identified",
  market: "Market unknown",
  analysis: "No analysis available.",
} as const;

export type AdapterSkipReason = "unsupported_event_type" | "missing_coordinates";

export type AdapterResult =
  | { ok: true; event: ActivityEvent }
  | { ok: false; id: string; reason: AdapterSkipReason };

function primaryEntity(event: CanonicalEvent): CanonicalEntity {
  for (const role of PRIMARY_ROLES[event.eventType]) {
    const match = event.entities.find((entity) => entity.role === role);
    if (match) return match;
  }
  // Unreachable for validated events (the schema requires a primary-role entity).
  return event.entities[0];
}

function counterpartyNames(event: CanonicalEvent, primary: CanonicalEntity): string[] {
  for (const role of COUNTERPARTY_ROLES[event.eventType]) {
    const names = event.entities.filter((entity) => entity !== primary && entity.role === role).map((entity) => entity.name);
    if (names.length) return names;
  }
  return [];
}

/** Compact money in a fixed locale so server and client render identically, e.g. "$120M", "€18M". */
export function formatAmount(amount: CanonicalAmount | null): string {
  if (amount === null) return UNKNOWN_TEXT.amount;
  if (amount.kind === "undisclosed" || amount.value === null || amount.currency === null) return UNKNOWN_TEXT.undisclosedAmount;
  const money = new Intl.NumberFormat("en-US", {
    style: "currency", currency: amount.currency, notation: "compact", minimumFractionDigits: 0, maximumFractionDigits: 1,
  }).format(amount.value);
  if (amount.kind === "estimated") return amount.estimateSource === "model" ? `${money} model est.` : `${money} est.`;
  return money;
}

/** Relative age of a live event, e.g. "12s ago", "1m ago". Future timestamps read as "just now". */
export function formatTimeAgo(fromIso: string, now: number): string {
  const seconds = Math.max(0, Math.floor((now - Date.parse(fromIso)) / 1000));
  if (seconds < 1) return "just now";
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  return `${Math.floor(minutes / 60)}h ago`;
}

/** Convert one validated canonical event. `now` (ms) is only used for the relative-time label. */
export function toActivityEvent(event: CanonicalEvent, now: number): AdapterResult {
  const category = CATEGORY_BY_TYPE[event.eventType];
  if (!category) return { ok: false, id: event.id, reason: "unsupported_event_type" };
  const coordinates = event.location?.coordinates;
  if (!event.location || !coordinates) return { ok: false, id: event.id, reason: "missing_coordinates" };

  const primary = primaryEntity(event);
  const counterparties = counterpartyNames(event, primary);

  return {
    ok: true,
    event: {
      id: event.id,
      isDemo: false,
      category,
      title: event.title,
      company: primary.name,
      location: event.location.label,
      market: event.location.market ?? UNKNOWN_TEXT.market,
      value: formatAmount(event.amount),
      timeAgo: formatTimeAgo(event.firstSeenAt, now),
      summary: event.summary,
      insight: event.analysis?.text ?? UNKNOWN_TEXT.analysis,
      investor: counterparties.length ? counterparties.join(", ") : UNKNOWN_TEXT.counterparty,
      confidence: Math.round(event.confidence.score * 100),
      evidenceStatus: EVIDENCE_BY_STATUS[event.evidenceStatus],
      latitude: coordinates.latitude,
      longitude: coordinates.longitude,
      sourceNames: [...new Set(event.sources.map((source) => source.publisher))],
      sourceLinks: event.sources.flatMap((source) => source.url ? [{ publisher: source.publisher, url: source.url }] : []),
      firstSeenAt: event.firstSeenAt,
      expiresAt: event.expiresAt,
    },
  };
}

export interface AdaptedEvents {
  events: ActivityEvent[];
  skipped: { id: string; reason: AdapterSkipReason }[];
}

/** Convert many events, keeping order and reporting which ones the UI cannot show yet. */
export function toActivityEvents(events: readonly CanonicalEvent[], now: number): AdaptedEvents {
  const adapted: AdaptedEvents = { events: [], skipped: [] };
  for (const event of events) {
    const result = toActivityEvent(event, now);
    if (result.ok) adapted.events.push(result.event);
    else adapted.skipped.push({ id: result.id, reason: result.reason });
  }
  return adapted;
}
