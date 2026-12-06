import { LIVE_WINDOW_MS } from "../../event-schema.ts";
import { getEventPool, type EventStorePool } from "../postgres-event-store.ts";
import { publishCanonicalEvent } from "../publisher.ts";
import { extractEvents, researchModelId } from "./extract.ts";
import { fillCoordinates } from "./geocode.ts";
import { collectAll, looksLikeBusinessEvent, sha256, type FeedResult, type SourceItem } from "./sources.ts";
import { matchFiling, mergePayloads, verifyCandidate, type QueuePayload, type RejectReason } from "./verify.ts";

/** Minimum time between research runs. */
export const RESEARCH_INTERVAL_MS = 5 * 60_000;
/** A run still "running" after this is treated as crashed. */
const RUN_STALE_MS = 10 * 60_000;
/** Items per extraction call; sized for Groq on-demand token-per-minute limits. */
const BATCH_SIZE = 24;
/** Extraction calls per run. */
const MAX_BATCHES = 3;

export interface RunSummary {
  runId: number;
  status: "completed" | "failed";
  model: string;
  sourcesPolled: number;
  sourcesFailed: { feedId: string; error: string }[];
  itemsFetched: number;
  itemsNew: number;
  candidates: number;
  verified: number;
  merged: number;
  rejected: Partial<Record<RejectReason, number>>;
  amountsDowngraded: number;
  entitiesDropped: number;
  tokens: { input: number; output: number };
  ms: number;
  error?: string;
}

/** Claim the next research run if none ran recently. Returns the run id, or null when another run owns the slot. */
export async function claimResearchRun(pool: EventStorePool, now: Date, force = false): Promise<number | null> {
  await pool.query(
    "UPDATE research_runs SET status = 'failed', finished_at = $1, detail = detail || '{\"error\":\"stale\"}' WHERE status = 'running' AND started_at < $2",
    [now, new Date(now.getTime() - RUN_STALE_MS)],
  );
  const result = await pool.query<{ id: string }>(
    `INSERT INTO research_runs (started_at, status, model)
     SELECT $1, 'running', $2
     WHERE NOT EXISTS (
       SELECT 1 FROM research_runs
       WHERE status = 'running' OR ($3::boolean = false AND started_at > $4)
     )
     RETURNING id`,
    [now, researchModelId(), force, new Date(now.getTime() - RESEARCH_INTERVAL_MS)],
  );
  return result.rows[0] ? Number(result.rows[0].id) : null;
}

async function unseen(pool: EventStorePool, items: SourceItem[]): Promise<SourceItem[]> {
  if (!items.length) return [];
  const hashes = items.map((item) => sha256(item.url));
  const seen = await pool.query<{ url_hash: string }>("SELECT url_hash FROM research_seen_items WHERE url_hash = ANY($1::text[])", [hashes]);
  const known = new Set(seen.rows.map((row) => row.url_hash));
  const unique = new Map<string, SourceItem>();
  items.forEach((item, index) => { if (!known.has(hashes[index]) && !unique.has(hashes[index])) unique.set(hashes[index], item); });
  return [...unique.values()];
}

async function markSeen(pool: EventStorePool, items: SourceItem[], outcome: string, now: Date) {
  if (!items.length) return;
  await pool.query(
    `INSERT INTO research_seen_items (url_hash, url, publisher, seen_at, outcome)
     SELECT * FROM unnest($1::text[], $2::text[], $3::text[], $4::timestamptz[], $5::text[])
     ON CONFLICT (url_hash) DO NOTHING`,
    [items.map((item) => sha256(item.url)), items.map((item) => item.url), items.map((item) => item.publisher),
      items.map(() => now), items.map(() => outcome)],
  );
}

async function upsertQueued(pool: EventStorePool, groupKey: string, payload: QueuePayload, now: Date): Promise<"inserted" | "merged" | "skipped"> {
  const existing = await pool.query<{ payload: QueuePayload; status: string }>("SELECT payload, status FROM research_queue WHERE dedupe_key = $1", [groupKey]);
  const row = existing.rows[0];
  if (!row) {
    await pool.query(
      "INSERT INTO research_queue (dedupe_key, event_id, verified_at, status, payload) VALUES ($1, $2, $3, 'queued', $4::jsonb) ON CONFLICT DO NOTHING",
      [groupKey, payload.event.id, now, JSON.stringify(payload)],
    );
    return "inserted";
  }
  const merged = mergePayloads(row.payload, payload);
  if (merged === row.payload) return "skipped";
  // Corroboration keeps flowing into a published record so the next replay shows the stronger evidence.
  await pool.query("UPDATE research_queue SET payload = $2::jsonb WHERE dedupe_key = $1", [groupKey, JSON.stringify(merged)]);
  return "merged";
}

