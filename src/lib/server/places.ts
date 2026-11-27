import type { GoogleInfo, PlacePhotoRef, PlaceResult } from "../types";
import { classifyPlace, NEARBY_EXCLUDED_PRIMARY_TYPES } from "../classify";
import { cached } from "./cache";

const BASE = "https://places.googleapis.com/v1";
const DAY = 24 * 60 * 60 * 1000;

export class PlacesError extends Error {
  constructor(
    message: string,
    public status: number,
    public code: "not_configured" | "upstream" | "bad_request" = "upstream",
  ) {
    super(message);
  }
}

export function apiKey(): string {
  const k = process.env.GOOGLE_PLACES_API_KEY;
  if (!k) throw new PlacesError("Google Places isn't configured on this server (GOOGLE_PLACES_API_KEY).", 503, "not_configured");
  return k;
}

const PRICE: Record<string, number> = {
  PRICE_LEVEL_FREE: 0,
  PRICE_LEVEL_INEXPENSIVE: 1,
  PRICE_LEVEL_MODERATE: 2,
  PRICE_LEVEL_EXPENSIVE: 3,
  PRICE_LEVEL_VERY_EXPENSIVE: 4,
};

interface RawComponent {
  longText?: string;
  shortText?: string;
  types?: string[];
}
interface RawPhoto {
  name?: string;
  widthPx?: number;
  heightPx?: number;
  authorAttributions?: { displayName?: string; uri?: string }[];
}
interface RawPlace {
  id?: string;
  displayName?: { text?: string };
  formattedAddress?: string;
  shortFormattedAddress?: string;
  location?: { latitude?: number; longitude?: number };
  addressComponents?: RawComponent[];
  priceLevel?: string;
  rating?: number;
  userRatingCount?: number;
  types?: string[];
  primaryType?: string;
  googleMapsUri?: string;
  photos?: RawPhoto[];
  businessStatus?: string;
  websiteUri?: string;
  nationalPhoneNumber?: string;
  internationalPhoneNumber?: string;
  regularOpeningHours?: { weekdayDescriptions?: string[] };
  editorialSummary?: { text?: string };
}

function component(p: RawPlace, ...types: string[]): string {
  for (const t of types) {
    const c = (p.addressComponents || []).find((x) => (x.types || []).includes(t));
    if (c?.longText) return c.longText;
  }
  return "";
}

function shapePhoto(ph: RawPhoto | undefined): PlacePhotoRef | null {
  if (!ph?.name) return null;
  return {
    name: ph.name,
    widthPx: ph.widthPx,
    heightPx: ph.heightPx,
    attributions: (ph.authorAttributions || []).map((a) => ({ displayName: a.displayName || "", uri: a.uri })),
  };
}

export function shapePlace(p: RawPlace): PlaceResult {
  return {
    placeId: p.id || "",
    name: p.displayName?.text || "",
    address: p.formattedAddress || "",
    neighborhood: component(p, "neighborhood", "sublocality_level_1", "sublocality"),
    city: component(p, "locality", "postal_town", "administrative_area_level_2"),
    lat: p.location?.latitude ?? null,
    lng: p.location?.longitude ?? null,
    priceLevel: p.priceLevel && p.priceLevel in PRICE ? PRICE[p.priceLevel] : null,
    rating: typeof p.rating === "number" ? p.rating : null,
    userRatingCount: typeof p.userRatingCount === "number" ? p.userRatingCount : null,
    types: p.types || [],
    primaryType: p.primaryType || undefined,
    mapsUri: p.googleMapsUri || (p.id ? `https://www.google.com/maps/place/?q=place_id:${p.id}` : ""),
    photo: shapePhoto(p.photos?.[0]),
    businessStatus: p.businessStatus || "",
  };
}

const LIST_FIELDS = [
  "id",
  "displayName",
  "formattedAddress",
  "location",
  "addressComponents",
  "priceLevel",
  "rating",
  "userRatingCount",
  "types",
  "primaryType",
  "googleMapsUri",
  "photos",
  "businessStatus",
];

