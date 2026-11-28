import { PRIMARY_CATEGORIES, type Cafe, type PrimaryCategory, type Score } from "./types";

/**
 * Where to Joe? scoring rules (single source of truth).
 *
 * - Six equally weighted categories, each one 0–10 score rated by hand:
 *   coffee, food, atmosphere, service, value, workability.
 * - Overall = arithmetic mean of the RATED categories. No weights, no
 *   rounding of intermediate values. Missing categories are excluded from
 *   the mean — never counted as zero.
 * - Completeness policy:
 *     • "definitive": all six categories rated → eligible for the
 *       definitive overall leaderboard.
 *     • "provisional": at least MIN_CATEGORIES_PROVISIONAL categories rated →
 *       shown in a separate, clearly-marked provisional leaderboard, never
 *       interleaved with definitive ranks.
 *     • "insufficient": fewer than that → no overall score is published.
 */

export const MIN_CATEGORIES_PROVISIONAL = 4;
export const SCORE_MIN = 0;
export const SCORE_MAX = 10;

export type RatingStatus = "definitive" | "provisional" | "insufficient";

export function isRated(v: Score | undefined): v is number {
  return typeof v === "number" && Number.isFinite(v);
}

export function clampScore(v: number): number {
  return Math.min(SCORE_MAX, Math.max(SCORE_MIN, v));
}

export function mean(values: number[]): number | null {
  if (values.length === 0) return null;
  let sum = 0;
  for (const v of values) sum += v;
  return sum / values.length;
}

export interface CafeScore {
  overall: number | null;
  status: RatingStatus;
  /** Per category value; null when not rated. */
  categories: Record<PrimaryCategory, number | null>;
  ratedCount: number;
  total: number;
}

export function scoreCafe(cafe: Pick<Cafe, "ratings">): CafeScore {
  const categories = {} as Record<PrimaryCategory, number | null>;
  for (const c of PRIMARY_CATEGORIES) {
    const v = cafe.ratings[c];
    categories[c] = isRated(v) ? v : null;
  }
  const rated = PRIMARY_CATEGORIES.map((c) => categories[c]).filter(isRated);
  const ratedCount = rated.length;

  let status: RatingStatus;
  if (ratedCount === PRIMARY_CATEGORIES.length) status = "definitive";
  else if (ratedCount >= MIN_CATEGORIES_PROVISIONAL) status = "provisional";
  else status = "insufficient";

  return {
    overall: status === "insufficient" ? null : mean(rated),
    status,
    categories,
    ratedCount,
    total: PRIMARY_CATEGORIES.length,
  };
}

/** Display a score to exactly one decimal place, or an em dash when missing. */
export function fmtScore(v: number | null | undefined): string {
  return isRated(v) ? v.toFixed(1) : "—";
}

/** Parse a user-entered score; empty → null, otherwise clamped 0–10 to 0.1. */
export function parseScoreInput(raw: string): Score {
  const t = raw.trim();
  if (t === "") return null;
  const n = Number(t);
  if (!Number.isFinite(n)) return null;
  return Math.round(clampScore(n) * 10) / 10;
}