export async function runResearch(options: {
  pool?: EventStorePool;
  now?: () => Date;
  force?: boolean;
  log?: (message: string, data?: unknown) => void;
  collect?: () => Promise<FeedResult[]>;
  extract?: typeof extractEvents;
} = {}): Promise<RunSummary | null> {
  const pool = options.pool ?? getEventPool();
  const clock = options.now ?? (() => new Date());
  const log = options.log ?? (() => {});
  const started = clock();
  const runId = await claimResearchRun(pool, started, options.force);
  if (runId === null) return null;

  const summary: RunSummary = {
    runId, status: "completed", model: researchModelId(), sourcesPolled: 0, sourcesFailed: [], itemsFetched: 0, itemsNew: 0,
    candidates: 0, verified: 0, merged: 0, rejected: {}, amountsDowngraded: 0, entitiesDropped: 0, tokens: { input: 0, output: 0 }, ms: 0,
  };

  try {
    const feeds = await (options.collect ?? collectAll)();
    if (feeds.length === 0) throw new Error("No approved source feeds are enabled in the source registry");
    summary.sourcesPolled = feeds.length;
    summary.sourcesFailed = feeds.filter((feed) => !feed.ok).map((feed) => ({ feedId: feed.feedId, error: feed.error ?? "unknown" }));
    if (feeds.every((feed) => !feed.ok)) {
      throw new Error("All approved source feeds failed");
    }
    const all = feeds.flatMap((feed) => feed.items);
    summary.itemsFetched = all.length;
    log("research.collected", { items: all.length, failed: summary.sourcesFailed });

    const filings = all.filter((item) => item.feedId === "sec-8k");
    const fresh = await unseen(pool, all);
    summary.itemsNew = fresh.length;
    const signal = fresh.filter(looksLikeBusinessEvent);
    await markSeen(pool, fresh.filter((item) => !looksLikeBusinessEvent(item)), "filtered", started);

    // Newest first, so a backlog never starves today's news.
    signal.sort((a, b) => Date.parse(b.publishedAt ?? "") - Date.parse(a.publishedAt ?? "") || 0);
    for (let batchIndex = 0; batchIndex < MAX_BATCHES; batchIndex += 1) {
      const batch = signal.slice(batchIndex * BATCH_SIZE, (batchIndex + 1) * BATCH_SIZE);
      if (!batch.length) break;
      let extraction;
      try {
        extraction = await (options.extract ?? extractEvents)(batch);
      } catch (error) {
        // Leave the batch unseen so the next run retries it.
        log("research.extraction_failed", { batch: batchIndex, error: error instanceof Error ? error.message : String(error) });
        summary.sourcesFailed.push({ feedId: `llm-batch-${batchIndex}`, error: error instanceof Error ? error.message.slice(0, 200) : "unknown" });
        summary.status = "failed";
        break;
      }
      summary.tokens.input += extraction.usage.inputTokens ?? 0;
      summary.tokens.output += extraction.usage.outputTokens ?? 0;
      summary.candidates += extraction.events.length;

      const now = clock();
      for (const proposed of extraction.events) {
        const candidate = await fillCoordinates(proposed);
        const result = verifyCandidate(candidate, batch, now);
        if (!result.ok) {
          summary.rejected[result.reason] = (summary.rejected[result.reason] ?? 0) + 1;
          log("research.rejected", { reason: result.reason, title: candidate.title, detail: result.detail });
          continue;
        }
        if (result.amountDowngraded) summary.amountsDowngraded += 1;
        summary.entitiesDropped += result.droppedEntities.length;
        const payload = matchFiling(result.payload, filings, now);
        const outcome = await upsertQueued(pool, result.groupKey, payload, now);
        if (outcome === "inserted") summary.verified += 1;
        if (outcome === "merged") summary.merged += 1;
        log("research.verified", { outcome, title: payload.event.title, evidence: payload.event.evidenceStatus, sources: payload.event.sources.length });
      }
      await markSeen(pool, batch, "extracted", now);
    }
  } catch (error) {
    summary.status = "failed";
    summary.error = error instanceof Error ? error.message.slice(0, 300) : String(error);
    log("research.failed", { error: summary.error });
  }

  const finished = clock();
  summary.ms = finished.getTime() - started.getTime();
  const rejected = Object.values(summary.rejected).reduce((total, count) => total + (count ?? 0), 0);
  await pool.query(
    `UPDATE research_runs SET finished_at = $2, status = $3, sources_polled = $4, sources_failed = $5, items_fetched = $6,
       items_new = $7, candidates = $8, verified = $9, rejected = $10, detail = $11::jsonb WHERE id = $1`,
    [runId, finished, summary.status, summary.sourcesPolled, summary.sourcesFailed.length, summary.itemsFetched, summary.itemsNew,
      summary.candidates, summary.verified, rejected,
      JSON.stringify({ sourcesFailed: summary.sourcesFailed, rejected: summary.rejected, merged: summary.merged, amountsDowngraded: summary.amountsDowngraded, entitiesDropped: summary.entitiesDropped, tokens: summary.tokens, error: summary.error ?? null })],
  );
  // Housekeeping: keep the seen-item index bounded.
  await pool.query("DELETE FROM research_seen_items WHERE seen_at < $1", [new Date(finished.getTime() - 7 * 86_400_000)]);
  return summary;
}

