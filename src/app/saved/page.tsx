"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import CafeCard from "@/components/CafeCard";
import PageHeader from "@/components/PageHeader";
import { EmptyState, LoadingRows } from "@/components/States";
import { useCafes } from "@/lib/cafes-context";
import { isRated } from "@/lib/scoring";

type Sort = "overall" | "workability" | "coffee" | "saved" | "name";
const LABELS: Record<Sort, string> = { overall: "Overall rating", workability: "Workability", coffee: "Coffee", saved: "Recently saved", name: "Name" };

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
        kicker="Saved"
        tone="forest"
        title={<>The <em className="text-ochre">wishlist</em></>}
        intro="Cafes to try, and favorites to return to — shared with everyone using this journal."
        aside={
          <dl className="flex gap-8 lg:justify-end">
            <div><dt className="text-[12px] text-cream/70">Saved</dt><dd className="numeral text-[72px] text-cream" data-testid="saved-count-big">{saved.length}</dd></div>
            <div><dt className="text-[12px] text-cream/70">Not yet visited</dt><dd className="numeral text-[72px] text-ochre">{unrated}</dd></div>
          </dl>
        }
      />
      <div className="mx-auto max-w-page px-4 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b-[3px] border-espresso py-4">
        <p className="text-sm text-roast" data-testid="saved-count">
          <span className="num font-semibold text-espresso">{saved.length}</span> saved{unrated > 0 && <> · {unrated} not yet visited</>}
        </p>
        <label className="flex items-center gap-2 text-[13px] text-roast">
          Sort by
          <select className="input !w-auto !py-1.5" value={sort} onChange={(e) => setSort(e.target.value as Sort)} data-testid="saved-sort">
            {(Object.keys(LABELS) as Sort[]).map((k) => <option key={k} value={k}>{LABELS[k]}</option>)}
          </select>
        </label>
      </div>
      {loading ? (
        <div className="py-6"><LoadingRows /></div>
      ) : saved.length === 0 ? (
        <div className="py-10">
          <EmptyState title="Nothing saved yet" action={<div className="flex justify-center gap-2"><Link className="btn-secondary" href="/nearby">Explore nearby</Link><Link className="btn-secondary" href="/discover">Discover</Link></div>}>
            Tap the bookmark on any cafe to keep it here.
          </EmptyState>
        </div>
      ) : (
        <div data-testid="saved-list">{saved.map((s) => <CafeCard key={s.cafe.id} s={s} />)}</div>
      )}
      </div>
    </div>
  );
}
