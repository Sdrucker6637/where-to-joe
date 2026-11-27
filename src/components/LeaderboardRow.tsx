"use client";

import Link from "next/link";
import { CATEGORY_COLOR, CATEGORY_META, CATEGORY_ON_DARK_TEXT, catColor } from "@/lib/categories";
import { distanceTo, fmtDistance, fmtWalk } from "@/lib/geo";
import { useLocation } from "@/lib/location-context";
import type { RankedCafe, ScoredCafe, SortKey } from "@/lib/ranking";
import { fmtScore, isRated } from "@/lib/scoring";
import { DIRECT_CATEGORIES, type DirectCategory } from "@/lib/types";
import CafeImage from "./CafeImage";
import { CompareToggle, SaveButton } from "./CafeActions";
import { ScoreNumeral, ScoreStrip, StatusTag } from "./Score";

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

/** Editorial label for a cafe's single strongest trait. */
export function strengthLabel(s: ScoredCafe): string | null {
  const top = highlights(s)[0];
  const w = s.score.categories.workability;
  if (isRated(w) && w >= 8.5 && (!top || w >= top.value)) return "Laptop haven";
  if (!top || top.value < 8.5) return null;
  return { coffee: "Serious coffee", food: "Come hungry", atmosphere: "Beautiful room", service: "Warm welcome", value: "Great value" }[top.key];
}

function Meta({ s }: { s: ScoredCafe }) {
  const { location } = useLocation();
  const d = distanceTo(location, s.cafe);
  return (
    <>
      {placeLine(s.cafe)}
      {d !== null && (
        <>
          {" · "}
          <span className="num">{fmtDistance(d)}</span>
          {fmtWalk(d) && <span className="hidden sm:inline"> · {fmtWalk(d)}</span>}
        </>
      )}
    </>
  );
}

function Actions({ s, light = false }: { s: ScoredCafe; light?: boolean }) {
  return (
    <div className={`absolute right-2 top-2 z-10 flex gap-0.5 rounded-full p-0.5 ${light ? "bg-paper/90" : "bg-paper/90"}`}>
      <SaveButton cafe={s.cafe} />
      <CompareToggle cafe={s.cafe} />
    </div>
  );
}

/** Accent for the podium: the category's color when sorted by a category. */
function accent(sortKey: SortKey) {
  if (sortKey === "overall") return { bg: "rgb(var(--terracotta))", dark: true };
  return { bg: catColor(sortKey), dark: CATEGORY_ON_DARK_TEXT[sortKey] };
}

/** No. 1 — a full-width magazine feature. */
export function FeatureEntry({ entry, sortKey }: { entry: RankedCafe; sortKey: SortKey }) {
  const { cafe, score } = entry;
  const a = accent(sortKey);
  const ink = a.dark ? "text-cream" : "text-espresso";
  const label = strengthLabel(entry);
  return (
    <li className="relative">
      <Actions s={entry} />
      <Link href={`/cafe/${cafe.id}`} className="group grid overflow-hidden border-2 border-espresso md:grid-cols-[1.25fr_1fr]" data-testid="leaderboard-row">
        <div className="relative">
          <CafeImage cafe={cafe} width={900} avoid={sortKey === "overall" ? "--terracotta" : CATEGORY_COLOR[sortKey]} className="aspect-[4/3] h-full w-full transition-transform duration-500 group-hover:scale-[1.02] md:aspect-auto md:min-h-[26rem]" />
          {label && <span className="absolute bottom-3 left-3 bg-paper px-2.5 py-1 text-[11px] font-bold uppercase tracking-label text-espresso">{label}</span>}
        </div>
        <div className={`grain relative flex flex-col p-6 sm:p-8 ${ink}`} style={{ background: a.bg }}>
          <div className="flex items-start justify-between gap-4">
            <span className="text-[12px] font-bold uppercase tracking-label opacity-80">
              {sortKey === "overall" ? "The No. 1 corner" : `No. 1 for ${CATEGORY_META[sortKey].label.toLowerCase()}`}
            </span>
          </div>
          <span className="numeral -ml-1 mt-2 text-[150px] opacity-95 sm:text-[190px]" aria-label={`Rank ${entry.rank}`}>{entry.rank}</span>
          <h3 className="mt-auto font-serif text-[46px] leading-[0.92] sm:text-[60px]">{cafe.name}</h3>
          <p className="mt-2 text-[14px] opacity-85"><Meta s={entry} /></p>
          <div className={`mt-5 flex items-end justify-between gap-4 border-t-2 pt-4 ${a.dark ? "border-cream/40" : "border-espresso/30"}`}>
            <div>
              <span className="block text-[11px] font-bold uppercase tracking-label opacity-80">{sortKey === "overall" ? "Overall" : CATEGORY_META[sortKey].label}</span>
              <span className="numeral text-[72px]">{fmtScore(entry.value)}</span>
            </div>
            <div className="text-right text-[13px]">
              <span className="block opacity-80">Workability</span>
              <span className="numeral text-[34px]">{fmtScore(score.categories.workability)}</span>
            </div>
          </div>
        </div>
      </Link>
    </li>
  );
}

