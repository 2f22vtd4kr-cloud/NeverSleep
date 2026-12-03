import { handleEventsRequest } from "../../../lib/server/events-api.ts";

// Never statically render or cache: a cached body could show expired live events.
export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export function GET(request: Request): Promise<Response> {
  return handleEventsRequest(request);
}
