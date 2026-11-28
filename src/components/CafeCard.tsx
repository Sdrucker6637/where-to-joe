"use client";

import Link from "next/link";
import { priceLabel } from "@/lib/categories";
import { distanceTo, fmtDistance, fmtWalk } from "@/lib/geo";
import { useLocation } from "@/lib/location-context";
import type { ScoredCafe } from "@/lib/ranking";
import CafeImage, { hasPhoto } from "./CafeImage";
import { CompareToggle, SaveButton } from "./CafeActions";
import Icon from "./Icon";
import { placeLine, strengthLabel } from "./LeaderboardRow";
import { OverallMark, ScoreStrip, StatusTag } from "./Score";

/** A guide entry without a rank: for browsing (Discover) and the wishlist (Saved). */
export default function CafeCard({ s }: { s: ScoredCafe }) {
  const { location } = useLocation();
  const { cafe, score } = s;
  const d = distanceTo(location, cafe);
  const note = strengthLabel(s);
  const photo = hasPhoto(cafe);
  return (
    <article
      className={`group relative grid gap-x-4 gap-y-3 border-b border-espresso/20 py-6 sm:gap-x-7 ${photo ? "grid-cols-[5.5rem_minmax(0,1fr)] sm:grid-cols-[11rem_minmax(0,1fr)_auto]" : "grid-cols-[minmax(0,1fr)] sm:grid-cols-[minmax(0,1fr)_auto]"}`}
      data-testid="cafe-card"
    >
      {photo && (
        <Link href={`/cafe/${cafe.id}`} tabIndex={-1} aria-hidden="true" className="relative block self-start overflow-hidden sm:row-span-2">
          <CafeImage cafe={cafe} width={420} className="aspect-square w-full transition-transform duration-700 [transition-timing-function:var(--ease-out)] group-hover:scale-[1.03] sm:aspect-[4/3]" />
        </Link>
      )}
      <div className="min-w-0">
        <div className="flex items-start justify-between gap-3">
          <h3 className="font-serif text-[26px] font-medium leading-[1.02] tracking-[-0.015em] sm:text-[36px]">
            <Link href={`/cafe/${cafe.id}`} className="hover:text-olive">{cafe.name}</Link>
          </h3>
          <span className="shrink-0 sm:hidden"><OverallMark value={score.overall} status={score.status} size="sm" /></span>
        </div>
        <p className="mt-1 text-[14px] text-muted">
          {placeLine(cafe)}
          {cafe.priceLevel !== null && <> · <span className="font-semibold text-roast">{priceLabel(cafe.priceLevel)}</span></>}
          {d !== null && <> · <span className="num">{fmtDistance(d)}</span>{fmtWalk(d) && <span className="num"> · {fmtWalk(d)}</span>}</>}
        </p>
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
          <StatusTag status={score.status} rated={score.ratedCount} total={score.total} workRated={score.workability.ratedCount} />
          {cafe.saved && (
            <span className="inline-flex items-center gap-1 text-[13px] font-semibold text-olive"><Icon name="bookmark" size={13} filled /> Saved</span>
          )}
          {note && <span className="voice text-[18px] text-roast"><span className="text-terracotta">&ldquo;</span>{note}<span className="text-terracotta">&rdquo;</span></span>}
        </div>
      </div>
      <div className="hidden self-start sm:block"><OverallMark value={score.overall} status={score.status} /></div>
      <div className={`min-w-0 ${photo ? "col-span-2 sm:col-span-2 sm:col-start-2" : "sm:col-span-2"}`}>
        <div className="max-w-lg"><ScoreStrip categories={score.categories} workIncomplete={!score.workability.complete} compact /></div>
        <div className="mt-3 flex items-center justify-between gap-2">
          <p className="min-w-0 truncate text-[14px] text-roast">
            {cafe.tags.slice(0, 5).map((t, i) => (
              <span key={t} className="voice text-[16px]">{i > 0 && <span className="not-italic text-sage-deep"> · </span>}{t}</span>
            ))}
          </p>
          <div className="-mr-2 flex shrink-0">
            <SaveButton cafe={cafe} />
            <CompareToggle cafe={cafe} />
          </div>
        </div>
      </div>
    </article>
  );
}
