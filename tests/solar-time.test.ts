import test from "node:test";
import assert from "node:assert/strict";
import { solarElevation, solarPhaseAt } from "../lib/solar-time.ts";

test("solar elevation follows longitude and time at the globe-facing point", () => {
  const noon = new Date("2026-06-21T12:00:00Z");
  assert.ok(solarElevation(noon, 0, 0) > 60);
  assert.ok(solarElevation(noon, 0, 180) < -60);
});

test("solar phase distinguishes day and night", () => {
  assert.equal(solarPhaseAt(new Date("2026-06-21T12:00:00Z"), 0, 0), "day");
  assert.equal(solarPhaseAt(new Date("2026-06-21T00:00:00Z"), 0, 0), "night");
});


test("twilight remains visible later before the palette switches to night", () => {
  // At the equator on the March equinox, the shifted solar edge should retain dusk at 19:00 UTC.
  assert.equal(solarPhaseAt(new Date("2026-03-20T19:00:00Z"), 0, 0), "dusk");
  assert.equal(solarPhaseAt(new Date("2026-03-20T19:15:00Z"), 0, 0), "dusk");
  assert.equal(solarPhaseAt(new Date("2026-03-20T19:45:00Z"), 0, 0), "night");
});
