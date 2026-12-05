import { frameCenter, globeRadius, project, toUnitVector, viewBasis, type GlobeFrame, type GlobeView, type ProjectedPoint } from "./globe-geometry.ts";

/**
 * Capital routes: arcs that leave the surface at a source, rise, and land at a recipient.
 * Pure maths so the occlusion and lift rules are testable without a browser.
 */

export interface RoutePoint {
  latitude: number;
  longitude: number;
}

export interface ProjectedRoute {
  /** SVG path data for the parts of the arc not hidden behind the globe. Empty when nothing is visible. */
  path: string;
  origin: ProjectedPoint;
  destination: ProjectedPoint;
}

/** Line segments used to approximate an arc. */
export const ROUTE_SEGMENTS = 48;
/** Endpoints closer than this (radians) have no meaningful arc; nearly antipodal ones have no unique one. */
const MIN_ROUTE_ANGLE = 0.01;
const MAX_ROUTE_ANGLE = Math.PI - 0.01;

/** Angle between two geographic points along the great circle, in radians. */
export function routeAngle(origin: RoutePoint, destination: RoutePoint): number {
  const a = toUnitVector(origin.latitude, origin.longitude);
  const b = toUnitVector(destination.latitude, destination.longitude);
  return Math.acos(Math.min(1, Math.max(-1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])));
}

/** Peak height of an arc above the surface as a fraction of the globe radius. Longer routes rise higher. */
export function routeLift(angle: number): number {
  return 0.08 + 0.3 * (angle / Math.PI);
}

const round = (value: number) => Math.round(value * 10) / 10;

/**
 * Projects the lifted great-circle arc between two points. A point of the arc is hidden only when it is
 * behind the centre plane and inside the globe's silhouette, so arcs stay visible as they rise over the limb.
 */
export function projectRoute(origin: RoutePoint, destination: RoutePoint, view: GlobeView, frame: GlobeFrame, segments = ROUTE_SEGMENTS): ProjectedRoute {
  const ends = { origin: project(origin.latitude, origin.longitude, view, frame), destination: project(destination.latitude, destination.longitude, view, frame) };
  const angle = routeAngle(origin, destination);
  if (angle < MIN_ROUTE_ANGLE || angle > MAX_ROUTE_ANGLE) return { path: "", ...ends };

  const a = toUnitVector(origin.latitude, origin.longitude);
  const b = toUnitVector(destination.latitude, destination.longitude);
  const { east, north, out } = viewBasis(view);
  const radius = globeRadius(view, frame);
  const center = frameCenter(frame);
  const lift = routeLift(angle);
  const sinAngle = Math.sin(angle);

  let path = "";
  let drawing = false;
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const fromWeight = Math.sin((1 - t) * angle) / sinAngle;
    const toWeight = Math.sin(t * angle) / sinAngle;
    const height = 1 + lift * Math.sin(Math.PI * t);
    const px = (a[0] * fromWeight + b[0] * toWeight) * height;
    const py = (a[1] * fromWeight + b[1] * toWeight) * height;
    const pz = (a[2] * fromWeight + b[2] * toWeight) * height;
    const x = px * east[0] + py * east[1] + pz * east[2];
    const y = px * north[0] + py * north[1] + pz * north[2];
    const depth = px * out[0] + py * out[1] + pz * out[2];
    if (depth >= 0 || x * x + y * y > 1) {
      path += `${drawing ? "L" : "M"}${round(center.x + radius * x)} ${round(center.y - radius * y)}`;
      drawing = true;
    } else {
      drawing = false;
    }
  }
  // A lone "M" has no length to draw.
  return { path: path.includes("L") ? path : "", ...ends };
}
