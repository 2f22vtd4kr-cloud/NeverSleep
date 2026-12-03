export type SolarPhase = "day" | "sunset" | "night";

/** Solar time at the longitude centred in the globe, expressed as a 0–24 hour clock. */
export function getSolarLocalHour(longitude: number, date: Date = new Date()): number {
  const utcHour = date.getUTCHours() + date.getUTCMinutes() / 60 + date.getUTCSeconds() / 3600;
  return ((utcHour + longitude / 15) % 24 + 24) % 24;
}

/** Calm daylight, warm civil twilight, and deep night colour states for the facing longitude. */
export function getSolarPhase(longitude: number, date: Date = new Date()): SolarPhase {
  const hour = getSolarLocalHour(longitude, date);
  if (hour >= 6 && hour < 7.5 || hour >= 17.5 && hour < 19) return "sunset";
  if (hour >= 7.5 && hour < 17.5) return "day";
  return "night";
}
