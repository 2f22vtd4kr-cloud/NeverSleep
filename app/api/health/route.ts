import { handleHealthRequest } from "../../../lib/server/health.ts";

// Health must reflect the current process and configuration, never a build-time snapshot.
export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export function GET(request: Request): Promise<Response> {
  return handleHealthRequest(request);
}
