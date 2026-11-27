import {
  DIRECT_CATEGORIES,
  PRIMARY_CATEGORIES,
  WORK_SUBCATEGORIES,
  type Cafe,
  type PrimaryCategory,
  type Score,
  type WorkabilityRatings,
} from "./types";

/**
 * Where to Joe? scoring rules (single source of truth).
 *
 * - Six equally weighted primary categories, each 0–10:
 *   coffee, food, atmosphere, service, value, workability.
 * - Overall = arithmetic mean of the RATED primary categories. No weights,
 *   no rounding of intermediate values. Missing categories are excluded from
 *   the mean — never counted as zero.
 * - Workability = arithmetic mean of its RATED subcategories (seating,
 *   outlets, wifi, noise, table space, time friendliness).
 * - Completeness policy:
 *     • Workability counts as a rated primary category once at least
 *       MIN_WORK_SUBS_FOR_CATEGORY of its six subcategories are rated; it is
 *       "complete" only with all six.
 *     • "definitive": all six primary categories rated AND workability
 *       complete → eligible for the definitive overall leaderboard.
 *     • "provisional": at least MIN_CATEGORIES_PROVISIONAL primary
 *       categories rated → shown in a separate, clearly-marked provisional
 *       leaderboard, never interleaved with definitive ranks.
 *     • "insufficient": fewer than that → no overall score is published.
 */

export const MIN_CATEGORIES_PROVISIONAL = 4;
export const MIN_WORK_SUBS_FOR_CATEGORY = 4;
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

export interface WorkabilityResult {
  /** Unrounded mean of rated subcategories, or null when none are rated. */
  score: number | null;
  ratedCount: number;
  total: number;
  complete: boolean;
  /** Whether workability has enough data to count as a rated primary category. */
  countsAsCategory: boolean;
}

export function workabilityResult(w: WorkabilityRatings): WorkabilityResult {
  const values = WORK_SUBCATEGORIES.map((k) => w[k]?.score).filter(isRated);
  const score = mean(values);
  return {
    score,
    ratedCount: values.length,
    total: WORK_SUBCATEGORIES.length,
    complete: values.length === WORK_SUBCATEGORIES.length,
    countsAsCategory: values.length >= MIN_WORK_SUBS_FOR_CATEGORY,
  };
}

export interface CafeScore {
  overall: number | null;
  status: RatingStatus;
  /** Per primary category value; null when not rated (or workability below threshold). */
  categories: Record<PrimaryCategory, number | null>;
  ratedCount: number;
  total: number;
  workability: WorkabilityResult;
}

export function scoreCafe(cafe: Pick<Cafe, "ratings" | "workability">): CafeScore {
  const work = workabilityResult(cafe.workability);
  const categories = {} as Record<PrimaryCategory, number | null>;
  for (const c of DIRECT_CATEGORIES) {
    const v = cafe.ratings[c];
    categories[c] = isRated(v) ? v : null;
  }
  categories.workability = work.countsAsCategory ? work.score : null;

  const rated = PRIMARY_CATEGORIES.map((c) => categories[c]).filter(isRated);
  const ratedCount = rated.length;

  let status: RatingStatus;
  if (ratedCount === PRIMARY_CATEGORIES.length && work.complete) status = "definitive";
  else if (ratedCount >= MIN_CATEGORIES_PROVISIONAL) status = "provisional";
  else status = "insufficient";

  return {
    overall: status === "insufficient" ? null : mean(rated),
    status,
    categories,
    ratedCount,
    total: PRIMARY_CATEGORIES.length,
    workability: work,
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
