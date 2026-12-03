import test from "node:test";
import assert from "node:assert/strict";
import { getSolarLocalHour, getSolarPhase } from "../lib/solar-theme.ts";

test("solar local hour follows the globe-centred longitude", () => {
  const noonUtc = new Date("2026-12-03T12:00:00.000Z");
  assert.equal(getSolarLocalHour(0, noonUtc), 12);
  assert.equal(getSolarLocalHour(45, noonUtc), 15);
  assert.equal(getSolarLocalHour(-90, noonUtc), 6);
});

test("solar local hour wraps across the date line", () => {
  const lateUtc = new Date("2026-12-03T23:00:00.000Z");
  assert.equal(getSolarLocalHour(30, lateUtc), 1);
  assert.equal(getSolarLocalHour(-180, lateUtc), 11);
});

test("facing longitude selects day, sunset, and night palettes", () => {
  const atUtc = (hour: number) => new Date(Date.UTC(2026, 0, 1, hour));
  assert.equal(getSolarPhase(0, atUtc(12)), "day");
  assert.equal(getSolarPhase(0, atUtc(18)), "sunset");
  assert.equal(getSolarPhase(0, atUtc(23)), "night");
  assert.equal(getSolarPhase(0, atUtc(6)), "sunset");
});
