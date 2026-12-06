import { parseCanonicalEvent, type CanonicalEvent, type CanonicalEventType } from "../event-schema.ts";
import { getEventPool, type EventStorePool } from "./postgres-event-store.ts";
import { loadServerConfig } from "./config.ts";
import type { IntelligenceStats, SourceAttribution, InsightEvent } from "../intelligence-stats.ts";

export const INTELLIGENCE_WINDOW_MS = 24 * 60 * 60 * 1000;
const MAX_ROWS = 500;

const THEME_LABELS: Record<CanonicalEventType, string> = {
  funding: "Capital formation",
  acquisition: "Mergers & acquisitions",
  commercial_deal: "Commercial contracts",
  partnership: "Strategic partnerships",
  launch: "Company launches",
  public_market: "Public markets",
  other: "Other economic activity",
};


type QueueRow = { verified_at: Date | string; payload: unknown };
type StatsPool = Pick<EventStorePool, "query">;

function asQueueEvent(payload: unknown): CanonicalEvent | null {
  let value = payload;
  if (typeof value === "string") {
    try { value = JSON.parse(value) as unknown; } catch { return null; }
  }
  if (!value || typeof value !== "object" || !("event" in value)) return null;
  const parsed = parseCanonicalEvent(value.event);
  if (!parsed.success || parsed.event.origin !== "pipeline") return null;
  if (parsed.event.evidenceStatus === "unverified") return null;
  if (parsed.event.sources.some((source) => source.sourceType === "fixture")) return null;
  return parsed.event;
}

function sourceFor(event: CanonicalEvent): SourceAttribution {
  const source = event.sources.find((item) =>
    ["official_company", "investor_newsroom", "regulatory_filing"].includes(item.sourceType) && item.url,
  ) ?? event.sources.find((item) => item.url);
  return source?.url ? { publisher: source.publisher, url: source.url } : null;
}


function insightEvent(event: CanonicalEvent, verifiedAt: string): InsightEvent {
  return { id: event.id, title: event.title, summary: event.summary, companies: [...new Set(event.entities.map((entity) => entity.name))], publishedAt: event.publishedAt, eventType: event.eventType, evidenceStatus: event.evidenceStatus, verifiedAt, source: sourceFor(event) };
}

