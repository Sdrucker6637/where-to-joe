"use client";

import Link from "next/link";
import { priceLabel } from "@/lib/categories";
import { distanceTo, fmtDistance, fmtWalk } from "@/lib/geo";
import { useLocation } from "@/lib/location-context";
import type { ScoredCafe } from "@/lib/ranking";
import { fmtScore } from "@/lib/scoring";
import CafeImage from "./CafeImage";
import { CompareToggle, SaveButton } from "./CafeActions";
import { placeLine, strengthLabel } from "./LeaderboardRow";
import { ScoreStrip, StatusTag } from "./Score";

export default function CafeCard({ s }: { s: ScoredCafe }) {
  const { location } = useLocation();
  const { cafe, score } = s;
  const d = distanceTo(location, cafe);
  const label = strengthLabel(s);
  const scoreBg = score.status === "definitive" ? "bg-espresso text-cream" : score.status === "provisional" ? "bg-ochre text-espresso" : "bg-stone text-muted";
  return (
    <article className="group relative grid grid-cols-[7rem_1fr] gap-4 border-b-2 border-espresso/10 py-6 sm:grid-cols-[15rem_1fr] sm:gap-6" data-testid="cafe-card">
      <Link href={`/cafe/${cafe.id}`} tabIndex={-1} aria-hidden="true" className="relative block overflow-hidden">
        <CafeImage cafe={cafe} width={480} className="aspect-[4/5] w-full transition-transform duration-500 group-hover:scale-[1.03] sm:aspect-[4/3]" />
        {cafe.saved && <span className="absolute left-0 top-0 bg-forest px-2 py-0.5 text-[10px] font-bold uppercase tracking-label text-cream">Saved</span>}
      </Link>
      <div className="min-w-0">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            {label && <span className="kicker block !text-[10.5px]">{label}</span>}
            <h3 className="font-serif text-[30px] leading-[0.95] sm:text-[38px]">
              <Link href={`/cafe/${cafe.id}`} className="hover:text-terracotta-ink">{cafe.name}</Link>
            </h3>
            <p className="mt-1 text-[13px] text-muted">
              {placeLine(cafe)}
              {cafe.priceLevel !== null && <> · <b className="font-semibold text-roast">{priceLabel(cafe.priceLevel)}</b></>}
              {d !== null && <> · <span className="num">{fmtDistance(d)}</span>{fmtWalk(d) && ` · ${fmtWalk(d)}`}</>}
            </p>
          </div>
          <div className={`flex shrink-0 flex-col items-center px-3 pb-2 pt-1.5 ${scoreBg}`}>
            <span className="numeral text-[40px] sm:text-[48px]">{fmtScore(score.overall)}</span>
            <span className="text-[9.5px] font-bold uppercase tracking-label">Overall</span>
          </div>
        </div>
        <div className="mt-2"><StatusTag status={score.status} rated={score.ratedCount} total={score.total} workRated={score.workability.ratedCount} /></div>
        <div className="mt-4 max-w-xl"><ScoreStrip categories={score.categories} workIncomplete={!score.workability.complete} compact /></div>
        <div className="mt-3 flex items-center justify-between gap-2">
          <ul className="flex flex-wrap gap-1.5">
            {cafe.tags.slice(0, 4).map((t) => (
              <li key={t} className="rounded-full bg-crema px-2.5 py-0.5 text-[12px] font-medium text-roast">{t}</li>
            ))}
          </ul>
          <div className="flex shrink-0 gap-0.5">
            <SaveButton cafe={cafe} />
            <CompareToggle cafe={cafe} />
          </div>
        </div>
      </div>
    </article>
  );
}
