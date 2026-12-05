import { toUnitVector, wrapLongitude } from "./globe-geometry.ts";
import { LAND_MASK_BASE64, LAND_MASK_COLUMNS, LAND_MASK_ROWS } from "./land-mask.ts";

/**
 * Dot lattice for the dotted globe. Land comes from a 1° bitmask generated at build time
 * (`scripts/generate-land-mask.mjs`), so the browser never downloads or parses map geometry.
 */

let landBits: Uint8Array | null = null;

function decodeLandMask(): Uint8Array {
  if (!landBits) landBits = Uint8Array.from(atob(LAND_MASK_BASE64), (character) => character.charCodeAt(0));
  return landBits;
}

/** True when the 1° cell containing the point is land. */
export function isLand(latitude: number, longitude: number): boolean {
  const row = Math.min(LAND_MASK_ROWS - 1, Math.max(0, Math.floor(90 - latitude)));
  const column = Math.min(LAND_MASK_COLUMNS - 1, Math.floor(wrapLongitude(longitude) + 180));
  const index = row * LAND_MASK_COLUMNS + column;
  return (decodeLandMask()[index >> 3] & (0x80 >> (index & 7))) !== 0;
}

/** Angular spacings the lattice can use, in degrees. Discrete so dots stay put while zooming within a level. */
export const DOT_STEPS = [3, 2, 1.5, 1, 0.5] as const;
/** Preferred distance between neighbouring dots at the centre of the globe, in pixels. */
export const TARGET_DOT_SPACING = 10;

/** Lattice spacing whose on-screen dot distance is closest to the target for a globe of this radius. */
export function chooseDotStep(radius: number): number {
  const ideal = (TARGET_DOT_SPACING / radius) * (180 / Math.PI);
  return DOT_STEPS.reduce((best, step) => Math.abs(Math.log(step / ideal)) < Math.abs(Math.log(best / ideal)) ? step : best);
}

export interface DotGrid {
  step: number;
  count: number;
  /** Earth-fixed unit vectors, three numbers per dot. */
  positions: Float32Array;
  /** 1 for land, 0 for ocean. */
  land: Uint8Array;
}

const grids = new Map<number, DotGrid>();

/**
 * Evenly spread dots: latitude rows `step` degrees apart, each holding as many dots as fit at that spacing,
 * so density stays constant from the equator to the poles. Built once per step and cached.
 */
export function dotGrid(step: number): DotGrid {
  const cached = grids.get(step);
  if (cached) return cached;
  const rows = Math.round(180 / step);
  const positions: number[] = [];
  const land: number[] = [];
  for (let row = 0; row < rows; row++) {
    const latitude = 90 - (row + 0.5) * step;
    const columns = Math.max(1, Math.round((360 / step) * Math.cos((latitude * Math.PI) / 180)));
    for (let column = 0; column < columns; column++) {
      const longitude = -180 + ((column + 0.5) * 360) / columns;
      positions.push(...toUnitVector(latitude, longitude));
      land.push(isLand(latitude, longitude) ? 1 : 0);
    }
  }
  const grid: DotGrid = { step, count: land.length, positions: Float32Array.from(positions), land: Uint8Array.from(land) };
  grids.set(step, grid);
  return grid;
}
