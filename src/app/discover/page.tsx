"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import CafeCard from "@/components/CafeCard";
import GoogleCafeSearch from "@/components/GoogleCafeSearch";
import Icon from "@/components/Icon";
import { EmptyState, LoadingRows } from "@/components/States";
import { useCafes } from "@/lib/cafes-context";
import { PRICE_LABELS } from "@/lib/categories";
import { applyFilters, emptyFilters, TRAIT_LABELS, TRAIT_THRESHOLD, type CafeFilters } from "@/lib/filters";
import { distanceTo } from "@/lib/geo";
import { useLocation } from "@/lib/location-context";
import type { ScoredCafe } from "@/lib/ranking";
import type { WorkSubcategory } from "@/lib/types";

type Sort = "overall" | "workability" | "distance" | "name" | "recent";
const SORT_LABELS: Record<Sort, string> = { overall: "Overall score", workability: "Workability", distance: "Distance", name: "Name", recent: "Recently added" };
const MIN_OPTIONS = [6, 7, 8, 9];

function sortList(list: ScoredCafe[], sort: Sort, origin: { lat: number; lng: number }) {
  const val = (v: number | null) => (v === null ? -Infinity : v);
  const out = [...list];
  switch (sort) {
    case "overall":
      // Definitive scores sort ahead of provisional ones at the same value.
      return out.sort((a, b) => val(b.score.overall) - val(a.score.overall) || (a.score.status === "definitive" ? -1 : 1));
    case "workability":
      return out.sort((a, b) => val(b.score.categories.workability) - val(a.score.categories.workability));
    case "distance":
      return out.sort((a, b) => (distanceTo(origin, a.cafe) ?? Infinity) - (distanceTo(origin, b.cafe) ?? Infinity));
    case "name":
      return out.sort((a, b) => a.cafe.name.localeCompare(b.cafe.name));
    case "recent":
      return out.sort((a, b) => b.cafe.createdAt - a.cafe.createdAt);
  }
}

