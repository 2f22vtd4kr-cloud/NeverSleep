import { createResearchStatusHandler } from "../../../lib/server/research-status.ts";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const handleResearchStatus = createResearchStatusHandler({
  secret: process.env.RESEARCH_MONITOR_SECRET,
  cleanupSecret: process.env.CRON_SECRET,
});

export function GET(request: Request): Promise<Response> {
  return handleResearchStatus(request);
}
