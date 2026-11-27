import type { Cafe, CafePhoto, Visit } from "../types";

export type Unsubscribe = () => void;
export type ErrorHandler = (e: Error) => void;

/**
 * Field-scoped patch. Keys may be dotted paths ("ratings.coffee",
 * "workability.wifi.note") so concurrent editors touching different fields
 * never overwrite each other — the same anti-clobber goal the bar app solved
 * with transactions, achieved here with per-document, per-field updates.
 */
export type CafePatch = Record<string, unknown>;

export interface DataStore {
  readonly mode: "firestore" | "local";
  subscribeCafes(onData: (cafes: Cafe[]) => void, onError: ErrorHandler): Unsubscribe;
  createCafe(cafe: Cafe): Promise<void>;
  updateCafe(id: string, patch: CafePatch): Promise<void>;
  deleteCafe(id: string): Promise<void>;
  subscribeVisits(cafeId: string, onData: (v: Visit[]) => void, onError: ErrorHandler): Unsubscribe;
  saveVisit(visit: Visit): Promise<void>;
  deleteVisit(id: string): Promise<void>;
  subscribePhotos(cafeId: string, onData: (p: CafePhoto[]) => void, onError: ErrorHandler): Unsubscribe;
  addPhoto(photo: CafePhoto): Promise<void>;
  deletePhoto(id: string): Promise<void>;
}

/** Collection names — all prefixed so cafe data can never collide with the
 *  bar app's collections, even if both live in one Firebase project. */
export const COLLECTIONS = {
  cafes: "wtj_cafes",
  visits: "wtj_visits",
  photos: "wtj_photos",
  placesCache: "wtj_placesCache",
} as const;

/** Applies a dotted-path patch to a plain object (used by the local store). */
export function applyPatch<T extends object>(obj: T, patch: CafePatch): T {
  const out = structuredClone(obj) as Record<string, unknown>;
  for (const [path, value] of Object.entries(patch)) {
    const parts = path.split(".");
    let cur = out;
    for (let i = 0; i < parts.length - 1; i++) {
      const next = cur[parts[i]];
      if (typeof next !== "object" || next === null) cur[parts[i]] = {};
      cur = cur[parts[i]] as Record<string, unknown>;
    }
    cur[parts[parts.length - 1]] = value;
  }
  return out as T;
}
