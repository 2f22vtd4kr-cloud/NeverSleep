import test from "node:test";
import assert from "node:assert/strict";
import { createCleanupCronHandler } from "../lib/server/cleanup-cron.ts";

const cleanupResult = {
  activeEventsDeleted: 1,
  dedupeKeysDeleted: 2,
  queuedEventsDeleted: 3,
  seenItemsDeleted: 4,
  runDetailsCleared: 5,
};

function request(token?: string): Request {
  return new Request("https://example.test/api/cron/cleanup", {
    headers: token ? { authorization: `Bearer ${token}` } : {},
  });
}

test("cleanup cron refuses to run when its secret is missing", async () => {
  let called = false;
  const handler = createCleanupCronHandler({ cleanup: async () => { called = true; return cleanupResult; } });
  const response = await handler(request("anything"));
  assert.equal(response.status, 503);
  assert.deepEqual(await response.json(), { error: "cleanup_unavailable" });
  assert.equal(called, false);
});

test("cleanup cron fails closed when monitoring and cleanup secrets match", async () => {
  let called = false;
  const handler = createCleanupCronHandler({
    secret: "shared-secret", monitorSecret: "shared-secret",
    cleanup: async () => { called = true; return cleanupResult; },
  });
  const response = await handler(request("shared-secret"));
  assert.equal(response.status, 503);
  assert.deepEqual(await response.json(), { error: "cleanup_unavailable" });
  assert.equal(called, false);
});

test("cleanup cron rejects missing and incorrect bearer tokens", async () => {
  let called = false;
  const handler = createCleanupCronHandler({ secret: "secret-value", cleanup: async () => { called = true; return cleanupResult; } });
  assert.equal((await handler(request()).then((response) => response.status)), 401);
  assert.equal((await handler(request("wrong-value")).then((response) => response.status)), 401);
  assert.equal(called, false);
});

test("cleanup cron runs only with the configured bearer token and never caches", async () => {
  const handler = createCleanupCronHandler({ secret: "secret-value", monitorSecret: "monitor-secret", cleanup: async () => cleanupResult });
  const response = await handler(request("secret-value"));
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("cache-control"), "no-store, max-age=0");
  assert.deepEqual(await response.json(), { status: "ok", deleted: cleanupResult });
});

test("cleanup cron does not expose storage errors", async () => {
  const handler = createCleanupCronHandler({ secret: "secret-value", cleanup: async () => { throw new Error("database credential"); } });
  const response = await handler(request("secret-value"));
  assert.equal(response.status, 503);
  assert.deepEqual(await response.json(), { error: "cleanup_failed" });
});
