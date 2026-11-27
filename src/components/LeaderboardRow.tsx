"use client";

import Link from "next/link";
import { CATEGORY_META } from "@/lib/categories";
import { distanceTo, fmtDistance, fmtWalk } from "@/lib/geo";
import { useLocation } from "@/lib/location-context";
import type { RankedCafe, ScoredCafe, SortKey } from "@/lib/ranking";
import { fmtScore, isRated } from "@/lib/scoring";
import { DIRECT_CATEGORIES, type DirectCategory } from "@/lib/types";
import CafeImage from "./CafeImage";
import { CompareToggle, SaveButton } from "./CafeActions";
import { ScoreNumeral, StatusTag } from "./Score";

/** Top two rated direct categories — the cafe's strengths at a glance. */
export function highlights(s: ScoredCafe, exclude?: SortKey): { key: DirectCategory; value: number }[] {
  return DIRECT_CATEGORIES.filter((k) => k !== exclude)
    .map((k) => ({ key: k, value: s.score.categories[k] }))
    .filter((x): x is { key: DirectCategory; value: number } => isRated(x.value))
    .sort((a, b) => b.value - a.value)
    .slice(0, 2);
}

export function placeLine(c: ScoredCafe["cafe"]) {
  return [c.neighborhood, c.city].filter(Boolean).join(", ") || c.address || "Location not set";
}

export default function LeaderboardRow({ entry, sortKey = "overall", featured = false }: { entry: RankedCafe; sortKey?: SortKey; featured?: boolean }) {
  const { location } = useLocation();
  const { cafe, score } = entry;
  const d = distanceTo(location, cafe);
  const work = score.categories.workability;
  const provisional = entry.tier === "provisional";

  return (
    <li className="group relative">
      <Link
        href={`/cafe/${cafe.id}`}
        className={`grid items-center gap-x-4 border-b border-line py-4 transition-colors hover:bg-paper ${
          featured ? "grid-cols-[2.25rem_6.5rem_1fr_auto] sm:grid-cols-[3rem_10rem_1fr_auto] sm:py-6" : "grid-cols-[2.25rem_4.25rem_1fr_auto] sm:grid-cols-[3rem_5.5rem_1fr_auto]"
        }`}
        data-testid="leaderboard-row"
      >
        <span className={`num text-center font-serif ${featured ? "text-4xl" : "text-2xl"} ${provisional ? "text-muted" : "text-espresso"}`}>
          {entry.rank}
        </span>
        <CafeImage cafe={cafe} width={featured ? 480 : 240} className={featured ? "aspect-[4/3] w-full" : "aspect-[4/3] w-full"} />
        <div className="min-w-0">
          <h3 className={`truncate font-serif leading-tight ${featured ? "text-2xl sm:text-[28px]" : "text-lg sm:text-xl"}`}>{cafe.name}</h3>
          <p className="truncate text-[13px] text-muted">
            {placeLine(cafe)}
            {d !== null && (
              <>
                {" · "}
                <span className="num">{fmtDistance(d)}</span>
                {fmtWalk(d) && <span className="hidden sm:inline"> · {fmtWalk(d)}</span>}
              </>
            )}
          </p>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px] text-roast">
            <span className="num">
              <span className="text-muted">Work</span> <span className="font-semibold text-espresso">{fmtScore(work)}</span>
              {isRated(work) && !score.workability.complete && <span className="text-clay" title="Some workability details unrated">*</span>}
            </span>
            {highlights(entry, sortKey).map((h) => (
              <span key={h.key} className="num hidden sm:inline">
                <span className="text-muted">{CATEGORY_META[h.key].label}</span> <span className="font-semibold text-espresso">{fmtScore(h.value)}</span>
              </span>
            ))}
            {provisional && sortKey === "overall" && <StatusTag status={score.status} rated={score.ratedCount} total={score.total} workRated={score.workability.ratedCount} />}
          </div>
        </div>
        <div className="flex flex-col items-end gap-1 text-right">
          <ScoreNumeral value={entry.value} status={provisional ? "provisional" : "definitive"} size={featured ? "lg" : "md"} />
          <span className="label !text-[10px]">{sortKey === "overall" ? "Overall" : CATEGORY_META[sortKey].label}</span>
        </div>
      </Link>
      <div className="absolute right-0 top-1 hidden gap-0.5 group-focus-within:flex group-hover:flex">
        <SaveButton cafe={cafe} />
        <CompareToggle cafe={cafe} />
      </div>
    </li>
  );
}
