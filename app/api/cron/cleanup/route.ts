import { createCleanupCronHandler } from "../../../../lib/server/cleanup-cron.ts";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const handleCleanupCron = createCleanupCronHandler({
  secret: process.env.CRON_SECRET,
  monitorSecret: process.env.RESEARCH_MONITOR_SECRET,
});

export function GET(request: Request): Promise<Response> {
  return handleCleanupCron(request);
}
