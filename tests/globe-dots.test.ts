import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { geoContains } from "d3-geo";
import { feature } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";
import { DOT_STEPS, TARGET_DOT_SPACING, chooseDotStep, dotGrid, isLand } from "../lib/globe-dots.ts";
import { LAND_MASK_BASE64 } from "../lib/land-mask.ts";
// @ts-expect-error The generator is a plain Node script without type declarations.
import { generateLandMask } from "../scripts/generate-land-mask.mjs";

const require = createRequire(import.meta.url);

test("the committed land mask is what the generator produces from the map dataset", () => {
  assert.equal(LAND_MASK_BASE64, generateLandMask(), "rerun `node scripts/generate-land-mask.mjs`");
});

test("the land mask agrees with the source geometry at cell centres, including across the antimeridian and at the poles", () => {
  const topology = require("visionscarto-world-atlas/world/110m.json") as Topology<{ land: GeometryCollection }>;
  const land = feature(topology, topology.objects.land);
  const disagreements: string[] = [];
  for (let latitude = -89.5; latitude < 90; latitude += 6) {
    for (let longitude = -179.5; longitude < 180; longitude += 6) {
      if (isLand(latitude, longitude) !== geoContains(land, [longitude, latitude])) disagreements.push(`${latitude},${longitude}`);
    }
  }
  assert.deepEqual(disagreements, []);
});

test("known places fall on the expected side of the coast", () => {
  const landPoints: [string, number, number][] = [
    ["Berlin", 52.52, 13.405], ["Johannesburg", -26.2041, 28.0473], ["San Francisco", 37.7749, -122.4194], ["Tokyo", 35.6762, 139.6503],
    ["Crimea interior", 45.3, 34.4], ["Chukotka, east of the antimeridian", 66, -175], ["South Pole", -89.9, 10],
  ];
  const waterPoints: [string, number, number][] = [
    ["mid-Atlantic", 30, -40], ["central Pacific", 0, -160], ["Norwegian Sea", 66.5, 0.5], ["southern Indian Ocean", -30, 80], ["North Pole", 89.5, 0],
  ];
  for (const [name, latitude, longitude] of landPoints) assert.equal(isLand(latitude, longitude), true, `${name} is land`);
  for (const [name, latitude, longitude] of waterPoints) assert.equal(isLand(latitude, longitude), false, `${name} is water`);
});

test("isLand wraps longitude and clamps latitude", () => {
  assert.equal(isLand(52.52, 13.405 + 360), true);
  assert.equal(isLand(52.52, 13.405 - 360), true);
  assert.equal(isLand(90, 0), false);
  assert.equal(isLand(-90, 180), true);
});

test("the dot lattice holds unit vectors at an even density", () => {
  const grid = dotGrid(3);
  assert.equal(grid.positions.length, grid.count * 3);
  assert.equal(grid.land.length, grid.count);
  for (let i = 0; i < grid.count; i += 97) {
    const length = Math.hypot(grid.positions[i * 3], grid.positions[i * 3 + 1], grid.positions[i * 3 + 2]);
    assert.ok(Math.abs(length - 1) < 1e-6, `dot ${i} has length ${length}`);
  }
  // A sphere holds about (4π / step²) dots when each covers a step × step patch.
  const expected = (4 * Math.PI) / (3 * Math.PI / 180) ** 2;
  assert.ok(Math.abs(grid.count - expected) / expected < 0.02, `${grid.count} dots, expected about ${Math.round(expected)}`);
  const landShare = grid.land.reduce((sum, value) => sum + value, 0) / grid.count;
  assert.ok(landShare > 0.26 && landShare < 0.32, `land covers ${landShare.toFixed(3)} of the sphere`);
  assert.equal(dotGrid(3), grid, "lattices are cached per step");
});

test("the lattice spacing tracks the globe's size on screen", () => {
  for (const radius of [120, 240, 377, 760, 2260]) {
    const step = chooseDotStep(radius);
    assert.ok((DOT_STEPS as readonly number[]).includes(step));
    const spacing = radius * step * (Math.PI / 180);
    const finest = step === DOT_STEPS[DOT_STEPS.length - 1];
    assert.ok(spacing > TARGET_DOT_SPACING * 0.6 && (finest || spacing < TARGET_DOT_SPACING * 1.6), `radius ${radius} → ${step}° → ${spacing.toFixed(1)}px`);
  }
  assert.ok(chooseDotStep(240) > chooseDotStep(760), "a larger globe uses a finer lattice");
});
