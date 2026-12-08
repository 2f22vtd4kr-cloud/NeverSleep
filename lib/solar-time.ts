import type { GlobeView } from "./globe-geometry.ts";

export type SolarPhase = "dawn" | "day" | "dusk" | "night";

const radians = (degrees: number) => degrees * Math.PI / 180;
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** Approximate solar elevation at the geographic point centred in the globe. */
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
  // Keep the local sunset edge slightly to the west: twilight lingers before the globe enters night.
  const solarMinutes = ((utcMinutes + equationOfTime + 4 * longitude - 24) % 1440 + 1440) % 1440;
  const hourAngle = radians(solarMinutes / 4 - 180);
  const lat = radians(clamp(latitude, -90, 90));
  const cosineZenith = Math.sin(lat) * Math.sin(declination) + Math.cos(lat) * Math.cos(declination) * Math.cos(hourAngle);
  return 90 - Math.acos(clamp(cosineZenith, -1, 1)) * 180 / Math.PI;
}

/** Dawn/day/dusk/night are based on the sun above the horizon at the globe's facing centre. */
export function solarPhaseAt(date: Date, latitude: number, longitude: number): SolarPhase {
  const elevation = solarElevation(date, latitude, longitude);
  if (elevation > 7) return "day";
  if (elevation < -15) return "night";
  const hour = ((date.getUTCHours() * 60 + date.getUTCMinutes() + longitude * 4) % 1440 + 1440) % 1440;
  return hour < 720 ? "dawn" : "dusk";
}

export function solarPhaseForView(date: Date, view: Pick<GlobeView, "latitude" | "longitude">): SolarPhase {
  return solarPhaseAt(date, view.latitude, view.longitude);
}


/** A soft city-light ramp: lights begin to show in civil twilight and reach full strength at night. */
export function nightLightIntensity(date: Date, latitude: number, longitude: number): number {
  const elevation = solarElevation(date, latitude, longitude);
  return clamp((-elevation - 1) / 14, 0, 1);
}
