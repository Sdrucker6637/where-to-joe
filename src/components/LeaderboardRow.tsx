"use client";

import Link from "next/link";
import { CATEGORY_META } from "@/lib/categories";
import { distanceTo, fmtDistance, fmtWalk } from "@/lib/geo";
import { useLocation } from "@/lib/location-context";
import type { RankedCafe, ScoredCafe, SortKey } from "@/lib/ranking";
import { isRated } from "@/lib/scoring";
import { DIRECT_CATEGORIES, type DirectCategory } from "@/lib/types";
import CafeImage from "./CafeImage";
import { CompareToggle, SaveButton } from "./CafeActions";
import { MiniLine, OverallMark, ScoreStrip, StatusTag } from "./Score";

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

/** A short field note for a cafe's single strongest trait, in the circle's voice. */
export function strengthLabel(s: ScoredCafe): string | null {
  const top = highlights(s)[0];
  const w = s.score.categories.workability;
  if (isRated(w) && w >= 8.5 && (!top || w >= top.value)) return "Bring the laptop";
  if (!top || top.value < 8.5) return null;
  return { coffee: "Go for the coffee", food: "Come hungry", atmosphere: "Beautiful room", service: "Warm welcome", value: "Great value" }[top.key];
}

function Meta({ s, walk = true }: { s: ScoredCafe; walk?: boolean }) {
  const { location } = useLocation();
  const d = distanceTo(location, s.cafe);
  return (
    <>
      {s.cafe.neighborhood || placeLine(s.cafe)}
      {d !== null && (
        <>
          {" · "}
          <span className="num">{fmtDistance(d)}</span>
          {walk && fmtWalk(d) && <span className="num"> · {fmtWalk(d)}</span>}
        </>
      )}
    </>
  );
}

/**
 * The rank marker: a thumb-index tab cut into the page edge. The top three
 * wear the olive spine; ties read "=2", as a guide prints them.
 */
export function RankTab({ rank, tied = false, provisional = false, size = "md" }: { rank: number; tied?: boolean; provisional?: boolean; size?: "md" | "lg" }) {
  const tone = provisional ? "border border-dashed border-caramel-ink bg-caramel-wash text-caramel-ink" : rank <= 3 ? "bg-olive text-paper" : "bg-sage text-espresso";
  const dims = size === "lg" ? "h-16 min-w-[3.5rem] text-[36px]" : "h-11 min-w-[2.6rem] text-[24px]";
  return (
    <span className={`figure inline-flex items-center justify-center rounded-r-md pr-1 ${dims} ${tone}`} aria-label={`Rank ${tied ? "tied " : ""}${rank}`}>
      {tied && <span className="text-[0.62em]">=</span>}
      {rank}
    </span>
  );
}

/** True when another entry shares this rank. */
export const isTied = (list: RankedCafe[], e: RankedCafe) => list.filter((x) => x.rank === e.rank).length > 1;

/** No. 1 on wide screens: photo, name at cover size, the full guide line. */
export function FeatureEntry({ entry, sortKey, tied = false, className = "" }: { entry: RankedCafe; sortKey: SortKey; tied?: boolean; className?: string }) {
  const { cafe, score } = entry;
  const note = strengthLabel(entry);
  return (
    <li className={`relative ${className}`}>
      <Link href={`/cafe/${cafe.id}`} className="group grid border-b border-sage-deep/30 md:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]" data-testid="leaderboard-row">
        <div className="relative overflow-hidden">
          <CafeImage cafe={cafe} width={900} className="aspect-[16/10] h-full w-full transition-transform duration-700 [transition-timing-function:var(--ease-out)] group-hover:scale-[1.02] md:aspect-auto md:min-h-[22rem]" />
          <span className="absolute left-0 top-5"><RankTab rank={entry.rank} tied={tied} size="lg" /></span>
        </div>
        <div className="flex flex-col bg-paper-raised p-6 sm:p-8">
          <p className="text-[15px] font-semibold text-olive">{sortKey === "overall" ? "Top of the guide" : `Best for ${CATEGORY_META[sortKey].label.toLowerCase()}`}</p>
          <h3 className="mt-2 font-serif text-[40px] leading-[1.0] sm:text-[52px] group-hover:text-olive">{cafe.name}</h3>
          <p className="mt-2 text-[15px] text-muted"><Meta s={entry} /></p>
          {note && <p className="mt-4 font-serif text-[20px] text-roast">&ldquo;{note}.&rdquo;</p>}
          <div className="mt-auto flex items-end justify-between gap-6 pt-8">
            <div className="min-w-0 flex-1"><ScoreStrip categories={score.categories} workIncomplete={!score.workability.complete} /></div>
            <OverallMark value={entry.value} status="definitive" size="lg" label={sortKey === "overall" ? "Overall" : CATEGORY_META[sortKey].label} />
          </div>
        </div>
      </Link>
      <div className="absolute right-2 top-2 z-10 flex rounded-sm bg-paper-raised/95">
        <SaveButton cafe={cafe} />
        <CompareToggle cafe={cafe} />
      </div>
    </li>
  );
}

/** The guide entry: rank tab, photo, name and place, six columns, overall. */
export default function LeaderboardRow({ entry, sortKey = "overall", tied = false, className = "" }: { entry: RankedCafe; sortKey?: SortKey; tied?: boolean; className?: string }) {
  const { cafe, score } = entry;
  const provisional = entry.tier === "provisional";
  return (
    <li className={`group relative border-b border-sage-deep/25 last:border-b-0 ${className}`}>
      <Link
        href={`/cafe/${cafe.id}`}
        className="grid grid-cols-[2.6rem_3.75rem_minmax(0,1fr)_auto] items-center gap-x-3 py-3 pr-2 transition-colors hover:bg-paper-raised/70 sm:grid-cols-[2.6rem_5rem_minmax(0,1fr)_auto] sm:gap-x-4 lg:grid-cols-[2.6rem_5rem_minmax(0,1fr)_17.5rem_4.75rem]"
        data-testid="leaderboard-row"
      >
        <RankTab rank={entry.rank} tied={tied} provisional={provisional} />
        <CafeImage cafe={cafe} width={240} className="aspect-square w-full sm:aspect-[5/4]" />
        <div className="min-w-0">
          <h3 className="truncate font-serif text-[19px] leading-tight sm:text-title group-hover:text-olive">{cafe.name}</h3>
          <p className="mt-0.5 truncate text-meta text-muted sm:text-small"><Meta s={entry} walk={false} /></p>
          {provisional && <div className="mt-1"><StatusTag status={score.status} rated={score.ratedCount} total={score.total} workRated={score.workability.ratedCount} /></div>}
          <div className="mt-1.5 max-w-[16rem] lg:hidden"><MiniLine categories={score.categories} /></div>
        </div>
        <div className="hidden lg:block"><ScoreStrip categories={score.categories} workIncomplete={!score.workability.complete} compact /></div>
        <div className="text-right">
          <OverallMark value={entry.value} status={provisional ? "provisional" : "definitive"} size="sm" label={sortKey === "overall" ? "Overall" : CATEGORY_META[sortKey].label} />
        </div>
      </Link>
      <div className="absolute right-[5.5rem] top-1/2 hidden -translate-y-1/2 rounded-sm bg-paper-raised lg:group-focus-within:flex lg:group-hover:flex">
        <SaveButton cafe={cafe} />
        <CompareToggle cafe={cafe} />
      </div>
    </li>
  );
}