/** Nos. 2 and 3 — tall cards with a colored rank tab. */
export function RunnerUpEntry({ entry, sortKey, tone }: { entry: RankedCafe; sortKey: SortKey; tone: "forest" | "ochre" }) {
  const { cafe, score } = entry;
  const tab = tone === "forest" ? "bg-forest text-cream" : "bg-ochre text-espresso";
  return (
    <li className="relative">
      <Actions s={entry} />
      <Link href={`/cafe/${cafe.id}`} className="group flex h-full flex-col border-2 border-espresso bg-paper" data-testid="leaderboard-row">
        <div className="relative overflow-hidden">
          <CafeImage cafe={cafe} width={640} className="aspect-[16/10] w-full transition-transform duration-500 group-hover:scale-[1.03]" />
          <span className={`numeral absolute bottom-0 left-0 px-4 pb-2 pt-3 text-[76px] ${tab}`} aria-label={`Rank ${entry.rank}`}>{entry.rank}</span>
        </div>
        <div className="flex flex-1 flex-col p-5">
          <h3 className="font-serif text-[34px] leading-[0.95]">{cafe.name}</h3>
          <p className="mt-1 text-[13px] text-muted"><Meta s={entry} /></p>
          <div className="mt-4"><ScoreStrip categories={score.categories} workIncomplete={!score.workability.complete} compact /></div>
          <div className="mt-auto flex items-end justify-between pt-4">
            <span className="text-[11px] font-bold uppercase tracking-label text-muted">{sortKey === "overall" ? "Overall" : CATEGORY_META[sortKey].label}</span>
            <ScoreNumeral value={entry.value} status="definitive" size="lg" />
          </div>
        </div>
      </Link>
    </li>
  );
}

/** Standard ranked row: big rank, generous photo, category strip, big score. */
export default function LeaderboardRow({ entry, sortKey = "overall" }: { entry: RankedCafe; sortKey?: SortKey }) {
  const { cafe, score } = entry;
  const provisional = entry.tier === "provisional";
  const label = strengthLabel(entry);
  return (
    <li className="group relative">
      <Link
        href={`/cafe/${cafe.id}`}
        className="grid grid-cols-[2.75rem_5.5rem_1fr_auto] items-center gap-x-4 border-b-2 border-espresso/10 py-4 transition-colors hover:bg-paper sm:grid-cols-[4.5rem_9rem_1fr_auto] lg:grid-cols-[4.5rem_9rem_minmax(0,1fr)_17rem_6.5rem]"
        data-testid="leaderboard-row"
      >
        <span className={`numeral text-center text-[44px] sm:text-[64px] ${provisional ? "text-clay/70" : "text-terracotta"}`}>{entry.rank}</span>
        <CafeImage cafe={cafe} width={300} className="aspect-[4/3] w-full" />
        <div className="min-w-0">
          {label && <span className="kicker mb-0.5 block !text-[10.5px]">{label}</span>}
          <h3 className="truncate font-serif text-[24px] leading-none sm:text-[32px]">{cafe.name}</h3>
          <p className="mt-1 truncate text-[13px] text-muted"><Meta s={entry} /></p>
          {provisional && <div className="mt-1.5"><StatusTag status={score.status} rated={score.ratedCount} total={score.total} workRated={score.workability.ratedCount} /></div>}
        </div>
        <div className="hidden lg:block"><ScoreStrip categories={score.categories} workIncomplete={!score.workability.complete} compact valuesOnly /></div>
        <div className="flex flex-col items-end text-right">
          <ScoreNumeral value={entry.value} status={provisional ? "provisional" : "definitive"} size="md" />
          <span className="mt-1 text-[10px] font-bold uppercase tracking-label text-muted">{sortKey === "overall" ? "Overall" : CATEGORY_META[sortKey].label}</span>
        </div>
      </Link>
      <div className="absolute right-0 top-1 hidden gap-0.5 rounded-full bg-paper group-focus-within:flex group-hover:flex">
        <SaveButton cafe={cafe} />
        <CompareToggle cafe={cafe} />
      </div>
    </li>
  );
}
