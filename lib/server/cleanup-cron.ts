import { timingSafeEqual } from "node:crypto";
import { cleanupExpiredEventData, type CleanupResult } from "./event-cleanup.ts";

export type CleanupRunner = () => Promise<CleanupResult>;

function hasValidBearerToken(request: Request, secret: string): boolean {
  const authorization = request.headers.get("authorization");
  if (!authorization?.startsWith("Bearer ")) return false;
  const supplied = Buffer.from(authorization.slice(7));
  const expected = Buffer.from(secret);
  return supplied.length === expected.length && timingSafeEqual(supplied, expected);
}

export function createCleanupCronHandler(options: {
  secret?: string;
  monitorSecret?: string;
  cleanup?: CleanupRunner;
} = {}): (request: Request) => Promise<Response> {
  const secret = options.secret;
  const cleanup = options.cleanup ?? cleanupExpiredEventData;

  return async (request: Request): Promise<Response> => {
    const headers = {
      "cache-control": "no-store, max-age=0",
      "content-type": "application/json; charset=utf-8",
      "x-content-type-options": "nosniff",
    };

    if (!secret || (options.monitorSecret && secret === options.monitorSecret)) {
      return new Response(JSON.stringify({ error: "cleanup_unavailable" }), { status: 503, headers });
    }
    if (!hasValidBearerToken(request, secret)) {
      return new Response(JSON.stringify({ error: "unauthorized" }), { status: 401, headers });
    }

    try {
      const result = await cleanup();
      return new Response(JSON.stringify({ status: "ok", deleted: result }), { status: 200, headers });
    } catch {
      return new Response(JSON.stringify({ error: "cleanup_failed" }), { status: 503, headers });
    }
  };
}