export default function DiscoverPage() {
  const { scored, loading, cafes } = useCafes();
  const { location } = useLocation();
  const [f, setF] = useState<CafeFilters>(emptyFilters);
  const [sort, setSort] = useState<Sort>("overall");
  const [showGoogle, setShowGoogle] = useState(false);
  const set = <K extends keyof CafeFilters>(k: K, v: CafeFilters[K]) => setF((x) => ({ ...x, [k]: v }));
  const toggleIn = <T,>(arr: T[], v: T) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);

  const allTags = useMemo(() => {
    const counts = new Map<string, number>();
    cafes.forEach((c) => c.tags.forEach((t) => counts.set(t, (counts.get(t) || 0) + 1)));
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 14).map(([t]) => t);
  }, [cafes]);

  const results = useMemo(() => sortList(applyFilters(scored, f), sort, location), [scored, f, sort, location]);
  const activeCount =
    f.prices.length + (f.minOverall !== null ? 1 : 0) + (f.minWorkability !== null ? 1 : 0) + (f.completeOnly ? 1 : 0) + f.traits.length + f.tags.length + (f.savedOnly ? 1 : 0);

  return (
    <div className="mx-auto max-w-page px-4 sm:px-6">
      <header className="border-b border-espresso/80 pb-6 pt-8 sm:pt-12">
        <p className="label">Discover</p>
        <h1 className="font-serif text-4xl sm:text-5xl">Browse the journal</h1>
        <p className="mt-2 max-w-2xl text-roast">Search by name, neighborhood, address, city or characteristic — independent of where you are.</p>
        <label className="relative mt-5 block max-w-2xl">
          <span className="sr-only">Search cafes</span>
          <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input
            className="input !py-3 !pl-9 text-base"
            value={f.text}
            onChange={(e) => set("text", e.target.value)}
            placeholder="e.g. Chelsea, pour-over, Bleecker St, quiet"
            data-testid="discover-search"
          />
        </label>
      </header>

      <div className="grid gap-10 py-8 lg:grid-cols-[15rem_minmax(0,1fr)]">
        <aside aria-label="Filters" className="space-y-6 lg:sticky lg:top-24 lg:self-start">
          <div className="flex items-baseline justify-between">
            <h2 className="font-serif text-xl">Filters</h2>
            {activeCount > 0 && (
              <button className="text-[13px] text-sage-ink underline underline-offset-2" onClick={() => setF((x) => ({ ...emptyFilters(), text: x.text }))}>
                Clear {activeCount}
              </button>
            )}
          </div>

          <fieldset>
            <legend className="label mb-2">Price</legend>
            <div className="flex flex-wrap gap-1.5">
              {[1, 2, 3, 4].map((p) => (
                <button key={p} className={`chip ${f.prices.includes(p) ? "chip-on" : ""}`} aria-pressed={f.prices.includes(p)} onClick={() => set("prices", toggleIn(f.prices, p))}>
                  {PRICE_LABELS[p]}
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className="label mb-2">Overall score</legend>
            <div className="flex flex-wrap gap-1.5">
              {MIN_OPTIONS.map((m) => (
                <button key={m} className={`chip ${f.minOverall === m ? "chip-on" : ""}`} aria-pressed={f.minOverall === m} onClick={() => set("minOverall", f.minOverall === m ? null : m)}>
                  {m}+
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className="label mb-2">Workability</legend>
            <div className="flex flex-wrap gap-1.5">
              {MIN_OPTIONS.map((m) => (
                <button key={m} className={`chip ${f.minWorkability === m ? "chip-on" : ""}`} aria-pressed={f.minWorkability === m} onClick={() => set("minWorkability", f.minWorkability === m ? null : m)} data-testid={`work-min-${m}`}>
                  {m}+
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className="label mb-1">For working</legend>
            <p className="mb-2 text-[12px] text-muted">From manual ratings of {TRAIT_THRESHOLD}+ only — never inferred.</p>
            <div className="flex flex-wrap gap-1.5">
              {(Object.keys(TRAIT_LABELS) as WorkSubcategory[]).map((t) => (
                <button key={t} className={`chip ${f.traits.includes(t) ? "chip-on" : ""}`} aria-pressed={f.traits.includes(t)} onClick={() => set("traits", toggleIn(f.traits, t))}>
                  {TRAIT_LABELS[t]}
                </button>
              ))}
            </div>
          </fieldset>

          {allTags.length > 0 && (
            <fieldset>
              <legend className="label mb-2">Characteristics</legend>
              <div className="flex flex-wrap gap-1.5">
                {allTags.map((t) => (
                  <button key={t} className={`chip ${f.tags.includes(t) ? "chip-on" : ""}`} aria-pressed={f.tags.includes(t)} onClick={() => set("tags", toggleIn(f.tags, t))}>
                    {t}
                  </button>
                ))}
              </div>
            </fieldset>
          )}

          <fieldset className="space-y-2">
            <legend className="label mb-2">Other</legend>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" className="accent-[rgb(var(--sage-ink))]" checked={f.completeOnly} onChange={(e) => set("completeOnly", e.target.checked)} />
              Fully rated only
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" className="accent-[rgb(var(--sage-ink))]" checked={f.savedOnly} onChange={(e) => set("savedOnly", e.target.checked)} />
              Saved only
            </label>
          </fieldset>
        </aside>

        <section aria-label="Results">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3">
            <p className="text-sm text-roast" aria-live="polite" data-testid="discover-count">
              <span className="num font-semibold text-espresso">{results.length}</span> of {cafes.length} cafes
            </p>
            <label className="flex items-center gap-2 text-[13px] text-roast">
              Sort by
              <select className="input !w-auto !py-1.5" value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
                {(Object.keys(SORT_LABELS) as Sort[]).map((s) => (
                  <option key={s} value={s}>{SORT_LABELS[s]}</option>
                ))}
              </select>
            </label>
          </div>

          {loading ? (
            <div className="py-6"><LoadingRows /></div>
          ) : results.length === 0 ? (
            <div className="py-8">
              <EmptyState
                title={cafes.length === 0 ? "No cafes in the journal yet" : "Nothing matches those filters"}
                action={
                  <button className="btn-secondary" onClick={() => setShowGoogle(true)}>
                    <Icon name="search" size={14} /> Search Google for {f.text ? `“${f.text}”` : "a cafe"}
                  </button>
                }
              >
                {cafes.length === 0 ? "Find a cafe on Google Places to start your journal." : "Loosen a filter, or look further afield on Google."}
              </EmptyState>
            </div>
          ) : (
            <div>{results.map((s) => <CafeCard key={s.cafe.id} s={s} />)}</div>
          )}

          <section className="mt-12 border-t border-espresso/80 pt-6" aria-labelledby="google-title">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <p className="label">Not in the journal yet?</p>
                <h2 id="google-title" className="font-serif text-2xl">Find a cafe on Google</h2>
              </div>
              {!showGoogle && (
                <button className="btn-secondary btn-sm" onClick={() => setShowGoogle(true)}>Open search</button>
              )}
            </div>
            {showGoogle && <div className="mt-4"><GoogleCafeSearch key={f.text} initialQuery={f.text} /></div>}
            {!showGoogle && <p className="mt-2 text-sm text-muted">Or <Link href="/nearby" className="link">browse cafes on the map</Link> around your starting location.</p>}
          </section>
        </section>
      </div>
    </div>
  );
}
