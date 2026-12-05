import { z } from "zod";

/**
 * Server-only runtime configuration (never import from client components; an
 * ESLint rule enforces this). Configuration is read per request, never at
 * module load, so a missing or invalid value cannot break `next build` and is
 * reported safely at request time instead.
 *
 * Messages describe the problem by variable name only. Values are never
 * echoed, because a misplaced value could itself be a credential.
 */

/** `postgres` uses Neon Postgres via DATABASE_URL; `none` is an explicit empty-store mode. */
export const EVENT_STORE_DRIVERS = ["none", "postgres"] as const;
export type EventStoreDriver = (typeof EVENT_STORE_DRIVERS)[number];

export const LOG_LEVELS = ["debug", "info", "warn", "error"] as const;
export type LogLevel = (typeof LOG_LEVELS)[number];

export interface ServerConfig {
  eventStoreDriver: EventStoreDriver;
  logLevel: LogLevel;
  dedupeTtlSeconds: number;
}

export interface ConfigIssue {
  /** Environment variable name. Never a value. */
  variable: string;
  message: string;
}

export type ConfigResult = { ok: true; config: ServerConfig } | { ok: false; issues: ConfigIssue[] };

type Env = Readonly<Record<string, string | undefined>>;

/** Empty strings are treated as unset so `FOO=` in an env file means "use the default". */
const optionalEnum = <T extends readonly [string, ...string[]]>(values: T, fallback: T[number]) =>
  z.preprocess(
    (value) => (typeof value === "string" && value.trim() === "" ? undefined : typeof value === "string" ? value.trim() : value),
    z.enum(values, { error: () => `must be one of: ${values.join(", ")}` }).default(fallback as never),
  );

const serverEnvSchema = z.object({
  EVENT_STORE_DRIVER: optionalEnum(EVENT_STORE_DRIVERS, "none"),
  LOG_LEVEL: optionalEnum(LOG_LEVELS, "info"),
  DEDUPE_TTL_SECONDS: z.preprocess((value) => (typeof value === "string" && value.trim() === "" ? undefined : value), z.coerce.number().int().min(300).max(2_592_000).default(86_400)),
});

/**
 * `NEXT_PUBLIC_*` values are inlined into browser bundles at build time. A name
 * that looks like a credential is treated as a configuration error.
 */
const PUBLIC_SECRET_NAME = /^NEXT_PUBLIC_.*(KEY|TOKEN|SECRET|PASSWORD|PASSWD|CREDENTIAL|PRIVATE|DATABASE_URL|REDIS_URL|DSN)/i;

export function loadServerConfig(env: Env = process.env): ConfigResult {
  const issues: ConfigIssue[] = [];

  for (const name of Object.keys(env).sort()) {
    if (PUBLIC_SECRET_NAME.test(name)) {
      issues.push({ variable: name, message: "looks like a credential but is exposed to the browser; secrets must not use the NEXT_PUBLIC_ prefix" });
    }
  }

  const parsed = serverEnvSchema.safeParse({ EVENT_STORE_DRIVER: env.EVENT_STORE_DRIVER ?? (env.DATABASE_URL || env.POSTGRES_URL ? "postgres" : undefined), LOG_LEVEL: env.LOG_LEVEL, DEDUPE_TTL_SECONDS: env.DEDUPE_TTL_SECONDS });
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      issues.push({ variable: String(issue.path[0] ?? "(environment)"), message: issue.message });
    }
  }

  if (issues.length > 0 || !parsed.success) return { ok: false, issues };
  return { ok: true, config: { eventStoreDriver: parsed.data.EVENT_STORE_DRIVER, logLevel: parsed.data.LOG_LEVEL, dedupeTtlSeconds: parsed.data.DEDUPE_TTL_SECONDS } };
}
