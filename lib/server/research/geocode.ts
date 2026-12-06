import type { ExtractedEvent } from "./extract.ts";

/**
 * Resolves headquarters coordinates from the model's stated city/country using
 * the Open-Meteo geocoding API (GeoNames data, no key). Model-supplied coordinates
 * are never trusted; if lookup fails, coordinates stay unknown. The place name still
 * comes from the model, so the location claim stays model-attributed.
 */

interface GeoResult { latitude: number; longitude: number; country_code?: string; feature_code?: string; admin1?: string }

const cache = new Map<string, GeoResult | null>();

async function search(name: string, countryCode: string | null): Promise<GeoResult | null> {
  const key = `${name.toLowerCase()}|${countryCode ?? ""}`;
  if (cache.has(key)) return cache.get(key)!;
  const params = new URLSearchParams({ name, count: "5", language: "en", format: "json" });
  if (countryCode) params.set("countryCode", countryCode);
  try {
    const response = await fetch(`https://geocoding-api.open-meteo.com/v1/search?${params}`, { signal: AbortSignal.timeout(6_000), cache: "no-store" });
    if (!response.ok) return null;
    const results = ((await response.json()) as { results?: GeoResult[] }).results ?? [];
    const match = results.find((result) => !countryCode || result.country_code === countryCode) ?? null;
    cache.set(key, match);
    return match;
  } catch {
    return null;
  }
}

const REGION_NAMES = new Intl.DisplayNames(["en"], { type: "region" });

export async function fillCoordinates(candidate: ExtractedEvent): Promise<ExtractedEvent> {
  const hq = candidate.headquarters;
  const code = hq.countryCode && /^[A-Za-z]{2}$/.test(hq.countryCode) ? hq.countryCode.toUpperCase() : null;
  let found: GeoResult | null = null;
  let cityKnown = false;
  if (hq.city) {
    found = await search(hq.city, code);
    cityKnown = !!found;
  }
  if (!found && code) {
    // Country-level fallback: the capital or largest place GeoNames returns for the country name.
    const country = REGION_NAMES.of(code);
    if (country && country !== code) {
      const results = await search(country, code);
      found = results;
    }
  }
  if (!found) {
    return { ...candidate, headquarters: { ...hq, latitude: null, longitude: null } };
  }
  return {
    ...candidate,
    headquarters: {
      ...hq,
      city: cityKnown ? hq.city : null,
      region: hq.region ?? (cityKnown ? found.admin1 ?? null : null),
      countryCode: code ?? found.country_code ?? null,
      latitude: Math.round(found.latitude * 1e4) / 1e4,
      longitude: Math.round(found.longitude * 1e4) / 1e4,
    },
  };
}
