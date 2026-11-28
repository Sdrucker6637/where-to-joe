import type { ScoredCafe } from "./ranking";

export interface CafeFilters {
  text: string;
  prices: number[];
  /** Only cafes with a definitive (complete) rating. */
  completeOnly: boolean;
  tags: string[];
  savedOnly: boolean;
}

export const emptyFilters = (): CafeFilters => ({
  text: "",
  prices: [],
  completeOnly: false,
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
    if (f.completeOnly && s.score.status !== "definitive") return false;
    for (const tag of f.tags) if (!c.tags.includes(tag)) return false;
    return true;
  });
}
