import { NextResponse } from "next/server";
import { PlacesError } from "./places";

export function errorResponse(e: unknown) {
  if (e instanceof PlacesError) {
    return NextResponse.json({ error: e.message, code: e.code }, { status: e.status });
  }
  console.error("[api] unexpected error", e);
  return NextResponse.json({ error: "Something went wrong talking to Google Places.", code: "upstream" }, { status: 500 });
}

export function num(v: string | null): number | null {
  if (v === null || v.trim() === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

export function requireLatLng(sp: URLSearchParams) {
  const lat = num(sp.get("lat"));
  const lng = num(sp.get("lng"));
  if (lat === null || lng === null || Math.abs(lat) > 90 || Math.abs(lng) > 180)
    throw new PlacesError("A valid lat/lng is required.", 400, "bad_request");
  return { lat, lng };
}

/** Lets Vercel's CDN absorb repeat requests for the same parameters. */
export const CDN_CACHE = { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" };
