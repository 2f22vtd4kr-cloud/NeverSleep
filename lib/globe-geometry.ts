/**
 * Pure, React-free view maths for the globe renderer (orthographic projection).
 * Units are CSS pixels: the renderer's SVG viewBox matches the measured size of its canvas (the "frame").
 * The renderer (`components/GlobeRenderer.tsx`) draws from these functions only; everything here is testable in Node.
 */

/** Pixel size of the drawing surface, plus where the globe sits inside it. */
export interface GlobeFrame {
  width: number;
  height: number;
  /** Globe centre in frame pixels. Defaults to the middle of the frame. */
  centerX?: number;
  centerY?: number;
  /** Globe radius at zoom 1. Defaults to fitting the shorter side of the frame. */
  radius?: number;
}

/** Used before the canvas has been measured (and in tests). */
export const DEFAULT_FRAME: GlobeFrame = { width: 600, height: 600 };
/** Space kept between the zoom-1 globe and the frame edge. */
export const FRAME_MARGIN = 16;

export const MIN_ZOOM = 1;
export const MAX_ZOOM = 6;
/** Multiplicative zoom applied by the +/− controls and keys. */
export const ZOOM_STEP = 1.5;
/** Latitude tilt is clamped so the poles never flip the view. */
export const MAX_TILT = 75;
/** Degrees per keyboard/button rotation step at zoom 1. */
export const ROTATION_STEP = 20;
/** Markers within this many pixels of each other aggregate into one cluster. */
export const CLUSTER_RADIUS = 18;

/** The geographic point at the centre of the view, plus zoom. */
export interface GlobeView {
  longitude: number;
  latitude: number;
  zoom: number;
}

/** Initial and reset view: Atlantic-centred so the Americas, Europe, and Africa are visible. */
export const DEFAULT_VIEW: GlobeView = { longitude: -15, latitude: 20, zoom: 1 };

const toRad = (degrees: number) => degrees * Math.PI / 180;
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** Wrap a longitude into [-180, 180). */
export function wrapLongitude(longitude: number): number {
  return ((((longitude + 180) % 360) + 360) % 360) - 180;
}

/** Normalize a view: wrapped longitude, clamped tilt and zoom. */
export function normalizeView(view: GlobeView): GlobeView {
  return { longitude: wrapLongitude(view.longitude), latitude: clamp(view.latitude, -MAX_TILT, MAX_TILT), zoom: clamp(view.zoom, MIN_ZOOM, MAX_ZOOM) };
}

/** Rotate the view by degrees east/north. Rotation slows as zoom increases so on-screen motion feels constant. */
export function rotateView(view: GlobeView, east: number, north: number): GlobeView {
  return normalizeView({ ...view, longitude: view.longitude + east / view.zoom, latitude: view.latitude + north / view.zoom });
}

export function zoomView(view: GlobeView, factor: number): GlobeView {
  return normalizeView({ ...view, zoom: view.zoom * factor });
}

/** Globe radius at zoom 1: the composed radius if the frame has one, otherwise the globe fits the shorter side of the frame. */
export function baseRadius(frame: GlobeFrame = DEFAULT_FRAME): number {
  return frame.radius ?? Math.max(40, Math.min(frame.width, frame.height) / 2 - FRAME_MARGIN);
}

/** Pixel position of the globe centre inside the frame. */
export function frameCenter(frame: GlobeFrame = DEFAULT_FRAME): { x: number; y: number } {
  return { x: frame.centerX ?? frame.width / 2, y: frame.centerY ?? frame.height / 2 };
}

/** Below this stage width the globe is anchored to the upper right and runs past the right edge. */
export const COMPACT_STAGE_WIDTH = 640;

/**
 * Places the globe inside a measured stage. Wide stages keep the whole globe visible on the right so the
 * heading has clear space on the left; compact stages crop about a quarter of it at the right edge.
 */
export function composeFrame(width: number, height: number, referenceHeight = height): GlobeFrame {
  if (width < COMPACT_STAGE_WIDTH) {
    const radius = Math.max(96, Math.min(width * 0.64, referenceHeight * 0.46));
    return { width, height, radius, centerX: width - radius * 0.52, centerY: height / 2 };
  }
  const radius = Math.max(120, Math.min(height * 0.43, width * 0.4));
  return { width, height, radius, centerX: width - radius - Math.max(32, width * 0.06), centerY: height / 2 + 16 };
}

/** Unit vectors of the view: screen-right (east), screen-up (north) and towards the viewer, in Earth-fixed coordinates. */
export interface ViewBasis {
  east: readonly [number, number, number];
  north: readonly [number, number, number];
  out: readonly [number, number, number];
}

/** Earth-fixed unit vector of a geographic point: x through 0°E on the equator, y through 90°E, z through the north pole. */
export function toUnitVector(latitude: number, longitude: number): [number, number, number] {
  const lat = toRad(latitude);
  const lon = toRad(longitude);
  return [Math.cos(lat) * Math.cos(lon), Math.cos(lat) * Math.sin(lon), Math.sin(lat)];
}

