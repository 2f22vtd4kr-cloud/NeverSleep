import { API_VERSION, type ApiErrorCode, type ApiErrorResponse } from "../api-contract.ts";

/** Accept a caller/platform request ID only if it is short and unremarkable; otherwise mint one. */
const REQUEST_ID_PATTERN = /^[A-Za-z0-9._:-]{8,128}$/;

/**
 * Prefer Netlify's own `x-nf-request-id` so our logs correlate with platform
 * logs, then a caller-supplied `x-request-id`, then a fresh UUID.
 */
export function resolveRequestId(request: Request): string {
  for (const header of ["x-nf-request-id", "x-request-id"]) {
    const value = request.headers.get(header);
    if (value && REQUEST_ID_PATTERN.test(value)) return value;
  }
  return crypto.randomUUID();
}

/**
 * Every API response is uncacheable: a cached body could keep expired live
 * events visible past the 60-second window.
 */
export function jsonResponse(body: unknown, { status = 200, requestId }: { status?: number; requestId: string }): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store, max-age=0",
      "x-content-type-options": "nosniff",
      "x-request-id": requestId,
    },
  });
}

const ERROR_MESSAGES: Record<ApiErrorCode, string> = {
  configuration_invalid: "The server configuration is invalid. Details are in the server logs.",
  internal_error: "An unexpected server error occurred. Details are in the server logs.",
};

/** Client-facing errors carry a stable code and request ID only — never internal details. */
export function errorResponse(code: ApiErrorCode, requestId: string, status = 503): Response {
  const body: ApiErrorResponse = { apiVersion: API_VERSION, error: { code, message: ERROR_MESSAGES[code], requestId } };
  return jsonResponse(body, { status, requestId });
}
