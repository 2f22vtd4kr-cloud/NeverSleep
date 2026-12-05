import test from "node:test";
import assert from "node:assert/strict";
import { geoOrthographic } from "d3-geo";
import {
  DEFAULT_FRAME, DEFAULT_VIEW, MAX_TILT, MAX_ZOOM, MIN_ZOOM, baseRadius, clusterItems, composeFrame, frameCenter, isInView, interpolateView, normalizeView, project,
  rotateView, toUnitVector, viewBasis, wrapLongitude, zoomView, type GlobeView,
} from "../lib/globe-geometry.ts";

const close = (actual: number, expected: number, epsilon = 1e-9) => assert.ok(Math.abs(actual - expected) < epsilon, `${actual} ≈ ${expected}`);
const C = DEFAULT_FRAME.width / 2;
const BASE_RADIUS = baseRadius();
const view = (longitude: number, latitude = 0, zoom = 1): GlobeView => ({ longitude, latitude, zoom });

test("the view centre projects to the middle of the viewBox", () => {
  const point = project(20, 30, view(30, 20));
  close(point.x, C);
  close(point.y, C);
  assert.equal(point.visible, true);
});

test("north is up and east is right; zoom scales the radius", () => {
  close(project(90, 0, view(0)).y, C - BASE_RADIUS);
  close(project(0, 90, view(0)).x, C + BASE_RADIUS);
  close(project(0, 90, view(0, 0, 2)).x, C + 2 * BASE_RADIUS);
});

test("the far hemisphere is hidden", () => {
  assert.equal(project(0, 180, view(0)).visible, false);
  assert.equal(project(-60, 0, view(0, 60)).visible, false);
});

test("projection agrees with d3-geo's orthographic projection used for land", () => {
  const v = view(-15, 20, 1.7);
  const d3 = geoOrthographic().scale(BASE_RADIUS * v.zoom).translate([C, C]).rotate([-v.longitude, -v.latitude]);
  for (const [lat, lon] of [[51.5, -0.13], [37.77, -122.42], [-33.9, 18.4], [1.35, 103.8]]) {
    const ours = project(lat, lon, v);
    const theirs = d3([lon, lat])!;
    close(ours.x, theirs[0], 1e-6);
    close(ours.y, theirs[1], 1e-6);
  }
});

test("the globe fits the shorter side of a non-square frame and centres in it", () => {
  const frame = { width: 1000, height: 500 };
  assert.equal(baseRadius(frame), 250 - 16);
  const centre = project(10, 10, view(10, 10), frame);
  close(centre.x, 500);
  close(centre.y, 250);
  assert.equal(isInView({ id: "x", latitude: 10, longitude: 10 }, view(10, 10), frame), true);
  assert.equal(isInView({ id: "x", latitude: 10, longitude: 60 }, view(10, 10, 6), frame), false, "zoomed past the frame edge");
});

test("a composed frame moves the globe without changing the projection", () => {
  const frame = { width: 1000, height: 800, centerX: 640, centerY: 420, radius: 300 };
  assert.equal(baseRadius(frame), 300);
  assert.deepEqual(frameCenter(frame), { x: 640, y: 420 });
  const centre = project(10, 10, view(10, 10), frame);
  close(centre.x, 640);
  close(centre.y, 420);
  close(project(0, 90, view(0, 0, 2), frame).x, 640 + 600);
});

test("wide stages keep the whole globe on the right, clear of the heading", () => {
  for (const [width, height] of [[1100, 820], [740, 820], [1500, 900], [700, 520]]) {
    const frame = composeFrame(width, height);
    const center = frameCenter(frame);
    const radius = baseRadius(frame);
    assert.ok(center.x > width / 2, `${width}×${height}: globe sits right of centre`);
    assert.ok(center.x + radius <= width && center.x - radius >= 0, `${width}×${height}: globe fits horizontally`);
    assert.ok(center.y - radius >= 0 && center.y + radius <= height, `${width}×${height}: globe fits vertically`);
  }
});

test("compact stages anchor the globe to the right and crop it at the edge", () => {
  for (const [width, height] of [[374, 560], [304, 420], [600, 700]]) {
    const frame = composeFrame(width, height);
    const center = frameCenter(frame);
    const radius = baseRadius(frame);
    assert.ok(center.x + radius > width, `${width}×${height}: globe runs past the right edge`);
    assert.ok(center.x < width && center.x - radius >= 0, `${width}×${height}: centre and left limb stay on screen`);
    assert.ok(center.y - radius >= 0 && center.y + radius <= height, `${width}×${height}: globe fits vertically`);
  }
});

test("the view basis projects surface points like project()", () => {
  const frame = composeFrame(1100, 820);
  for (const [lat, lon, v] of [[52.52, 13.405, view(-15, 20)], [-26.2, 28.05, view(40, -30, 2.5)], [37.77, -122.42, view(-100, 60, 1.4)]] as const) {
    const basis = viewBasis(v);
    const point = toUnitVector(lat, lon);
    const dot = (axis: readonly [number, number, number]) => point[0] * axis[0] + point[1] * axis[1] + point[2] * axis[2];
    const expected = project(lat, lon, v, frame);
    const radius = baseRadius(frame) * v.zoom;
    close(frameCenter(frame).x + radius * dot(basis.east), expected.x, 1e-9);
    close(frameCenter(frame).y - radius * dot(basis.north), expected.y, 1e-9);
    assert.equal(dot(basis.out) > 0, expected.visible);
  }
});

test("views normalize longitude, tilt, and zoom", () => {
  assert.equal(wrapLongitude(190), -170);
  assert.equal(wrapLongitude(-190), 170);
  assert.deepEqual(normalizeView(view(370, 120, 99)), view(10, MAX_TILT, MAX_ZOOM));
  assert.equal(zoomView(DEFAULT_VIEW, 0.01).zoom, MIN_ZOOM);
  close(rotateView(view(0, 0, 2), 20, 0).longitude, 10, 1e-9);
});

test("interpolateView takes the short way across the antimeridian", () => {
  close(interpolateView(view(170), view(-170), 0.5).longitude, -180);
  assert.deepEqual(interpolateView(view(0), view(40, 10, 2), 1), view(40, 10, 2));
});

const items = [
  { id: "london", latitude: 51.5072, longitude: -0.1276 },
  { id: "paris", latitude: 48.8566, longitude: 2.3522 },
  { id: "tokyo", latitude: 35.6762, longitude: 139.6503 },
  { id: "nyc", latitude: 40.7128, longitude: -74.006 },
];

test("nearby markers cluster at low zoom and separate when zoomed in", () => {
  const atLow = clusterItems(items, view(-20, 40, 1));
  assert.deepEqual(atLow.map((cluster) => cluster.items.map((item) => item.id)), [["london", "paris"], ["nyc"]], "tokyo is on the far side");
  assert.equal(atLow[0].key, "london+paris");
  const zoomed = clusterItems(items, view(1, 50, 6));
  assert.deepEqual(zoomed.map((cluster) => cluster.items.length), [1, 1]);
});

test("standalone (selected) items are never aggregated", () => {
  const clusters = clusterItems(items, view(-20, 40, 1), { standalone: new Set(["paris"]) });
  assert.deepEqual(clusters.map((cluster) => cluster.key), ["london", "paris", "nyc"]);
});
