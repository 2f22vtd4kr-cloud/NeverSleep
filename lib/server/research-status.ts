import { timingSafeEqual } from "node:crypto";
import { recentRuns } from "./research/run.ts";

const STALE_RUN_MS = 10 * 60_000;

type RunReader = () => ReturnType<typeof recentRuns>;

export function createResearchStatusHandler(options: {
  secret?: string;
  cleanupSecret?: string;
  readRuns?: RunReader;
  now?: () => Date;
} = {}): (request: Request) => Promise<Response> {
  return async (request) => {
    const headers = { "cache-control": "no-store, max-age=0", "x-content-type-options": "nosniff" };
    const respond = (body: unknown, status: number) => Response.json(body, { status, headers });
    if (!options.secret || (options.cleanupSecret && options.secret === options.cleanupSecret)) {
      return respond({ error: "monitoring_unavailable" }, 503);
    }
    const authorization = request.headers.get("authorization");
    const supplied = Buffer.from(authorization?.startsWith("Bearer ") ? authorization.slice(7) : "");
    const expected = Buffer.from(options.secret);
    if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) {
      return respond({ error: "unauthorized" }, 401);
    }

    try {
      const { runs, queue } = await (options.readRuns ?? (() => recentRuns()))();
      const now = (options.now ?? (() => new Date()))();
      const summaries = runs.map((run) => {
        const startedAt = run.started_at instanceof Date ? run.started_at.toISOString() : run.started_at;
        const finishedAt = run.finished_at instanceof Date ? run.finished_at.toISOString() : run.finished_at;
        const startedMs = typeof startedAt === "string" ? Date.parse(startedAt) : NaN;
        return {
          id: run.id, startedAt, finishedAt, status: run.status,
          stale: run.status === "running" && Number.isFinite(startedMs) && now.getTime() - startedMs > STALE_RUN_MS,
          sourcesPolled: run.sources_polled, sourcesFailed: run.sources_failed,
          itemsFetched: run.items_fetched, itemsNew: run.items_new,
          candidates: run.candidates, verified: run.verified, rejected: run.rejected,
        };
      });
      return respond({ checkedAt: now.toISOString(), runs: summaries, queue }, 200);
    } catch {
      return respond({ error: "monitoring_failed" }, 503);
    }
  };
}
