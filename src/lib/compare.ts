import { isRated } from "./scoring";

/** Indices of the best values; missing values never win and never count
 *  as zero. Returns [] when fewer than two values are present. */
export function winners(values: (number | null)[], better: "higher" | "lower" = "higher"): number[] {
  const present = values.map((v, i) => ({ v, i })).filter((x): x is { v: number; i: number } => isRated(x.v));
  if (present.length < 2) return [];
  const best = better === "higher" ? Math.max(...present.map((x) => x.v)) : Math.min(...present.map((x) => x.v));
  const w = present.filter((x) => x.v === best).map((x) => x.i);
  // Everyone tied → no meaningful winner.
  return w.length === present.length ? [] : w;
}
