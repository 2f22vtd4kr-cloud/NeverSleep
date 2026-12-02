import test from "node:test";
import assert from "node:assert/strict";
import { GLOBE_CENTER, GLOBE_RADIUS, latitudeEllipseRadius, polygonPath, project } from "../lib/globe-geometry.ts";

const close = (actual: number, expected: number) => assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} ≈ ${expected}`);

test("the point under the rotation longitude projects to the globe centre", () => {
  const point = project(0, 30, 30);
  close(point.x, GLOBE_CENTER);
  close(point.y, GLOBE_CENTER);
  assert.equal(point.visible, true);
});

test("north is up and east is right", () => {
  const north = project(90, 0, 0);
  close(north.y, GLOBE_CENTER - GLOBE_RADIUS);
  const east = project(0, 90, 0);
  close(east.x, GLOBE_CENTER + GLOBE_RADIUS);
});

test("the far hemisphere is hidden", () => {
  assert.equal(project(0, 180, 0).visible, false);
  assert.equal(project(0, 0, 180).visible, false);
});

test("polygonPath returns an empty path when fewer than three points are visible", () => {
  assert.equal(polygonPath([[170, 0], [175, 5], [180, 0]], 0), "");
  const path = polygonPath([[-10, 0], [10, 0], [0, 10]], 0);
  assert.match(path, /^M [\d.]+ [\d.]+ L [\d.]+ [\d.]+ L [\d.]+ [\d.]+ Z$/);
});

test("latitudeEllipseRadius is the full radius at the centre and zero at the poles", () => {
  close(latitudeEllipseRadius(GLOBE_CENTER), GLOBE_RADIUS);
  close(latitudeEllipseRadius(GLOBE_CENTER - GLOBE_RADIUS), 0);
  close(latitudeEllipseRadius(0), 0);
});
