import { runResearch, recentRuns } from "../lib/server/research/run.ts";
import { getEventPool } from "../lib/server/postgres-event-store.ts";

const summary = await runResearch({
  force: process.argv.includes("--force"),
  log: (message, data) => console.log(message, JSON.stringify(data)),
});
console.log(summary ? JSON.stringify(summary, null, 2) : "Another run holds the slot; pass --force to run anyway.");
console.log(JSON.stringify((await recentRuns()).queue));
await (getEventPool() as unknown as { end(): Promise<void> }).end();
