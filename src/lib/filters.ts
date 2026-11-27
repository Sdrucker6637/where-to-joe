import type { ScoredCafe } from "./ranking";
import { isRated } from "./scoring";
import type { WorkSubcategory } from "./types";

export interface CafeFilters {
  text: string;
  prices: number[];
  minOverall: number | null;
  minWorkability: number | null;
  /** Only cafes with a definitive (complete) rating. */
  completeOnly: boolean;
  /** Characteristics derived ONLY from manual ratings (≥ threshold). */
  traits: WorkSubcategory[];
  tags: string[];
  savedOnly: boolean;
}

export const TRAIT_THRESHOLD = 7;

export const TRAIT_LABELS: Partial<Record<WorkSubcategory, string>> = {
  wifi: "Strong Wi-Fi",
  outlets: "Plenty of outlets",
  noise: "Calm for working",
  seating: "Easy seating",
  tableSpace: "Roomy tables",
  timeFriendliness: "Linger-friendly",
};

export const emptyFilters = (): CafeFilters => ({
  text: "",
  prices: [],
  minOverall: null,
  minWorkability: null,
  completeOnly: false,
  traits: [],
  tags: [],
  savedOnly: false,
});

export function normalizeText(s: string) {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[‘’']/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/** Matches every query word against name, neighborhood, address, city,
 *  tags and Google place types. */
export function matchesText(s: ScoredCafe, text: string): boolean {
  const q = normalizeText(text);
  if (!q) return true;
  const c = s.cafe;
  const hay = normalizeText(
    [c.name, c.neighborhood, c.address, c.city, ...c.tags, ...(c.google?.types || []).map((t) => t.replace(/_/g, " "))].join(" "),
  );
  return q.split(" ").every((w) => hay.includes(w));
}

export function applyFilters(list: ScoredCafe[], f: CafeFilters): ScoredCafe[] {
  return list.filter((s) => {
    const c = s.cafe;
    if (!matchesText(s, f.text)) return false;
    if (f.savedOnly && !c.saved) return false;
    if (f.prices.length && (c.priceLevel === null || !f.prices.includes(c.priceLevel))) return false;
    if (f.minOverall !== null && !(isRated(s.score.overall) && s.score.overall >= f.minOverall)) return false;
    if (f.minWorkability !== null) {
      const w = s.score.categories.workability;
      if (!(isRated(w) && w >= f.minWorkability)) return false;
    }
    if (f.completeOnly && s.score.status !== "definitive") return false;
    for (const t of f.traits) {
      const v = c.workability[t]?.score;
      if (!(isRated(v) && v >= TRAIT_THRESHOLD)) return false;
    }
    for (const tag of f.tags) if (!c.tags.includes(tag)) return false;
    return true;
  });
}
