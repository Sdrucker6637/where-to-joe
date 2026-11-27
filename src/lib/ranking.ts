import { scoreCafe, isRated, type CafeScore, type RatingStatus } from "./scoring";
import type { Cafe, PrimaryCategory } from "./types";

export interface ScoredCafe {
  cafe: Cafe;
  score: CafeScore;
}

export interface RankedCafe extends ScoredCafe {
  /** Competition rank (1, 2, 2, 4) within its tier. */
  rank: number;
  /** The value being ranked on (overall or a category). */
  value: number;
  tier: Exclude<RatingStatus, "insufficient">;
}

export type SortKey = "overall" | PrimaryCategory;

export function scoreAll(cafes: Cafe[]): ScoredCafe[] {
  return cafes.map((cafe) => ({ cafe, score: scoreCafe(cafe) }));
}

function valueFor(s: ScoredCafe, key: SortKey): number | null {
  return key === "overall" ? s.score.overall : s.score.categories[key];
}

/** Tier for a category ranking: a category value is "definitive" when the
 *  value itself is complete (workability needs all six subcategories). */
function tierFor(s: ScoredCafe, key: SortKey): RankedCafe["tier"] {
  if (key === "overall") return s.score.status === "definitive" ? "definitive" : "provisional";
  if (key === "workability") return s.score.workability.complete ? "definitive" : "provisional";
  return "definitive";
}

function compare(a: { value: number; s: ScoredCafe }, b: { value: number; s: ScoredCafe }) {
  if (b.value !== a.value) return b.value - a.value;
  if (b.s.score.ratedCount !== a.s.score.ratedCount)
    return b.s.score.ratedCount - a.s.score.ratedCount;
  return a.s.cafe.name.localeCompare(b.s.cafe.name);
}

function assignRanks(
  list: { value: number; s: ScoredCafe }[],
  tier: RankedCafe["tier"],
): RankedCafe[] {
  const sorted = [...list].sort(compare);
  const out: RankedCafe[] = [];
  sorted.forEach((x, i) => {
    const prev = out[i - 1];
    const rank = prev && prev.value === x.value ? prev.rank : i + 1;
    out.push({ ...x.s, value: x.value, rank, tier });
  });
  return out;
}

export interface Leaderboard {
  definitive: RankedCafe[];
  provisional: RankedCafe[];
  /** Cafes that cannot be ranked on this key yet. */
  unranked: ScoredCafe[];
}

/**
 * Builds a leaderboard. Definitive and provisional entries are ranked in
 * SEPARATE tiers so an incomplete cafe can never outrank, or appear to
 * share standing with, a fully rated one.
 */
export function buildLeaderboard(scored: ScoredCafe[], key: SortKey = "overall"): Leaderboard {
  const definitive: { value: number; s: ScoredCafe }[] = [];
  const provisional: { value: number; s: ScoredCafe }[] = [];
  const unranked: ScoredCafe[] = [];
  for (const s of scored) {
    const v = valueFor(s, key);
    if (!isRated(v)) {
      unranked.push(s);
      continue;
    }
    (tierFor(s, key) === "definitive" ? definitive : provisional).push({ value: v, s });
  }
  return {
    definitive: assignRanks(definitive, "definitive"),
    provisional: assignRanks(provisional, "provisional"),
    unranked: unranked.sort((a, b) => a.cafe.name.localeCompare(b.cafe.name)),
  };
}

export interface Standing {
  rank: number;
  of: number;
  tier: RankedCafe["tier"];
}

export function standingOf(cafeId: string, board: Leaderboard): Standing | null {
  const d = board.definitive.find((r) => r.cafe.id === cafeId);
  if (d) return { rank: d.rank, of: board.definitive.length, tier: "definitive" };
  const p = board.provisional.find((r) => r.cafe.id === cafeId);
  if (p) return { rank: p.rank, of: board.provisional.length, tier: "provisional" };
  return null;
}
