"use client";

import Link from "next/link";
import { CATEGORY_META } from "@/lib/categories";
import { distanceTo, fmtDistance, fmtWalk } from "@/lib/geo";
import { useLocation } from "@/lib/location-context";
import type { RankedCafe, ScoredCafe, SortKey } from "@/lib/ranking";
import { isRated } from "@/lib/scoring";
import { DIRECT_CATEGORIES, type DirectCategory } from "@/lib/types";
import CafeImage, { hasPhoto } from "./CafeImage";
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

/** Two-digit rank, as the paper prints it: "01", or "=02" for a tie. */
export const rankLabel = (rank: number, tied = false) => `${tied ? "=" : ""}${String(rank).padStart(2, "0")}`;

/**
 * The rank numeral: tall condensed figures. The top three print in olive,
 * the rest in sage-deep; provisional ranks in caramel ink.
 */
export function RankTab({ rank, tied = false, provisional = false, size = "md" }: { rank: number; tied?: boolean; provisional?: boolean; size?: "md" | "lg" | "xl" }) {
  const tone = provisional ? "text-caramel-ink" : rank <= 3 ? "text-olive" : "text-sage-deep";
  const dims = size === "xl" ? "text-[148px] sm:text-[200px]" : size === "lg" ? "text-[72px]" : "text-[44px] sm:text-[52px]";
  return (
    <span className={`figure inline-block ${dims} ${tone}`} style={{ fontWeight: 900 }} aria-label={`Rank ${tied ? "tied " : ""}${rank}`}>
      {rankLabel(rank, tied)}
    </span>
  );
}

/** True when another entry shares this rank. */
export const isTied = (list: RankedCafe[], e: RankedCafe) => list.filter((x) => x.rank === e.rank).length > 1;

/**
 * The front page: No. 1 at poster scale. With a photograph, the picture leads
 * and the score stamp sits on its corner; without one, the score itself is the
 * picture — set huge over the halftone.
 */
export function FeatureEntry({ entry, sortKey, tied = false, className = "" }: { entry: RankedCafe; sortKey: SortKey; tied?: boolean; className?: string }) {
  const { cafe, score } = entry;
  const note = strengthLabel(entry);
  const what = sortKey === "overall" ? "Overall" : CATEGORY_META[sortKey].label;
  return (
    <li className={`relative ${className}`}>
      <Link href={`/cafe/${cafe.id}`} className="group grid gap-6 pb-10 pt-2 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:gap-10" data-testid="leaderboard-row">
        <div className="flex min-w-0 flex-col">
          <p className="dept flex items-center gap-3 text-[15px] text-terracotta-ink">
            <span className="h-px w-8 bg-terracotta" aria-hidden="true" />
            {sortKey === "overall" ? "Top of the table" : `Best for ${what.toLowerCase()}`}
          </p>
          <div className="mt-2 flex items-end justify-between gap-4">
            <RankTab rank={entry.rank} tied={tied} size="xl" />
            {!hasPhoto(cafe) && <span className="mb-4 md:hidden"><OverallMark value={entry.value} status="definitive" size="md" label={what} /></span>}
          </div>
          <h3 className="-mt-2 font-serif text-[46px] font-medium leading-[0.95] tracking-[-0.025em] group-hover:text-olive sm:text-[62px]">{cafe.name}</h3>
          <p className="mt-3 text-[16px] text-roast"><Meta s={entry} /></p>
          {note && (
            <p className="voice mt-6 text-[28px] leading-[1.1] text-espresso">
              <span className="mr-1 text-terracotta">&ldquo;</span>{note}.<span className="text-terracotta">&rdquo;</span>
            </p>
          )}
          <div className="mt-auto pt-8"><ScoreStrip categories={score.categories} workIncomplete={!score.workability.complete} /></div>
        </div>
        <div className={`relative md:min-h-[26rem] ${hasPhoto(cafe) ? "min-h-[14rem]" : "hidden md:block"}`}>
          {hasPhoto(cafe) ? (
            <CafeImage cafe={cafe} width={1000} className="h-full min-h-[14rem] w-full md:min-h-[26rem]" />
          ) : (
            <div className="relative flex h-full min-h-[18rem] flex-col justify-between overflow-hidden bg-sage p-6 md:min-h-[26rem] md:p-8" aria-hidden="true">
              <div className="halftone absolute inset-0 opacity-60 [mask-image:linear-gradient(200deg,black,transparent_70%)]" />
              <p className="dept relative text-[16px] text-espresso">{what}, out of ten</p>
              <p className="figure relative text-[180px] leading-[0.8] text-olive sm:text-[260px]" style={{ fontWeight: 900 }}>{fmtScoreText(entry.value)}</p>
            </div>
          )}
          {hasPhoto(cafe) && (
            <span className="absolute -bottom-5 right-4 rounded-full bg-paper p-1.5 md:-left-8 md:bottom-8 md:right-auto">
              <OverallMark value={entry.value} status="definitive" size="lg" label={what} />
            </span>
          )}
        </div>
      </Link>
      <div className="absolute right-0 top-0 z-10 flex bg-paper/90">
        <SaveButton cafe={cafe} />
        <CompareToggle cafe={cafe} />
      </div>
    </li>
  );
}

