import test from "node:test";
import assert from "node:assert/strict";
import { nightLightIntensity, solarElevation, solarPhaseAt } from "../lib/solar-time.ts";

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


test("Kyiv and Moscow remain in daylight at local lunchtime on a winter day", () => {
  // 12:28 in Kyiv (UTC+2) and 13:28 in Moscow (UTC+3), on 8 December 2026.
  const kyivNoon = new Date("2026-12-08T10:28:00Z");
  const moscowNoon = new Date("2026-12-08T10:28:00Z");
  assert.ok(solarElevation(kyivNoon, 50.45, 30.52) > 7);
  assert.ok(solarElevation(moscowNoon, 55.75, 37.62) > 7);
  assert.equal(solarPhaseAt(kyivNoon, 50.45, 30.52), "day");
  assert.equal(solarPhaseAt(moscowNoon, 55.75, 37.62), "day");
});

test("city lights are strictly local-night only, never during daylight or twilight", () => {
  const day = new Date("2026-03-20T12:00:00Z");
  const twilight = new Date("2026-03-20T19:15:00Z");
  const night = new Date("2026-03-20T19:45:00Z");
  assert.equal(solarPhaseAt(day, 0, 0), "day");
  assert.equal(solarPhaseAt(twilight, 0, 0), "dusk");
  assert.equal(solarPhaseAt(night, 0, 0), "night");
  assert.equal(nightLightIntensity(day, 0, 0), 0);
  assert.equal(nightLightIntensity(twilight, 0, 0), 0);
  assert.equal(nightLightIntensity(night, 0, 0), 1);
});

test("city lights use each city solar elevation, not the globe-centre time mode", () => {
  const date = new Date("2026-12-08T10:28:00Z");
  assert.equal(nightLightIntensity(date, 50.45, 30.52), 0, "Kyiv daytime stays unlit");
  assert.equal(nightLightIntensity(date, 35.68, 139.69), 1, "Tokyo local night illuminates");
});