/** Pure projection over the bounded seven-day research queue; only verified pipeline records count. */
export function buildIntelligenceStats(rows: readonly QueueRow[], now: Date): Omit<IntelligenceStats, "storeStatus"> {
  const startsAt = new Date(now.getTime() - INTELLIGENCE_WINDOW_MS);
  const unique = new Map<string, { event: CanonicalEvent; verifiedAt: string }>();
  for (const row of rows) {
    const timestamp = row.verified_at instanceof Date ? row.verified_at.getTime() : Date.parse(row.verified_at);
    if (!Number.isFinite(timestamp) || timestamp < startsAt.getTime() || timestamp > now.getTime()) continue;
    const event = asQueueEvent(row.payload);
    if (!event) continue;
    const verifiedAt = new Date(timestamp).toISOString();
    const previous = unique.get(event.id);
    if (!previous || Date.parse(verifiedAt) > Date.parse(previous.verifiedAt)) unique.set(event.id, { event, verifiedAt });
  }
  const valid = [...unique.values()].sort((a, b) => Date.parse(b.verifiedAt) - Date.parse(a.verifiedAt));
  const themes = new Map<CanonicalEventType, number>();
  for (const item of valid) themes.set(item.event.eventType, (themes.get(item.event.eventType) ?? 0) + 1);
  const activitySeries = Array.from({ length: 24 }, (_, index) => {
    const start = new Date(startsAt.getTime() + index * 60 * 60 * 1000);
    const end = start.getTime() + 60 * 60 * 1000;
    const categories: Partial<Record<CanonicalEventType, number>> = {};
    for (const item of valid) {
      const verified = Date.parse(item.verifiedAt);
      if (verified >= start.getTime() && verified < end) categories[item.event.eventType] = (categories[item.event.eventType] ?? 0) + 1;
    }
    return { hour: start.toISOString(), total: Object.values(categories).reduce((sum, count) => sum + (count ?? 0), 0), categories };
  });
  const hottest = [...themes.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0];
  const hottestTheme = hottest ? {
    eventType: hottest[0], label: THEME_LABELS[hottest[0]], count: hottest[1],
    sharePercent: Math.round((hottest[1] / valid.length) * 100),
    events: valid.filter(({ event }) => event.eventType === hottest[0]).slice(0, 12)
      .map(({ event, verifiedAt }) => insightEvent(event, verifiedAt)),
  } : null;

  // Never compare raw amounts across currencies. Prefer USD when present; otherwise
  // compare only when every eligible deal uses the same currency.
  const deals = valid.filter(({ event }) =>
    ["funding", "acquisition", "commercial_deal"].includes(event.eventType) &&
    event.amount?.value !== null && event.amount?.value !== undefined &&
    event.amount.currency !== null,
  );
  const usdDeals = deals.filter(({ event }) => event.amount?.currency === "USD");
  const comparableDeals = usdDeals.length ? usdDeals : new Set(deals.map(({ event }) => event.amount?.currency)).size === 1 ? deals : [];
  const largest = [...comparableDeals].sort((a, b) =>
    (b.event.amount?.value ?? 0) - (a.event.amount?.value ?? 0),
  )[0];
  const largestDeal = largest && largest.event.amount ? {
    ...insightEvent(largest.event, largest.verifiedAt),
    amount: largest.event.amount.value as number,
    currency: largest.event.amount.currency as string,
    amountKind: largest.event.amount.kind === "estimated" ? "estimated" as const : "disclosed" as const,
  } : null;

  // "Unusual" is intentionally a measurable rarity signal, not an AI judgement:
  // choose an event from the least frequent event type in this window.
  const rarest = valid.length >= 4 && themes.size >= 2
    ? [...themes.entries()].sort((a, b) => a[1] - b[1] || a[0].localeCompare(b[0]))[0]
    : undefined;
  const rarestType = rarest?.[0];
  const unusual = rarestType ? valid.find(({ event }) => event.eventType === rarestType) : undefined;
  const unusualSignal = unusual && rarestType ? {
    ...insightEvent(unusual.event, unusual.verifiedAt),
    label: `Rarest category · ${THEME_LABELS[rarestType]}`,
  } : null;

  return {
    generatedAt: now.toISOString(),
    window: { startsAt: startsAt.toISOString(), endsAt: now.toISOString(), hours: 24 },
    verifiedEventCount: valid.length,
    activitySeries,
    lastVerifiedAt: valid[0]?.verifiedAt ?? null,
    hottestTheme,
    largestDeal,
    unusualSignal,
    youngestPersonAge: {
      status: "not_collected",
      explanation: "Person ages are not part of the verified event record. We will only show an age for a meaningful financial role when a permitted source explicitly states it and the data model can preserve that provenance.",
    },
  };
}

export async function readIntelligenceStats(options: {
  now?: () => Date;
  pool?: StatsPool;
  env?: Readonly<Record<string, string | undefined>>;
} = {}): Promise<IntelligenceStats> {
  const now = (options.now ?? (() => new Date()))();
  const config = loadServerConfig(options.env);
  if (!config.ok) {
    return { ...buildIntelligenceStats([], now), storeStatus: "unavailable" };
  }
  if (config.config.eventStoreDriver === "none") {
    return { ...buildIntelligenceStats([], now), storeStatus: "not_configured" };
  }
  try {
    const pool = options.pool ?? getEventPool();
    const result = await pool.query<QueueRow>(
      `SELECT verified_at, payload
       FROM research_queue
       WHERE verified_at >= $1 AND verified_at <= $2
         AND status IN ('queued', 'published')
       ORDER BY verified_at DESC
       LIMIT $3`,
      [new Date(now.getTime() - INTELLIGENCE_WINDOW_MS), now, MAX_ROWS],
    );
    return { ...buildIntelligenceStats(result.rows, now), storeStatus: "available" };
  } catch {
    return { ...buildIntelligenceStats([], now), storeStatus: "unavailable" };
  }
}
