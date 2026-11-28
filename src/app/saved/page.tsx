"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import CafeImage, { hasPhoto } from "@/components/CafeImage";
import { CompareToggle, SaveButton } from "@/components/CafeActions";
import PageHeader from "@/components/PageHeader";
import { OverallMark } from "@/components/Score";
import { distanceTo, fmtDistance, fmtWalk } from "@/lib/geo";
import { useLocation } from "@/lib/location-context";
import type { ScoredCafe } from "@/lib/ranking";
import { EmptyState, LoadingRows } from "@/components/States";
import { useCafes } from "@/lib/cafes-context";
import { isRated } from "@/lib/scoring";

type Sort = "overall" | "workability" | "coffee" | "saved" | "name";
const LABELS: Record<Sort, string> = { overall: "Overall rating", workability: "Workability", coffee: "Coffee", saved: "Recently saved", name: "Name" };

/** One wishlist line: compact, with a clear "not visited yet" state in place of a score. */
function SavedRow({ s, idx }: { s: ScoredCafe; idx: number }) {
  const { location } = useLocation();
  const { cafe, score } = s;
  const d = distanceTo(location, cafe);
  const unvisited = score.ratedCount === 0;
  return (
    <li className="grid grid-cols-[2.6rem_minmax(0,1fr)_auto] items-center gap-x-3 border-b border-espresso/20 py-4 sm:grid-cols-[3.4rem_minmax(0,1fr)_auto_auto] sm:gap-x-5" data-testid="cafe-card">
      <Link href={`/cafe/${cafe.id}`} tabIndex={-1} aria-hidden="true">
        {hasPhoto(cafe) ? <CafeImage cafe={cafe} width={200} className="aspect-square w-full" /> : <span className="figure block text-[34px] text-sage-deep sm:text-[40px]" style={{ fontWeight: 900 }}>{String(idx + 1).padStart(2, "0")}</span>}
      </Link>
      <div className="min-w-0">
        <h3 className="truncate font-serif text-[22px] font-medium leading-tight sm:text-[28px]"><Link href={`/cafe/${cafe.id}`} className="hover:text-olive">{cafe.name}</Link></h3>
        <p className="mt-0.5 truncate text-[14px] text-muted">
          {cafe.neighborhood || cafe.address || "Location not set"}
          {d !== null && <> · <span className="num">{fmtDistance(d)}</span>{fmtWalk(d) && <span className="num hidden sm:inline"> · {fmtWalk(d)}</span>}</>}
        </p>
      </div>
      <div className="text-right">
        {unvisited ? (
          <span className="voice inline-flex text-[17px] text-olive">not visited yet</span>
        ) : (
          <OverallMark value={score.overall} status={score.status} size="sm" />
        )}
      </div>
      <div className="col-span-3 -mb-1 flex justify-end sm:col-span-1 sm:mb-0">
        <SaveButton cafe={cafe} />
        <CompareToggle cafe={cafe} />
      </div>
    </li>
  );
}

export default function SavedPage() {
  const { scored, loading } = useCafes();
  const [sort, setSort] = useState<Sort>("overall");
  const saved = useMemo(() => {
    const v = (x: number | null) => (isRated(x) ? x : -Infinity);
    const list = scored.filter((s) => s.cafe.saved);
    return list.sort((a, b) => {
      switch (sort) {
        case "overall":
          return v(b.score.overall) - v(a.score.overall) || (a.score.status === "definitive" ? -1 : 1);
        case "workability":
          return v(b.score.categories.workability) - v(a.score.categories.workability);
        case "coffee":
          return v(b.score.categories.coffee) - v(a.score.categories.coffee);
        case "saved":
          return (b.cafe.savedAt || 0) - (a.cafe.savedAt || 0);
        case "name":
          return a.cafe.name.localeCompare(b.cafe.name);
      }
    });
  }, [scored, sort]);
  const unrated = saved.filter((s) => s.score.ratedCount === 0).length;

  return (
    <div>
      <PageHeader
        folio="05"
        title={<>Saved <span className="voice">for later</span></>}
        intro="Cafes to try and favorites to return to, shared with everyone using this guide."
      />
      <div className="mx-auto max-w-3xl px-4 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-espresso pb-2 pt-6">
        <p className="text-[15px] text-roast" data-testid="saved-count">
          <span className="figure mr-1 text-[30px] text-espresso">{saved.length}</span> saved{unrated > 0 && <>, {unrated} not visited yet</>}
        </p>
        <label className="flex items-center gap-2 text-[14px] text-roast">
          Sort
          <select className="input !w-auto !py-1.5 !text-[15px]" value={sort} onChange={(e) => setSort(e.target.value as Sort)} data-testid="saved-sort">
            {(Object.keys(LABELS) as Sort[]).map((k) => <option key={k} value={k}>{LABELS[k]}</option>)}
          </select>
        </label>
      </div>
      {loading ? (
        <div className="py-6"><LoadingRows /></div>
      ) : saved.length === 0 ? (
        <div className="py-10">
          <EmptyState title="Nothing saved yet" action={<div className="flex flex-wrap justify-center gap-2"><Link className="btn-primary" href="/nearby">See what&apos;s nearby</Link><Link className="btn-secondary" href="/discover">Browse the guide</Link></div>}>
            Tap the bookmark on any cafe to keep it here.
          </EmptyState>
        </div>
      ) : (
        <ul className="pb-14" data-testid="saved-list">{saved.map((s, i) => <SavedRow key={s.cafe.id} s={s} idx={i} />)}</ul>
      )}
      </div>
    </div>
  );
}
