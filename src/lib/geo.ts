import type { GeoPoint } from "./types";

export const METERS_PER_MILE = 1609.344;
/** Average walking speed (~4.8 km/h) and a street-grid detour factor, used
 *  to estimate walking time without paying for a routing API. */
export const WALK_SPEED_MPS = 1.34;
export const WALK_DETOUR_FACTOR = 1.25;

export const RADIUS_OPTIONS_MI = [0.5, 1, 2, 5, 10] as const;
export type RadiusMiles = (typeof RADIUS_OPTIONS_MI)[number];
export const DEFAULT_RADIUS_MI: RadiusMiles = 1;

export function haversineMeters(a: GeoPoint, b: GeoPoint): number {
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function milesToMeters(mi: number) {
  return mi * METERS_PER_MILE;
}

export function estimateWalkMinutes(meters: number): number {
  return (meters * WALK_DETOUR_FACTOR) / WALK_SPEED_MPS / 60;
}

export function fmtDistance(meters: number | null | undefined): string {
  if (meters === null || meters === undefined || !Number.isFinite(meters)) return "—";
  const mi = meters / METERS_PER_MILE;
  if (mi < 0.1) return `${Math.round(meters * 3.28084)} ft`;
  return `${mi < 10 ? mi.toFixed(1) : Math.round(mi)} mi`;
}

export function fmtWalk(meters: number | null | undefined): string {
  if (meters === null || meters === undefined || !Number.isFinite(meters)) return "";
  const m = estimateWalkMinutes(meters);
  if (m > 90) return "";
  return `~${Math.max(1, Math.round(m))} min walk`;
}

export function distanceTo(
  origin: GeoPoint | null,
  target: { lat: number | null; lng: number | null },
): number | null {
  if (!origin || target.lat === null || target.lng === null) return null;
  return haversineMeters(origin, { lat: target.lat, lng: target.lng });
}

export function isValidLatLng(lat: unknown, lng: unknown): boolean {
  return (
    typeof lat === "number" &&
    typeof lng === "number" &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    Math.abs(lat) <= 90 &&
    Math.abs(lng) <= 180
  );
}
