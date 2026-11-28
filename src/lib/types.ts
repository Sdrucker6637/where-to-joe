// ---------- Cafe domain model ----------

export const PRIMARY_CATEGORIES = [
  "coffee",
  "food",
  "atmosphere",
  "service",
  "value",
  "workability",
] as const;
export type PrimaryCategory = (typeof PRIMARY_CATEGORIES)[number];

/** The five categories other than workability (used where workability gets
 *  its own treatment, e.g. "strongest at" labels). Every category, workability
 *  included, is now rated directly with one 0–10 score. */
export const DIRECT_CATEGORIES = [
  "coffee",
  "food",
  "atmosphere",
  "service",
  "value",
] as const;
export type DirectCategory = (typeof DIRECT_CATEGORIES)[number];

/** Legacy: workability used to be the mean of these six details. Kept only to
 *  read old records (their notes are folded into `workNote`); no longer scored. */
export const WORK_SUBCATEGORIES = [
  "seating",
  "outlets",
  "wifi",
  "noise",
  "tableSpace",
  "timeFriendliness",
] as const;
export type WorkSubcategory = (typeof WORK_SUBCATEGORIES)[number];

/** A 0–10 score, or null when not yet rated. Missing is never zero. */
export type Score = number | null;

export interface WorkSubRating {
  score: Score;
  note: string;
}

/** One 0–10 score per category, workability included. */
export type DirectRatings = Record<PrimaryCategory, Score>;
export type WorkabilityRatings = Record<WorkSubcategory, WorkSubRating>;

export interface PlacePhotoRef {
  /** Places API (New) photo resource name: places/{id}/photos/{ref} */
  name: string;
  widthPx?: number;
  heightPx?: number;
  attributions: { displayName: string; uri?: string }[];
}

/** Google Places facts, stored separately from Where to Joe?'s own ratings. */
export interface GoogleInfo {
  rating: number | null;
  userRatingCount: number | null;
  mapsUri: string;
  website: string;
  phone: string;
  openingHours: string[];
  businessStatus: string;
  editorialSummary: string;
  types: string[];
  /** Google's single best-fit type (e.g. "coffee_shop", "gas_station"). */
  primaryType?: string;
  photos: PlacePhotoRef[];
  fetchedAt: number;
}

export type ClassOverride = "cafe" | "not_cafe" | null;

export interface Cafe {
  id: string;
  name: string;
  placeId: string | null;
  address: string;
  neighborhood: string;
  city: string;
  lat: number | null;
  lng: number | null;
  /** 0 (free) – 4 (very expensive); null when unknown. */
  priceLevel: number | null;
  ratings: DirectRatings;
  /** Free-text note on workability (Wi-Fi, outlets, seating, noise…). */
  workNote: string;
  /** Legacy six-detail workability. Read-only: kept so old records load; not scored. */
  workability: WorkabilityRatings;
  /** Manually entered characteristics, e.g. "pour-over", "pastries". */
  tags: string[];
  saved: boolean;
  savedAt: number | null;
  google: GoogleInfo | null;
  /** Manual correction of the automatic cafe classification; null = automatic. */
  classOverride?: ClassOverride;
  createdAt: number;
  updatedAt: number;
  ratedAt: number | null;
}

export interface Visit {
  id: string;
  cafeId: string;
  /** ISO date (yyyy-mm-dd) */
  date: string;
  notes: string;
  observations: string;
  reasonsToReturn: string;
  createdAt: number;
}

export interface CafePhoto {
  id: string;
  cafeId: string;
  visitId: string | null;
  /** Client-downscaled JPEG data URL (kept well under Firestore's 1 MiB doc cap). */
  dataUrl: string;
  caption: string;
  createdAt: number;
}

/** A Google Places result shaped for the client. */
export interface PlaceResult {
  placeId: string;
  name: string;
  address: string;
  neighborhood: string;
  city: string;
  lat: number | null;
  lng: number | null;
  priceLevel: number | null;
  rating: number | null;
  userRatingCount: number | null;
  types: string[];
  primaryType?: string;
  mapsUri: string;
  photo: PlacePhotoRef | null;
  businessStatus: string;
  /** Set by the server on text-search results: false = not counted as a cafe. */
  isCafe?: boolean;
  classReason?: string;
}

export interface GeoPoint {
  lat: number;
  lng: number;
}

export interface StartLocation extends GeoPoint {
  id: string;
  label: string;
  address: string;
  source: "default" | "search" | "device" | "saved";
}
