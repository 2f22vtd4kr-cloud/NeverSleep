import { readIntelligenceStats } from "../../../../lib/server/intelligence-stats.ts";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(): Promise<Response> {
  const stats = await readIntelligenceStats();
  return Response.json(stats, {
    status: stats.storeStatus === "unavailable" ? 503 : 200,
    headers: {
      "cache-control": "no-store, max-age=0",
      "x-content-type-options": "nosniff",
    },
  });
}
