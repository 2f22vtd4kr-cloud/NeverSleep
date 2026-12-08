import type { GlobeView } from "./globe-geometry.ts";

export type SolarPhase = "dawn" | "day" | "dusk" | "night";

const radians = (degrees: number) => degrees * Math.PI / 180;
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const DAYLIGHT_ELEVATION = 2.5;
const NIGHT_ELEVATION = -15;

/**
 * Approximate geometric solar elevation for a geographic point.
 *
 * Date components are deliberately read in UTC: longitude and the equation of
 * time provide the local solar-time correction. Device/browser time zones must
 * never be added to this calculation.
 */
export function solarElevation(date: Date, latitude: number, longitude: number): number {
  const yearStart = Date.UTC(date.getUTCFullYear(), 0, 0);
  const dayOfYear = Math.floor((Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()) - yearStart) / 86_400_000);
  const hour = date.getUTCHours() + date.getUTCMinutes() / 60 + date.getUTCSeconds() / 3600;
  const gamma = 2 * Math.PI / 365 * (dayOfYear - 1 + (hour - 12) / 24);
  const equationOfTime = 229.18 * (0.000075 + 0.001868 * Math.cos(gamma) - 0.032077 * Math.sin(gamma)
    - 0.014615 * Math.cos(2 * gamma) - 0.040849 * Math.sin(2 * gamma));
  const declination = 0.006918 - 0.399912 * Math.cos(gamma) + 0.070257 * Math.sin(gamma)
    - 0.006758 * Math.cos(2 * gamma) + 0.000907 * Math.sin(2 * gamma)
    - 0.002697 * Math.cos(3 * gamma) + 0.00148 * Math.sin(3 * gamma);
  const utcMinutes = date.getUTCHours() * 60 + date.getUTCMinutes() + date.getUTCSeconds() / 60;
  // Longitude already converts UTC into local solar time. No arbitrary global
  // minute shift: that was moving sunset ahead of actual daylight in Kyiv.
  const solarMinutes = ((utcMinutes + equationOfTime + 4 * longitude) % 1440 + 1440) % 1440;
  const hourAngle = radians(solarMinutes / 4 - 180);
  const lat = radians(clamp(latitude, -90, 90));
  const cosineZenith = Math.sin(lat) * Math.sin(declination) + Math.cos(lat) * Math.cos(declination) * Math.cos(hourAngle);
  return 90 - Math.acos(clamp(cosineZenith, -1, 1)) * 180 / Math.PI;
}

/** Classify both sunrise and sunset twilight from the sun's actual direction of travel. */
export function solarPhaseAt(date: Date, latitude: number, longitude: number): SolarPhase {
  const elevation = solarElevation(date, latitude, longitude);
  if (elevation > DAYLIGHT_ELEVATION) return "day";
  if (elevation < NIGHT_ELEVATION) return "night";

  // A short finite difference distinguishes morning dawn from evening dusk.
  // This works on either side of the date line and does not rely on a guessed
  // device timezone or a hard-coded local-clock midpoint.
  const step = 2 * 60 * 1000;
  const before = solarElevation(new Date(date.getTime() - step), latitude, longitude);
  const after = solarElevation(new Date(date.getTime() + step), latitude, longitude);
  return after >= before ? "dawn" : "dusk";
}

export function solarPhaseForView(date: Date, view: Pick<GlobeView, "latitude" | "longitude">): SolarPhase {
  return solarPhaseAt(date, view.latitude, view.longitude);
}

/** A city illuminates only after its local sun is below the astronomical-night threshold. */
export function nightLightIntensity(date: Date, latitude: number, longitude: number): number {
  return solarElevation(date, latitude, longitude) < NIGHT_ELEVATION ? 1 : 0;
}
