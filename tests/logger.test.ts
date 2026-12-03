import test from "node:test";
import assert from "node:assert/strict";
import type { LogLevel } from "../lib/server/config.ts";
import { createLogger, REDACTED, sanitizeLogValue, serializeError, type LogRecord } from "../lib/server/logger.ts";

const fixedNow = () => new Date("2026-12-03T10:00:00.000Z");

function capture(level: LogLevel = "debug") {
  const records: LogRecord[] = [];
  const log = createLogger({ requestId: "req-12345678", level, sink: (record) => records.push(record), now: fixedNow });
  return { log, records };
}

test("records carry timestamp, severity, event name and request id and serialize to JSON", () => {
  const { log, records } = capture();
  log.info("events.served", { returned: 0 });
  assert.equal(records.length, 1);
  const parsed = JSON.parse(JSON.stringify(records[0]));
  assert.deepEqual(parsed, { returned: 0, timestamp: "2026-12-03T10:00:00.000Z", severity: "info", event: "events.served", requestId: "req-12345678" });
});

test("records below the configured level are dropped", () => {
  const { log, records } = capture("warn");
  log.debug("a");
  log.info("b");
  log.warn("c");
  log.error("d");
  assert.deepEqual(records.map((record) => record.severity), ["warn", "error"]);
});

test("fields cannot spoof reserved keys", () => {
  const { log, records } = capture();
  log.info("real.event", { event: "fake", severity: "debug", requestId: "spoof", timestamp: "never" });
  assert.equal(records[0].event, "real.event");
  assert.equal(records[0].severity, "info");
  assert.equal(records[0].requestId, "req-12345678");
  assert.equal(records[0].timestamp, "2026-12-03T10:00:00.000Z");
});

test("credential and personal-data keys are redacted at any depth", () => {
  const value = sanitizeLogValue({
    apiKey: "k", api_key: "k", Authorization: "Bearer abc", password: "p", token: "t", cookie: "c",
    email: "a@example.com", nested: { clientSecret: "s", ok: "visible" }, ip: "203.0.113.9",
  }) as Record<string, unknown>;
  for (const key of ["apiKey", "api_key", "Authorization", "password", "token", "cookie", "email", "ip"]) assert.equal(value[key], REDACTED, key);
  assert.deepEqual(value.nested, { clientSecret: REDACTED, ok: "visible" });
});

test("bearer tokens and URL credentials inside strings are redacted", () => {
  const out = sanitizeLogValue("failed: Bearer eyJhbGciOi.payload.sig at postgres://admin:hunter2@db.internal/x") as string;
  assert.ok(!out.includes("eyJhbGciOi") && !out.includes("hunter2") && !out.includes("admin:"), out);
  assert.match(out, /postgres:\/\/\[REDACTED\]@db\.internal/);
});

test("long strings, arrays, wide objects and deep nesting are bounded", () => {
  const long = sanitizeLogValue("x".repeat(5000)) as string;
  assert.ok(long.length < 600 && long.includes("[truncated 4500 chars]"));
  const arr = sanitizeLogValue(Array.from({ length: 50 }, (_, i) => i)) as unknown[];
  assert.equal(arr.length, 21);
  assert.equal(arr[20], "[30 more items]");
  const wide = sanitizeLogValue(Object.fromEntries(Array.from({ length: 40 }, (_, i) => [`k${i}`, i]))) as Record<string, unknown>;
  assert.equal(Object.keys(wide).length, 31);
  const deep = sanitizeLogValue({ a: { b: { c: { d: { e: 1 } } } } });
  assert.deepEqual(deep, { a: { b: { c: { d: "[depth limit]" } } } });
});

test("errors are serialized with name, message, code and limited stack", () => {
  const error = Object.assign(new Error("store down via https://u:p@host"), { code: "ECONNREFUSED", payload: { title: "raw" } });
  const out = serializeError(error);
  assert.equal(out.name, "Error");
  assert.equal(out.code, "ECONNREFUSED");
  assert.ok(!("payload" in out), "arbitrary enumerable properties are not logged");
  assert.ok(!String(out.message).includes("u:p@"));
  assert.ok(Array.isArray(out.stack) && (out.stack as unknown[]).length <= 5);
  assert.deepEqual(serializeError("plain"), { name: "NonError", message: "plain" });
});

test("a throwing sink never propagates", () => {
  const log = createLogger({ sink: () => { throw new Error("sink broken"); } });
  assert.doesNotThrow(() => log.error("x"));
});