async function googlePost(path: string, body: unknown, fields: string[]): Promise<RawPlace[]> {
  const r = await fetch(`${BASE}/${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": apiKey(),
      "X-Goog-FieldMask": fields.map((f) => `places.${f}`).join(","),
    },
    body: JSON.stringify(body),
    cache: "no-store",
  });
  if (!r.ok) {
    console.error(`[places] ${path} failed`, r.status, (await r.text()).slice(0, 300));
    throw new PlacesError("Google Places request failed. Please try again.", 502);
  }
  const data = (await r.json()) as { places?: RawPlace[] };
  return data.places || [];
}

const round = (n: number, d = 3) => n.toFixed(d);

/** Text search for cafes (or any place when kind === "any", used for
 *  locating a starting point). Biased — not restricted — to the center. */
export async function searchText(opts: {
  query: string;
  lat: number;
  lng: number;
  radiusMeters: number;
  kind: "cafe" | "any";
}): Promise<PlaceResult[]> {
  const q = opts.query.trim().replace(/\s+/g, " ");
  if (!q) throw new PlacesError("Missing search text.", 400, "bad_request");
  const radius = Math.min(Math.max(opts.radiusMeters, 100), 50000);
  const key = `text2|${opts.kind}|${q.toLowerCase()}|${round(opts.lat, 2)},${round(opts.lng, 2)}|${Math.round(radius / 500)}`;
  const results = await cached(key, DAY, async () => {
    const fields = opts.kind === "any" ? ["id", "displayName", "formattedAddress", "location", "addressComponents", "types"] : LIST_FIELDS;
    const raw = await googlePost(
      "places:searchText",
      {
        textQuery: q,
        maxResultCount: opts.kind === "any" ? 6 : 12,
        locationBias: { circle: { center: { latitude: opts.lat, longitude: opts.lng }, radius } },
      },
      fields,
    );
    const list = raw.filter((p) => !/^CLOSED_PERMANENTLY/.test(p.businessStatus || "")).map(shapePlace);
    return list;
  });
  if (opts.kind !== "cafe") return results;
  // Classified at read time (not cached) so rule changes apply immediately.
  // Non-cafes are kept but flagged, last: someone searching for a cafe by
  // name that Google mis-types can still correct the classification.
  const flagged = results.map((p) => {
    const v = classifyPlace(p);
    return { ...p, isCafe: v.isCafe, classReason: v.reason };
  });
  return [...flagged.filter((p) => p.isCafe), ...flagged.filter((p) => !p.isCafe)];
}

/** Cafes within a circle around the starting location.
 *
 *  Google returns at most 20 places per request, so two rankings (nearest
 *  and most popular) are merged to give random discovery a deeper pool.
 *  Fuel, convenience, grocery and fast-food businesses are excluded in the
 *  query itself, then every result is run through the shared cafe
 *  classifier — only qualifying cafes are returned. */
export async function searchNearby(opts: { lat: number; lng: number; radiusMeters: number }): Promise<PlaceResult[]> {
  const radius = Math.min(Math.max(opts.radiusMeters, 100), 50000);
  const key = `nearby2|${round(opts.lat)},${round(opts.lng)}|${Math.round(radius)}`;
  const all = await cached(key, DAY, async () => {
    const query = (rankPreference: "DISTANCE" | "POPULARITY") =>
      googlePost(
        "places:searchNearby",
        {
          includedTypes: ["cafe", "coffee_shop", "bakery"],
          excludedPrimaryTypes: NEARBY_EXCLUDED_PRIMARY_TYPES,
          maxResultCount: 20,
          rankPreference,
          locationRestriction: { circle: { center: { latitude: opts.lat, longitude: opts.lng }, radius } },
        },
        LIST_FIELDS,
      );
    const [near, popular] = await Promise.all([query("DISTANCE"), query("POPULARITY")]);
    const seen = new Set<string>();
    const merged: PlaceResult[] = [];
    for (const p of [...near, ...popular]) {
      if (!p.id || seen.has(p.id) || p.businessStatus === "CLOSED_PERMANENTLY") continue;
      seen.add(p.id);
      merged.push(shapePlace(p));
    }
    return merged;
  });
  return all.filter((p) => classifyPlace(p).isCafe);
}

export interface PlaceDetails extends PlaceResult {
  google: GoogleInfo;
}

export async function placeDetails(placeId: string): Promise<PlaceDetails> {
  if (!/^[A-Za-z0-9_-]{10,300}$/.test(placeId)) throw new PlacesError("Invalid place id.", 400, "bad_request");
  return cached(`details2|${placeId}`, 3 * DAY, async () => {
    const fields = [
      ...LIST_FIELDS,
      "websiteUri",
      "nationalPhoneNumber",
      "regularOpeningHours",
      "editorialSummary",
    ];
    const r = await fetch(`${BASE}/places/${placeId}`, {
      headers: { "X-Goog-Api-Key": apiKey(), "X-Goog-FieldMask": fields.join(",") },
      cache: "no-store",
    });
    if (r.status === 404) throw new PlacesError("Google has no place with that id.", 404, "bad_request");
    if (!r.ok) {
      console.error("[places] details failed", r.status, (await r.text()).slice(0, 300));
      throw new PlacesError("Google Places request failed. Please try again.", 502);
    }
    const p = (await r.json()) as RawPlace;
    const shaped = shapePlace(p);
    return {
      ...shaped,
      google: {
        rating: shaped.rating,
        userRatingCount: shaped.userRatingCount,
        mapsUri: shaped.mapsUri,
        website: p.websiteUri || "",
        phone: p.nationalPhoneNumber || "",
        openingHours: p.regularOpeningHours?.weekdayDescriptions || [],
        businessStatus: shaped.businessStatus,
        editorialSummary: p.editorialSummary?.text || "",
        types: shaped.types,
        primaryType: shaped.primaryType,
        photos: (p.photos || []).slice(0, 6).map(shapePhoto).filter((x): x is PlacePhotoRef => !!x),
        fetchedAt: Date.now(),
      },
    };
  });
}

/** Resolves a photo resource to a short-lived googleusercontent URL so the
 *  API key never reaches the browser. */
export async function photoUrl(name: string, maxWidth: number): Promise<string> {
  if (!/^places\/[A-Za-z0-9_-]+\/photos\/[A-Za-z0-9_-]+$/.test(name)) throw new PlacesError("Invalid photo name.", 400, "bad_request");
  const w = Math.min(Math.max(Math.round(maxWidth), 64), 1600);
  return cached(
    `photo|${name}|${w}`,
    DAY / 2,
    async () => {
      const r = await fetch(`${BASE}/${name}/media?maxWidthPx=${w}&skipHttpRedirect=true&key=${apiKey()}`, { cache: "no-store" });
      if (!r.ok) {
        console.error("[places] photo failed", r.status);
        throw new PlacesError("Photo unavailable.", r.status === 404 ? 404 : 502);
      }
      const d = (await r.json()) as { photoUri?: string };
      if (!d.photoUri) throw new PlacesError("Photo unavailable.", 502);
      return d.photoUri;
    },
    { shared: false },
  );
}