const fmtScoreText = (v: number) => v.toFixed(1);

/**
 * An entry in the table: rank numeral, name, where, the guide line, the stamp.
 * No placeholder thumbnails — the numbers carry the page.
 */
export default function LeaderboardRow({ entry, sortKey = "overall", tied = false, className = "" }: { entry: RankedCafe; sortKey?: SortKey; tied?: boolean; className?: string }) {
  const { cafe, score } = entry;
  const provisional = entry.tier === "provisional";
  const note = strengthLabel(entry);
  return (
    <li className={`group relative border-t border-espresso/20 ${className}`}>
      <Link
        href={`/cafe/${cafe.id}`}
        className="grid grid-cols-[3.6rem_minmax(0,1fr)_auto] items-center gap-x-3 py-4 sm:grid-cols-[4.6rem_minmax(0,1fr)_auto] sm:gap-x-5 lg:grid-cols-[4.6rem_minmax(0,1fr)_20rem_4.8rem]"
        data-testid="leaderboard-row"
      >
        <RankTab rank={entry.rank} tied={tied} provisional={provisional} />
        <div className="min-w-0">
          <h3 className="font-serif text-[23px] font-medium leading-[1.05] tracking-[-0.015em] group-hover:text-olive sm:text-[30px]">{cafe.name}</h3>
          <p className="mt-1 text-[14px] text-muted sm:text-[15px]">
            <Meta s={entry} walk={false} />
            {note && <span className="voice hidden text-[16px] text-roast sm:inline"> · {note}</span>}
          </p>
          {provisional && <div className="mt-1.5"><StatusTag status={score.status} rated={score.ratedCount} total={score.total} workRated={score.workability.ratedCount} /></div>}
          <div className="mt-2 max-w-[17rem] lg:hidden"><MiniLine categories={score.categories} /></div>
        </div>
        <div className="hidden lg:block"><ScoreStrip categories={score.categories} workIncomplete={!score.workability.complete} compact /></div>
        <div className="justify-self-end">
          <OverallMark value={entry.value} status={provisional ? "provisional" : "definitive"} size="sm" label={sortKey === "overall" ? "Overall" : CATEGORY_META[sortKey].label} />
        </div>
      </Link>
      <div className="absolute right-[5.6rem] top-1/2 hidden -translate-y-1/2 bg-paper lg:group-focus-within:flex lg:group-hover:flex">
        <SaveButton cafe={cafe} />
        <CompareToggle cafe={cafe} />
      </div>
    </li>
  );
}
