/**
 * Pure geometry for the prototype orthographic SVG globe (viewBox 0 0 100 100).
 * Phase 4 replaces the renderer; keep this module free of React so it stays testable.
 */

export const GLOBE_CENTER = 50;
export const GLOBE_RADIUS = 43;
/** Initial and reset longitude rotation, in degrees. */
export const DEFAULT_ROTATION = -15;
/** Degrees rotated by the west/east controls. */
export const ROTATION_STEP = 22;
/** Degrees of rotation per pixel of horizontal drag. */
export const DRAG_DEGREES_PER_PIXEL = 0.55;

/** Coarse hand-drawn land outlines as [longitude, latitude] pairs. Placeholder only; not survey-grade geography. */
export const PLACEHOLDER_LAND_OUTLINES: readonly (readonly [number, number])[][] = [
  [[-167,65],[-145,70],[-125,55],[-123,42],[-111,30],[-98,18],[-83,25],[-78,8],[-96,12],[-108,24],[-119,33],[-130,48],[-150,58]],
  [[-81,12],[-69,8],[-52,-2],[-43,-20],[-51,-42],[-65,-55],[-73,-35],[-78,-10]],
  [[-11,72],[10,70],[31,60],[42,48],[29,36],[12,36],[-5,44],[-17,57]],
  [[-17,35],[5,37],[31,30],[42,10],[34,-15],[18,-35],[3,-34],[-10,-5],[-17,18]],
  [[35,60],[58,68],[90,62],[120,54],[145,48],[160,60],[145,38],[125,24],[112,5],[95,8],[77,8],[62,25],[45,38]],
  [[112,-11],[132,-10],[153,-25],[145,-40],[122,-35]],
  [[-52,82],[-25,78],[-35,60],[-48,58],[-60,70]],
];

export interface ProjectedPoint {
  x: number;
  y: number;
  /** True when the point is on (or just at the edge of) the visible hemisphere. */
  visible: boolean;
}

/** Orthographic projection of a latitude/longitude onto the SVG viewBox, given a longitude rotation. */
export function project(latitude: number, longitude: number, rotation: number): ProjectedPoint {
  const lat = latitude * Math.PI / 180;
  const delta = (longitude - rotation) * Math.PI / 180;
  return {
    x: GLOBE_CENTER + GLOBE_RADIUS * Math.cos(lat) * Math.sin(delta),
    y: GLOBE_CENTER - GLOBE_RADIUS * Math.sin(lat),
    visible: Math.cos(lat) * Math.cos(delta) > -0.015,
  };
}

/** SVG path for the visible part of a [longitude, latitude] polygon; empty when fewer than three points are visible. */
export function polygonPath(points: readonly (readonly [number, number])[], rotation: number): string {
  const visible = points.map(([lon, lat]) => project(lat, lon, rotation)).filter((point) => point.visible);
  if (visible.length < 3) return "";
  return visible.map((point, index) => `${index ? "L" : "M"} ${point.x.toFixed(2)} ${point.y.toFixed(2)}`).join(" ") + " Z";
}

/** Vertical offsets (viewBox units) of the latitude graticule lines. */
export const GRATICULE_LATITUDE_OFFSETS: readonly number[] = Array.from({ length: 7 }, (_, index) => GLOBE_CENTER + (index - 3) * 12);
/** Horizontal radii of the meridian graticule ellipses. */
export const GRATICULE_MERIDIAN_RADII: readonly number[] = [12, 25, 37];

/** Vertical radius (`ry`) of the prototype's stylized latitude ellipse for a given offset. */
export function latitudeEllipseRadius(y: number): number {
  return Math.sqrt(Math.max(0, GLOBE_RADIUS * GLOBE_RADIUS - (y - GLOBE_CENTER) * (y - GLOBE_CENTER)));
}
