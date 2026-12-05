import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { loadServerConfig } from "../lib/server/config.ts";

const SECRET = "sk-live-DO-NOT-LEAK-1234567890";

test("empty environment yields safe defaults (no store, info logging)", () => {
  const result = loadServerConfig({});
  assert.deepEqual(result, { ok: true, config: { eventStoreDriver: "none", logLevel: "info", dedupeTtlSeconds: 86_400 } });
});

test("empty strings are treated as unset and values are trimmed", () => {
  assert.deepEqual(loadServerConfig({ EVENT_STORE_DRIVER: "", LOG_LEVEL: " debug " }), {
    ok: true, config: { eventStoreDriver: "none", logLevel: "debug", dedupeTtlSeconds: 86_400 },
  });
});

test("missing optional future integrations do not affect configuration", () => {
  const result = loadServerConfig({ GROQ_API_KEY: undefined, X_BEARER_TOKEN: undefined, DATABASE_URL: undefined });
  assert.equal(result.ok, true);
  const withSecrets = loadServerConfig({ GROQ_API_KEY: SECRET, X_BEARER_TOKEN: SECRET });
  assert.equal(withSecrets.ok, true);
  assert.ok(!JSON.stringify(withSecrets).includes(SECRET), "server-only secrets are not copied into config");
});

test("an unsupported event store driver fails with the variable name but not its value", () => {
  const value = `postgres://admin:${SECRET}@db.internal:5432/events`;
  const result = loadServerConfig({ EVENT_STORE_DRIVER: value });
  assert.equal(result.ok, false);
  if (result.ok) return;
  assert.deepEqual(result.issues.map((issue) => issue.variable), ["EVENT_STORE_DRIVER"]);
  assert.match(result.issues[0].message, /must be one of: none, postgres/);
  const serialized = JSON.stringify(result);
  assert.ok(!serialized.includes(SECRET) && !serialized.includes("db.internal"), "issue must not echo the value");
});

test("a Neon DATABASE_URL selects the Postgres driver and dedupe TTL is bounded", () => {
  const netlify = loadServerConfig({ DATABASE_URL: "postgres://user:pw@host/db" });
  assert.equal(netlify.ok && netlify.config.eventStoreDriver, "postgres");
  assert.equal(loadServerConfig({ DEDUPE_TTL_SECONDS: "300" }).ok, true);
  assert.equal(loadServerConfig({ DEDUPE_TTL_SECONDS: "59" }).ok, false);
});

test("an invalid log level is reported", () => {
  const result = loadServerConfig({ LOG_LEVEL: "verbose" });
  assert.equal(result.ok, false);
  if (!result.ok) assert.equal(result.issues[0].variable, "LOG_LEVEL");
});

test("credential-like NEXT_PUBLIC_ variables are rejected without echoing the value", () => {
  for (const name of ["NEXT_PUBLIC_GROQ_API_KEY", "NEXT_PUBLIC_X_BEARER_TOKEN", "NEXT_PUBLIC_DATABASE_URL", "next_public_secret"]) {
    const result = loadServerConfig({ [name]: SECRET });
    assert.equal(result.ok, false, name);
    if (result.ok) continue;
    assert.equal(result.issues[0].variable, name);
    assert.ok(!JSON.stringify(result).includes(SECRET));
  }
  assert.equal(loadServerConfig({ NEXT_PUBLIC_SITE_NAME: "Never Sleep" }).ok, true, "non-secret public values are fine");
});

test("all issues are reported together", () => {
  const result = loadServerConfig({ EVENT_STORE_DRIVER: "redis", LOG_LEVEL: "loud", NEXT_PUBLIC_API_KEY: "x" });
  assert.equal(result.ok, false);
  if (!result.ok) assert.deepEqual(result.issues.map((issue) => issue.variable).sort(), ["EVENT_STORE_DRIVER", "LOG_LEVEL", "NEXT_PUBLIC_API_KEY"]);
});

test(".env.example is valid, assigns no secrets, and exposes nothing through NEXT_PUBLIC_", () => {
  const text = readFileSync(new URL("../.env.example", import.meta.url), "utf8");
  const env: Record<string, string> = {};
  for (const line of text.split("\n")) {
    const match = /^\s*([A-Z0-9_]+)=(.*)$/.exec(line);
    if (match) env[match[1]] = match[2].trim();
  }
  assert.ok("EVENT_STORE_DRIVER" in env && "LOG_LEVEL" in env && "DEDUPE_TTL_SECONDS" in env, "documents the variables the server reads");
  assert.ok(Object.keys(env).every((name) => !name.startsWith("NEXT_PUBLIC_")));
  assert.equal(loadServerConfig(env).ok, true);
  for (const line of text.split("\n")) {
    const match = /^\s*#?\s*([A-Z0-9_]*(KEY|TOKEN|SECRET|PASSWORD|URL))=(.*)$/.exec(line);
    if (match) assert.equal(match[3].trim(), "", `${match[1]} must be blank in .env.example`);
  }
});