// ---------- live drip ----------

/** Spacing between events entering the live window, so the map reads as a stream rather than a dump. */
const DRIP_INTERVAL_MS = 7_000;
const MAX_LIVE = 9;
/** Verified events older than this are not shown live for the first time. */
const QUEUE_MAX_AGE_MS = 48 * 3_600_000;
/** When the fresh queue is empty, replay recent verified events, each at most once per this period. */
const REPLAY_AFTER_MS = 20 * 60_000;

/**
 * Promote at most one queued event into the live window. Safe under concurrency:
 * the claim is a single conditional UPDATE, and the publisher reserves dedupe keys atomically.
 */
export async function dripNext(options: { pool?: EventStorePool; now?: () => Date } = {}): Promise<{ published: string | null }> {
  const pool = options.pool ?? getEventPool();
  const now = (options.now ?? (() => new Date()))();
  const live = await pool.query<{ count: string }>("SELECT count(*)::text AS count FROM active_events WHERE expires_at > $1", [now]);
  if (Number(live.rows[0]?.count ?? 0) >= MAX_LIVE) return { published: null };

  const claimed = await pool.query<{ payload: QueuePayload; dedupe_key: string }>(
    `UPDATE research_queue SET status = 'published', published_at = $1, publish_count = publish_count + 1
     WHERE dedupe_key = (
       SELECT dedupe_key FROM research_queue
       WHERE verified_at > $2 AND (status = 'queued' OR (status = 'published' AND published_at < $4))
       ORDER BY (status = 'queued') DESC, publish_count ASC, verified_at DESC
       LIMIT 1 FOR UPDATE SKIP LOCKED
     )
     AND NOT EXISTS (SELECT 1 FROM research_queue WHERE published_at > $3)
     RETURNING payload, dedupe_key`,
    [now, new Date(now.getTime() - QUEUE_MAX_AGE_MS), new Date(now.getTime() - DRIP_INTERVAL_MS), new Date(now.getTime() - REPLAY_AFTER_MS)],
  );
  const row = claimed.rows[0];
  if (!row) return { published: null };

  const event = {
    ...row.payload.event,
    firstSeenAt: now.toISOString(),
    expiresAt: new Date(now.getTime() + LIVE_WINDOW_MS).toISOString(),
  };
  // A replay must not collide with its own earlier live-window reservation.
  const result = await publishCanonicalEvent(event, { now: () => now, dedupeTtlSeconds: 300 });
  if (result.status !== "published") {
    await pool.query("UPDATE research_queue SET status = 'retired' WHERE dedupe_key = $1 AND $2 = 'invalid'", [row.dedupe_key, result.status]);
    return { published: null };
  }
  return { published: result.eventId };
}

export async function recentRuns(pool: EventStorePool = getEventPool(), limit = 5) {
  const runs = await pool.query(
    `SELECT id, started_at, finished_at, status, model, sources_polled, sources_failed, items_fetched, items_new, candidates, verified, rejected, detail
     FROM research_runs ORDER BY started_at DESC LIMIT $1`, [limit]);
  const queue = await pool.query<{ status: string; count: string }>("SELECT status, count(*)::text AS count FROM research_queue GROUP BY status");
  return { runs: runs.rows, queue: Object.fromEntries(queue.rows.map((row) => [row.status, Number(row.count)])) };
}
