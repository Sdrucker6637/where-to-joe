"use client";

import Link from "next/link";
import { CATEGORY_META, priceLabel } from "@/lib/categories";
import { distanceTo, fmtDistance, fmtWalk } from "@/lib/geo";
import { useLocation } from "@/lib/location-context";
import type { ScoredCafe } from "@/lib/ranking";
import { fmtScore, isRated } from "@/lib/scoring";
import { PRIMARY_CATEGORIES } from "@/lib/types";
import CafeImage from "./CafeImage";
import { CompareToggle, SaveButton } from "./CafeActions";
import { placeLine } from "./LeaderboardRow";
import { ScoreNumeral, StatusTag } from "./Score";

export default function CafeCard({ s }: { s: ScoredCafe }) {
  const { location } = useLocation();
  const { cafe, score } = s;
  const d = distanceTo(location, cafe);
  return (
    <article className="group relative grid grid-cols-[6.5rem_1fr] gap-4 border-b border-line py-5 sm:grid-cols-[11rem_1fr]" data-testid="cafe-card">
      <Link href={`/cafe/${cafe.id}`} tabIndex={-1} aria-hidden="true">
        <CafeImage cafe={cafe} width={360} className="aspect-[4/3] w-full" />
      </Link>
      <div className="min-w-0">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="font-serif text-xl leading-tight">
              <Link href={`/cafe/${cafe.id}`} className="hover:underline hover:decoration-line hover:underline-offset-4">{cafe.name}</Link>
            </h3>
            <p className="truncate text-[13px] text-muted">
              {placeLine(cafe)}
              {cafe.priceLevel !== null && <> · {priceLabel(cafe.priceLevel)}</>}
              {d !== null && <> · <span className="num">{fmtDistance(d)}</span>{fmtWalk(d) && ` · ${fmtWalk(d)}`}</>}
            </p>
          </div>
          <div className="flex shrink-0 flex-col items-end">
            <ScoreNumeral value={score.overall} status={score.status} />
            <StatusTag status={score.status} rated={score.ratedCount} total={score.total} workRated={score.workability.ratedCount} />
          </div>
        </div>
        <dl className="mt-3 grid grid-cols-3 gap-x-4 gap-y-1 sm:grid-cols-6">
          {PRIMARY_CATEGORIES.map((k) => {
            const v = score.categories[k];
            return (
              <div key={k} className="min-w-0">
                <dt className="truncate text-[11px] text-muted">{CATEGORY_META[k].label}</dt>
                <dd className={`num text-[14px] ${isRated(v) ? "font-semibold" : "text-muted"}`}>
                  {fmtScore(v)}
                  {k === "workability" && isRated(v) && !score.workability.complete && <span className="text-clay">*</span>}
                </dd>
              </div>
            );
          })}
        </dl>
        <div className="mt-2 flex items-center justify-between gap-2">
          <ul className="flex flex-wrap gap-1.5">
            {cafe.tags.slice(0, 4).map((t) => (
              <li key={t} className="rounded-sm bg-stone/70 px-1.5 py-0.5 text-[11.5px] text-roast">{t}</li>
            ))}
          </ul>
          <div className="flex shrink-0">
            <SaveButton cafe={cafe} />
            <CompareToggle cafe={cafe} />
          </div>
        </div>
      </div>
    </article>
  );
}
