import type { LogLevel } from "./config.ts";

/**
 * Minimal structured logger: one JSON object per line on stdout/stderr, which
 * Netlify function logs capture as-is. Independent of any source adapter.
 *
 * Safety rules applied to every record:
 * - Keys that commonly carry credentials or personal data are redacted.
 * - Bearer tokens and URL userinfo inside strings are redacted.
 * - Strings, arrays, objects and nesting depth are bounded, so a raw source
 *   payload cannot be dumped into logs wholesale. Callers should still log
 *   identifiers and counts, not payloads.
 */

export type LogSeverity = LogLevel;

export interface LogRecord {
  timestamp: string;
  severity: LogSeverity;
  event: string;
  requestId: string | null;
  [field: string]: unknown;
}

export type LogSink = (record: LogRecord) => void;

export interface Logger {
  readonly requestId: string | null;
  debug(event: string, fields?: Record<string, unknown>): void;
  info(event: string, fields?: Record<string, unknown>): void;
  warn(event: string, fields?: Record<string, unknown>): void;
  error(event: string, fields?: Record<string, unknown>): void;
}

const SEVERITY_RANK: Record<LogSeverity, number> = { debug: 10, info: 20, warn: 30, error: 40 };

export const REDACTED = "[REDACTED]";
const SENSITIVE_KEY = /(authorization|cookie|passw|secret|token|api[-_]?key|credential|private[-_]?key|session|email|phone|ip[-_]?addr|^ip$|dsn|connection[-_]?string)/i;
const MAX_STRING = 500;
const MAX_ARRAY = 20;
const MAX_KEYS = 30;
const MAX_DEPTH = 4;

function sanitizeString(value: string): string {
  const scrubbed = value
    .replace(/(bearer|basic)\s+[A-Za-z0-9._~+/=-]+/gi, `$1 ${REDACTED}`)
    .replace(/([a-z][a-z0-9+.-]*:\/\/)[^\s/@:]+(:[^\s/@]*)?@/gi, `$1${REDACTED}@`);
  return scrubbed.length > MAX_STRING ? `${scrubbed.slice(0, MAX_STRING)}…[truncated ${scrubbed.length - MAX_STRING} chars]` : scrubbed;
}

/** Name, message and a few stack frames; never enumerable properties that may hold payloads. */
export function serializeError(error: unknown): Record<string, unknown> {
  if (error instanceof Error) {
    const stack = error.stack?.split("\n").slice(1, 6).map((line) => sanitizeString(line.trim()));
    const code = (error as { code?: unknown }).code;
    return {
      name: error.name,
      message: sanitizeString(error.message),
      ...(typeof code === "string" || typeof code === "number" ? { code } : {}),
      ...(stack?.length ? { stack } : {}),
    };
  }
  return { name: "NonError", message: sanitizeString(String(error)) };
}

export function sanitizeLogValue(value: unknown, depth = 0): unknown {
  if (value === null || typeof value === "boolean" || typeof value === "number") return value;
  if (typeof value === "string") return sanitizeString(value);
  if (typeof value === "bigint") return value.toString();
  if (value instanceof Error) return serializeError(value);
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value.toISOString();
  if (typeof value !== "object") return undefined; // functions, symbols, undefined
  if (depth >= MAX_DEPTH) return "[depth limit]";
  if (Array.isArray(value)) {
    const items = value.slice(0, MAX_ARRAY).map((item) => sanitizeLogValue(item, depth + 1));
    if (value.length > MAX_ARRAY) items.push(`[${value.length - MAX_ARRAY} more items]`);
    return items;
  }
  const out: Record<string, unknown> = {};
  const entries = Object.entries(value);
  for (const [key, item] of entries.slice(0, MAX_KEYS)) {
    out[key] = SENSITIVE_KEY.test(key) ? REDACTED : sanitizeLogValue(item, depth + 1);
  }
  if (entries.length > MAX_KEYS) out["[truncated]"] = `${entries.length - MAX_KEYS} more keys`;
  return out;
}

export const consoleSink: LogSink = (record) => {
  const line = JSON.stringify(record);
  if (SEVERITY_RANK[record.severity] >= SEVERITY_RANK.warn) console.error(line);
  else console.log(line);
};

export interface LoggerOptions {
  requestId?: string | null;
  level?: LogLevel;
  sink?: LogSink;
  now?: () => Date;
}

export function createLogger({ requestId = null, level = "info", sink = consoleSink, now = () => new Date() }: LoggerOptions = {}): Logger {
  const emit = (severity: LogSeverity, event: string, fields: Record<string, unknown> = {}) => {
    if (SEVERITY_RANK[severity] < SEVERITY_RANK[level]) return;
    const safeFields = sanitizeLogValue(fields) as Record<string, unknown>;
    // Reserved keys are written last so fields can never spoof them.
    const record: LogRecord = { ...safeFields, timestamp: now().toISOString(), severity, event, requestId };
    try {
      sink(record);
    } catch {
      // Logging must never take down a request.
    }
  };
  return {
    requestId,
    debug: (event, fields) => emit("debug", event, fields),
    info: (event, fields) => emit("info", event, fields),
    warn: (event, fields) => emit("warn", event, fields),
    error: (event, fields) => emit("error", event, fields),
  };
}
