import type { GoogleInfo, PlacePhotoRef, PlaceResult } from "../types";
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

export const CAFE_TYPES = ["cafe", "coffee_shop", "tea_house", "bakery", "cafeteria", "dessert_shop", "breakfast_restaurant", "brunch_restaurant"];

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
  const key = `text|${opts.kind}|${q.toLowerCase()}|${round(opts.lat, 2)},${round(opts.lng, 2)}|${Math.round(radius / 500)}`;
  return cached(key, DAY, async () => {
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
    let list = raw.filter((p) => !/^CLOSED_PERMANENTLY/.test(p.businessStatus || "")).map(shapePlace);
    if (opts.kind === "cafe") {
      // Prefer real cafes, but never hide an explicitly named business that
      // Google happens to type differently: cafe-typed results first.
      const isCafe = (p: PlaceResult) => p.types.some((t) => CAFE_TYPES.includes(t));
      list = [...list.filter(isCafe), ...list.filter((p) => !isCafe(p))];
    }
    return list;
  });
}

/** Cafes within a circle around the starting location. */
export async function searchNearby(opts: { lat: number; lng: number; radiusMeters: number }): Promise<PlaceResult[]> {
  const radius = Math.min(Math.max(opts.radiusMeters, 100), 50000);
  const key = `nearby|${round(opts.lat)},${round(opts.lng)}|${Math.round(radius)}`;
  return cached(key, DAY, async () => {
    const raw = await googlePost(
      "places:searchNearby",
      {
        includedTypes: ["cafe", "coffee_shop"],
        maxResultCount: 20,
        rankPreference: radius <= 1700 ? "DISTANCE" : "POPULARITY",
        locationRestriction: { circle: { center: { latitude: opts.lat, longitude: opts.lng }, radius } },
      },
      LIST_FIELDS,
    );
    return raw.filter((p) => p.businessStatus !== "CLOSED_PERMANENTLY").map(shapePlace);
  });
}

export interface PlaceDetails extends PlaceResult {
  google: GoogleInfo;
}

export async function placeDetails(placeId: string): Promise<PlaceDetails> {
  if (!/^[A-Za-z0-9_-]{10,300}$/.test(placeId)) throw new PlacesError("Invalid place id.", 400, "bad_request");
  return cached(`details|${placeId}`, 3 * DAY, async () => {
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
