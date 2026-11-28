import { PRIMARY_CATEGORIES, WORK_SUBCATEGORIES, type Cafe, type DirectRatings, type WorkabilityRatings } from "./types";

export const newId = (prefix: string) =>
  `${prefix}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

export function emptyRatings(): DirectRatings {
  return Object.fromEntries(PRIMARY_CATEGORIES.map((c) => [c, null])) as DirectRatings;
}

export function emptyWorkability(): WorkabilityRatings {
  return Object.fromEntries(
    WORK_SUBCATEGORIES.map((k) => [k, { score: null, note: "" }]),
  ) as WorkabilityRatings;
}

export function newCafe(partial: Partial<Cafe> & { name: string }): Cafe {
  const now = Date.now();
  return {
    id: newId("c"),
    placeId: null,
    address: "",
    neighborhood: "",
    city: "",
    lat: null,
    lng: null,
    priceLevel: null,
    ratings: emptyRatings(),
    workNote: "",
    // Written empty so records stay valid under the older Firestore rules.
    workability: emptyWorkability(),
    tags: [],
    saved: false,
    savedAt: null,
    google: null,
    createdAt: now,
    updatedAt: now,
    ratedAt: null,
    ...partial,
  };
}

const LEGACY_LABELS: Record<(typeof WORK_SUBCATEGORIES)[number], string> = {
  seating: "Seating",
  outlets: "Outlets",
  wifi: "Wi-Fi",
  noise: "Noise",
  tableSpace: "Tables",
  timeFriendliness: "Staying",
};

/** Folds the old per-detail workability notes into one note, so nothing
 *  written under the old six-detail system is lost. */
export function legacyWorkNote(w: Partial<WorkabilityRatings> | undefined): string {
  if (!w) return "";
  return WORK_SUBCATEGORIES.map((k) => {
    const note = w[k]?.note?.trim();
    return note ? `${LEGACY_LABELS[k]}: ${note}` : "";
  })
    .filter(Boolean)
    .join(". ");
}

/** Defensive normalization for records read from storage (older or partial docs). */
export function normalizeCafe(raw: Partial<Cafe> & { id: string }): Cafe {
  const base = newCafe({ name: raw.name || "Untitled cafe" });
  const ratings = { ...base.ratings, ...(raw.ratings || {}) };
  const workability = { ...base.workability };
  for (const k of WORK_SUBCATEGORIES) {
    const r = raw.workability?.[k];
    if (r) workability[k] = { score: typeof r.score === "number" ? r.score : null, note: r.note || "" };
  }
  return {
    ...base,
    ...raw,
    ratings,
    workability,
    workNote: typeof raw.workNote === "string" ? raw.workNote : legacyWorkNote(raw.workability),
    tags: Array.isArray(raw.tags) ? raw.tags : [],
    google: raw.google ?? null,
  } as Cafe;
}