/** Basis for projecting unit vectors with dot products; agrees with `project` for points on the surface. */
export function viewBasis(view: GlobeView): ViewBasis {
  const lat = toRad(view.latitude);
  const lon = toRad(view.longitude);
  return {
    east: [-Math.sin(lon), Math.cos(lon), 0],
    north: [-Math.sin(lat) * Math.cos(lon), -Math.sin(lat) * Math.sin(lon), Math.cos(lat)],
    out: [Math.cos(lat) * Math.cos(lon), Math.cos(lat) * Math.sin(lon), Math.sin(lat)],
  };
}

/** Radius of the globe in pixels for a view. */
export function globeRadius(view: GlobeView, frame: GlobeFrame = DEFAULT_FRAME): number {
  return baseRadius(frame) * view.zoom;
}

/** Degrees of rotation per pixel of drag at zoom 1, so one globe diameter of drag ≈ 180°. */
export function dragDegreesPerPixel(frame: GlobeFrame = DEFAULT_FRAME): number {
  return 180 / (2 * baseRadius(frame));
}

export interface ProjectedPoint {
  x: number;
  y: number;
  /** True when the point lies on the hemisphere facing the viewer. */
  visible: boolean;
}

/** Orthographic projection of a latitude/longitude for the view (north up, east right). */
export function project(latitude: number, longitude: number, view: GlobeView, frame: GlobeFrame = DEFAULT_FRAME): ProjectedPoint {
  const lat = toRad(latitude);
  const lat0 = toRad(view.latitude);
  const delta = toRad(longitude - view.longitude);
  const radius = globeRadius(view, frame);
  const center = frameCenter(frame);
  const cosC = Math.sin(lat0) * Math.sin(lat) + Math.cos(lat0) * Math.cos(lat) * Math.cos(delta);
  return {
    x: center.x + radius * Math.cos(lat) * Math.sin(delta),
    y: center.y - radius * (Math.cos(lat0) * Math.sin(lat) - Math.sin(lat0) * Math.cos(lat) * Math.cos(delta)),
    visible: cosC > 0,
  };
}

/** True when a projected point lies within the frame (with a margin for marker size). */
export function inViewport(point: { x: number; y: number }, frame: GlobeFrame = DEFAULT_FRAME, margin = 8): boolean {
  return point.x >= -margin && point.y >= -margin && point.x <= frame.width + margin && point.y <= frame.height + margin;
}

/** True when a geographic point is on the facing hemisphere and inside the frame. */
export function isInView(item: GeoItem, view: GlobeView, frame: GlobeFrame = DEFAULT_FRAME): boolean {
  const point = project(item.latitude, item.longitude, view, frame);
  return point.visible && inViewport(point, frame);
}

export interface GeoItem {
  id: string;
  latitude: number;
  longitude: number;
}

export interface MarkerCluster<T extends GeoItem> {
  /** Stable key derived from member ids. */
  key: string;
  items: T[];
  x: number;
  y: number;
  /** Mean geographic position of members, used to zoom into the cluster. */
  latitude: number;
  longitude: number;
}

/**
 * Greedy screen-space aggregation of visible items. Items closer than `radius` pixels to an existing
 * cluster's first member join it; zooming in spreads points apart so clusters dissolve naturally.
 * Items listed in `standalone` (e.g. the selected event) are never aggregated. Hidden/off-screen items are dropped.
 */
export function clusterItems<T extends GeoItem>(items: readonly T[], view: GlobeView, options: { frame?: GlobeFrame; radius?: number; standalone?: ReadonlySet<string> } = {}): MarkerCluster<T>[] {
  const { frame = DEFAULT_FRAME, radius = CLUSTER_RADIUS, standalone = new Set<string>() } = options;
  const clusters: (MarkerCluster<T> & { anchorX: number; anchorY: number })[] = [];
  for (const item of items) {
    const point = project(item.latitude, item.longitude, view, frame);
    if (!point.visible || !inViewport(point, frame)) continue;
    const target = standalone.has(item.id) ? undefined
      : clusters.find((cluster) => !standalone.has(cluster.items[0].id) && Math.hypot(cluster.anchorX - point.x, cluster.anchorY - point.y) < radius);
    if (target) target.items.push(item);
    else clusters.push({ key: "", items: [item], x: point.x, y: point.y, anchorX: point.x, anchorY: point.y, latitude: item.latitude, longitude: item.longitude });
  }
  return clusters.map(({ items: members, anchorX, anchorY, ...cluster }) => {
    const latitude = members.reduce((sum, item) => sum + item.latitude, 0) / members.length;
    const longitude = members.reduce((sum, item) => sum + item.longitude, 0) / members.length;
    const xs = members.map((item) => project(item.latitude, item.longitude, view, frame));
    return {
      ...cluster, items: members, key: members.map((item) => item.id).join("+"), latitude, longitude,
      x: members.length > 1 ? xs.reduce((sum, point) => sum + point.x, 0) / xs.length : anchorX,
      y: members.length > 1 ? xs.reduce((sum, point) => sum + point.y, 0) / xs.length : anchorY,
    };
  });
}

/** Shortest-path interpolation between two views (longitude takes the short way round), t in [0, 1]. */
export function interpolateView(from: GlobeView, to: GlobeView, t: number): GlobeView {
  const deltaLon = wrapLongitude(to.longitude - from.longitude);
  return normalizeView({
    longitude: from.longitude + deltaLon * t,
    latitude: from.latitude + (to.latitude - from.latitude) * t,
    zoom: from.zoom + (to.zoom - from.zoom) * t,
  });
}
