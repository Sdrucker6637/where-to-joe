"use client";

import type { GoogleInfo, PlaceResult } from "./types";

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public code?: string,
  ) {
    super(message);
  }
}

// Session-level response cache + in-flight de-duplication, so re-renders,
// React strict-mode double effects and tab switches don't re-bill Google.
const TTL = 10 * 60 * 1000;
const memo = new Map<string, { at: number; data: unknown }>();
const inflight = new Map<string, Promise<unknown>>();

async function getJson<T>(url: string): Promise<T> {
  const hit = memo.get(url);
  if (hit && Date.now() - hit.at < TTL) return hit.data as T;
  const pending = inflight.get(url);
  if (pending) return pending as Promise<T>;
  const p = (async () => {
    let r: Response;
    try {
      r = await fetch(url);
    } catch {
      throw new ApiError("Network error — check your connection and try again.", 0, "network");
    }
    const body = (await r.json().catch(() => ({}))) as { error?: string; code?: string };
    if (!r.ok) throw new ApiError(body.error || `Request failed (${r.status})`, r.status, body.code);
    memo.set(url, { at: Date.now(), data: body });
    return body as T;
  })();
  inflight.set(url, p);
  try {
    return await p;
  } finally {
    inflight.delete(url);
  }
}

const qs = (o: Record<string, string | number>) =>
  new URLSearchParams(Object.entries(o).map(([k, v]) => [k, String(v)])).toString();

export async function searchCafesOnGoogle(q: string, lat: number, lng: number, radius: number) {
  return (await getJson<{ results: PlaceResult[] }>(`/api/places/search?${qs({ q, lat, lng, radius: Math.round(radius) })}`)).results;
}

export async function nearbyCafesOnGoogle(lat: number, lng: number, radius: number) {
  return (
    await getJson<{ results: PlaceResult[] }>(
      `/api/places/nearby?${qs({ lat: lat.toFixed(4), lng: lng.toFixed(4), radius: Math.round(radius) })}`,
    )
  ).results;
}

export async function geocode(q: string, near?: { lat: number; lng: number }) {
  const params: Record<string, string | number> = { q };
  if (near) Object.assign(params, { lat: near.lat.toFixed(3), lng: near.lng.toFixed(3) });
  return (await getJson<{ results: PlaceResult[] }>(`/api/geocode?${qs(params)}`)).results;
}

export async function placeDetails(placeId: string) {
  return (await getJson<{ place: PlaceResult & { google: GoogleInfo } }>(`/api/places/details?${qs({ id: placeId })}`)).place;
}

export const photoSrc = (name: string, w = 640) => `/api/places/photo?${qs({ name, w })}`;
