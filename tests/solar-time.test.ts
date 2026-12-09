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

test("sunrise is a real dawn phase before the sun clears the daylight threshold", () => {
  const sunrise = new Date("2026-03-20T05:30:00Z");
  assert.ok(solarElevation(sunrise, 0, 0) < 0);
  assert.equal(solarPhaseAt(sunrise, 0, 0), "dawn");
  assert.equal(solarPhaseAt(new Date("2026-03-20T06:30:00Z"), 0, 0), "day");
});

test("sunset is a dusk phase and progresses into night", () => {
  assert.equal(solarPhaseAt(new Date("2026-03-20T18:15:00Z"), 0, 0), "dusk");
  assert.equal(solarPhaseAt(new Date("2026-03-20T19:15:00Z"), 0, 0), "night");
});

test("Kyiv remains in daylight at 14:52 local time on 8 December 2026", () => {
  // 14:52 EET is 12:52 UTC. Solar time is derived from UTC + longitude,
  // not the device timezone or a global phase offset.
  const kyivAfternoon = new Date("2026-12-08T12:52:00Z");
  assert.ok(solarElevation(kyivAfternoon, 50.45, 30.52) > 2.5);
  assert.equal(solarPhaseAt(kyivAfternoon, 50.45, 30.52), "day");
});

test("solar phases follow local solar elevation independently of the device timezone", () => {
  const kyivNoon = new Date("2026-12-08T10:28:00Z");
  const moscowNoon = new Date("2026-12-08T10:28:00Z");
  assert.equal(solarPhaseAt(kyivNoon, 50.45, 30.52), "day");
  assert.equal(solarPhaseAt(moscowNoon, 55.75, 37.62), "day");
});

test("city lights are strictly local-night only, never during daylight or twilight", () => {
  const day = new Date("2026-03-20T12:00:00Z");
  const twilight = new Date("2026-03-20T19:00:00Z");
  const night = new Date("2026-03-20T19:15:00Z");
  assert.equal(solarPhaseAt(day, 0, 0), "day");
  assert.equal(solarPhaseAt(twilight, 0, 0), "dusk");
  assert.equal(solarPhaseAt(night, 0, 0), "night");
  assert.equal(nightLightIntensity(day, 0, 0), 0);
  assert.equal(nightLightIntensity(twilight, 0, 0), 0);
  assert.equal(nightLightIntensity(night, 0, 0), 1);
});

test("city lights use each city's own solar elevation, not the globe-centre phase", () => {
  const date = new Date("2026-12-08T10:28:00Z");
  assert.equal(nightLightIntensity(date, 50.45, 30.52), 0, "Kyiv daytime stays unlit");
  assert.equal(nightLightIntensity(date, 35.68, 139.69), 1, "Tokyo local night illuminates");
});
