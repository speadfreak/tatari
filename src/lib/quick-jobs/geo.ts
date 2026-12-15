/**
 * Location privacy primitives for Quick Jobs.
 *
 * Rules (documented in docs/SECURITY_PRIVACY.md):
 *  - Coordinates are CONSENT-GATED, used only for matching.
 *  - Stored APPROXIMATE: rounded to 0.01° (~1.1 km cell) — never exact.
 *  - Users who decline GPS pick a sub-city/woreda instead (safe default).
 *  - Exact addresses are shared only with the confirmed counterparty,
 *    after confirmation, via the location note field.
 *  - Continuous tracking does not exist in Tatari.
 */

/** Round to ~1.1 km cell (0.01°). Never store exact coordinates. */
export function approximate(lat?: number | null, lng?: number | null): { lat: number; lng: number } | null {
  if (typeof lat !== "number" || typeof lng !== "number") return null;
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;
  return { lat: Math.round(lat * 100) / 100, lng: Math.round(lng * 100) / 100 };
}

/** Haversine distance in km between two approximate points. */
export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(a)));
}

/**
 * Distance between a worker's approximate point and a job's approximate
 * point. Either side missing coordinates → null (sub-city text match is
 * used instead by the matcher).
 */
export function distanceKm(
  a: { approxLat?: number | null; approxLng?: number | null },
  b: { approxLat?: number | null; approxLng?: number | null },
): number | null {
  if (a.approxLat == null || a.approxLng == null || b.approxLat == null || b.approxLng == null) return null;
  return haversineKm(a.approxLat, a.approxLng, b.approxLat, b.approxLng);
}

/** Rough travel-time estimate for Addis Ababa conditions (km → minutes). */
export function travelMinutes(km: number | null): number | null {
  if (km == null) return null;
  return Math.max(5, Math.round(km * 4)); // ~15 km/h effective city speed + walk
}

/**
 * Addis Ababa sub-city list — the safe, no-GPS location picker.
 * Kept in code (stable geography), labels bilingual in the UI dictionary.
 */
export const SUB_CITIES = [
  "Addis Ketema",
  "Akaky Kaliti",
  "Arada",
  "Bole",
  "Gullele",
  "Kirkos",
  "Kolfe Keranio",
  "Lideta",
  "Nifas Silk-Lafto",
  "Yeka",
  "Lemi Kura",
] as const;
