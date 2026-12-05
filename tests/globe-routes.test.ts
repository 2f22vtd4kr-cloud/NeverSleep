import test from "node:test";
import assert from "node:assert/strict";
import { DEMO_EVENTS } from "../lib/demo-data.ts";
import { DEFAULT_FRAME, DEFAULT_VIEW, baseRadius, type GlobeView } from "../lib/globe-geometry.ts";
import { ROUTE_SEGMENTS, projectRoute, routeAngle, routeLift } from "../lib/globe-routes.ts";

const view = (longitude: number, latitude = 0, zoom = 1): GlobeView => ({ longitude, latitude, zoom });
const johannesburg = { latitude: -26.2041, longitude: 28.0473 };
const berlin = { latitude: 52.52, longitude: 13.405 };
const points = (path: string) => [...path.matchAll(/[ML](-?[\d.]+) (-?[\d.]+)/g)].map(([, x, y]) => ({ x: Number(x), y: Number(y) }));
const C = DEFAULT_FRAME.width / 2;

test("routeAngle is the great-circle angle between two places", () => {
  assert.ok(Math.abs(routeAngle({ latitude: 0, longitude: 0 }, { latitude: 0, longitude: 90 }) - Math.PI / 2) < 1e-9);
  assert.ok(Math.abs(routeAngle({ latitude: 90, longitude: 0 }, { latitude: -90, longitude: 0 }) - Math.PI) < 1e-9);
  // Johannesburg to Berlin is about 8,800 km, or 79° of arc.
  assert.ok(Math.abs(routeAngle(johannesburg, berlin) * 180 / Math.PI - 79.4) < 0.5);
});

test("longer routes rise higher", () => {
  assert.ok(routeLift(0.2) < routeLift(1.4));
  assert.ok(routeLift(Math.PI) < 0.5, "even the longest arc stays close to the globe");
});

test("a route facing the viewer is one continuous arc from source to recipient", () => {
  const route = projectRoute(johannesburg, berlin, view(20, 15), DEFAULT_FRAME);
  assert.equal(route.origin.visible, true);
  assert.equal(route.destination.visible, true);
  const arc = points(route.path);
  assert.equal(arc.length, ROUTE_SEGMENTS + 1);
  assert.equal(route.path.match(/M/g)?.length, 1, "no part is hidden");
  assert.ok(Math.hypot(arc[0].x - route.origin.x, arc[0].y - route.origin.y) < 0.1, "starts on the source");
  assert.ok(Math.hypot(arc[arc.length - 1].x - route.destination.x, arc[arc.length - 1].y - route.destination.y) < 0.1, "lands on the recipient");
});

test("the arc lifts off the surface between its ends", () => {
  // Along the equator, seen from above the midpoint, the surface path is a straight horizontal line.
  const route = projectRoute({ latitude: 0, longitude: -30 }, { latitude: 0, longitude: 30 }, view(0, 60), DEFAULT_FRAME);
  const arc = points(route.path);
  const middle = arc[Math.floor(arc.length / 2)];
  assert.ok(Math.abs(arc[0].y - arc[arc.length - 1].y) < 0.1);
  assert.ok(middle.y > arc[0].y + 5, `the midpoint is drawn away from the surface line (${middle.y} vs ${arc[0].y})`);
});

test("a route on the far side of the globe is not drawn", () => {
  const route = projectRoute({ latitude: 10, longitude: 170 }, { latitude: -10, longitude: -170 }, view(0), DEFAULT_FRAME);
  assert.equal(route.path, "");
  assert.equal(route.origin.visible, false);
});

test("a route that passes behind the globe is split, and stays visible where it rises past the limb", () => {
  const radius = baseRadius();
  const route = projectRoute({ latitude: 0, longitude: 60 }, { latitude: 0, longitude: 179 }, view(0), DEFAULT_FRAME);
  assert.equal(route.origin.visible, true);
  assert.equal(route.destination.visible, false);
  const arc = points(route.path);
  assert.ok(arc.length > 2 && arc.length < ROUTE_SEGMENTS + 1, "only part of the arc is drawn");
  assert.ok(arc.some((point) => point.x - C > radius), "the lifted arc is drawn outside the globe's silhouette");
});

test("coincident and antipodal endpoints produce no arc", () => {
  assert.equal(projectRoute(berlin, berlin, DEFAULT_VIEW, DEFAULT_FRAME).path, "");
  assert.equal(projectRoute({ latitude: 0, longitude: 0 }, { latitude: 0, longitude: 180 }, view(90), DEFAULT_FRAME).path, "");
});

test("demo fixtures give routes only where a capital source is stated", () => {
  const withOrigin = DEMO_EVENTS.filter((event) => event.capitalOrigin);
  assert.deepEqual(DEMO_EVENTS.filter((event) => !event.capitalOrigin).map((event) => event.id), ["demo-005"], "the independent launch has no capital source");
  for (const event of withOrigin) {
    const origin = event.capitalOrigin!;
    assert.ok(origin.location.length > 0);
    assert.ok(Math.abs(origin.latitude) <= 90 && Math.abs(origin.longitude) <= 180);
    assert.ok(routeAngle(origin, event) > 0.05, `${event.id} has a source away from its recipient`);
  }
});
