"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import CafeCard from "@/components/CafeCard";
import GoogleCafeSearch from "@/components/GoogleCafeSearch";
import Icon from "@/components/Icon";
import PageHeader from "@/components/PageHeader";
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
  const { scored, loading, cafes, excluded } = useCafes();
  const { location } = useLocation();
  const [f, setF] = useState<CafeFilters>(emptyFilters);
  const [sort, setSort] = useState<Sort>("overall");
  // The Google search runs from the same search box — on Enter or the
  // button below the results — so it never bills per keystroke.
  const [googleQuery, setGoogleQuery] = useState<string | null>(null);
  const [showExcluded, setShowExcluded] = useState(false);
  const searchGoogle = () => f.text.trim() && setGoogleQuery(f.text.trim());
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
    <div>
      <PageHeader
        kicker="Discover"
        tone="crema"
        title={<>Browse the <em className="text-terracotta-ink">journal</em></>}
        intro="Search and browse every cafe in the journal by name, neighborhood, address, city or characteristic. Press Enter to also search Google for cafes not in the journal yet."
      >
        <form
          role="search"
          className="relative block max-w-3xl"
          onSubmit={(e) => {
            e.preventDefault();
            searchGoogle();
          }}
        >
          <label htmlFor="discover-q" className="sr-only">Search cafes</label>
          <Icon name="search" size={20} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-terracotta" />
          <input
            className="input !rounded-full !border-2 !border-espresso !py-3.5 !pl-12 !text-[16px]"
            id="discover-q"
            type="search"
            value={f.text}
            onChange={(e) => {
              set("text", e.target.value);
              if (!e.target.value.trim()) setGoogleQuery(null);
            }}
            placeholder="e.g. Chelsea, pour-over, Bleecker St, quiet"
            data-testid="discover-search"
          />
        </form>
      </PageHeader>

      <div className="mx-auto grid max-w-page gap-10 px-4 py-10 sm:px-6 lg:grid-cols-[16rem_minmax(0,1fr)]">
        <aside aria-label="Filters" className="space-y-6 self-start border-2 border-espresso bg-paper p-5 lg:sticky lg:top-24">
          <div className="flex items-baseline justify-between">
            <h2 className="font-serif text-[34px] leading-none">Filters</h2>
            {activeCount > 0 && (
              <button className="text-[13px] font-semibold text-terracotta-ink underline underline-offset-2" onClick={() => setF((x) => ({ ...emptyFilters(), text: x.text }))}>
                Clear {activeCount}
              </button>
            )}
          </div>

          <fieldset>
            <legend className="mb-2 text-[11px] font-bold uppercase tracking-label text-espresso">Price</legend>
            <div className="flex flex-wrap gap-1.5">
              {[1, 2, 3, 4].map((p) => (
                <button key={p} className={`chip ${f.prices.includes(p) ? "chip-on" : ""}`} aria-pressed={f.prices.includes(p)} onClick={() => set("prices", toggleIn(f.prices, p))}>
                  {PRICE_LABELS[p]}
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className="mb-2 text-[11px] font-bold uppercase tracking-label text-espresso">Overall score</legend>
            <div className="flex flex-wrap gap-1.5">
              {MIN_OPTIONS.map((m) => (
                <button key={m} className={`chip ${f.minOverall === m ? "chip-on" : ""}`} aria-pressed={f.minOverall === m} onClick={() => set("minOverall", f.minOverall === m ? null : m)}>
                  {m}+
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className="mb-2 text-[11px] font-bold uppercase tracking-label text-espresso">Workability</legend>
            <div className="flex flex-wrap gap-1.5">
              {MIN_OPTIONS.map((m) => (
                <button key={m} className={`chip ${f.minWorkability === m ? "chip-on" : ""}`} aria-pressed={f.minWorkability === m} onClick={() => set("minWorkability", f.minWorkability === m ? null : m)} data-testid={`work-min-${m}`}>
                  {m}+
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className="mb-1 text-[11px] font-bold uppercase tracking-label text-espresso">For working</legend>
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
              <legend className="mb-2 text-[11px] font-bold uppercase tracking-label text-espresso">Characteristics</legend>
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
            <legend className="mb-2 text-[11px] font-bold uppercase tracking-label text-espresso">Other</legend>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" className="accent-[rgb(var(--terracotta))]" checked={f.completeOnly} onChange={(e) => set("completeOnly", e.target.checked)} />
              Fully rated only
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" className="accent-[rgb(var(--terracotta))]" checked={f.savedOnly} onChange={(e) => set("savedOnly", e.target.checked)} />
              Saved only
            </label>
          </fieldset>
        </aside>

        <section aria-label="Results">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b-[3px] border-espresso pb-3">
            <p className="text-sm text-roast" aria-live="polite" data-testid="discover-count">
              <span className="numeral mr-1 text-[40px] text-terracotta">{results.length}</span> of {cafes.length} cafes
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
                title={cafes.length === 0 ? "No cafes in the journal yet" : "Nothing in the journal matches"}
                action={
                  f.text.trim() && googleQuery !== f.text.trim() ? (
                    <button className="btn-secondary" onClick={searchGoogle}>
                      <Icon name="search" size={14} /> Search Google for “{f.text.trim()}”
                    </button>
                  ) : undefined
                }
              >
                {f.text.trim() ? "Loosen a filter, or look for it on Google." : cafes.length === 0 ? "Search for a cafe by name above to find it on Google Places." : "Loosen a filter to see more cafes."}
              </EmptyState>
            </div>
          ) : (
            <div>{results.map((s) => <CafeCard key={s.cafe.id} s={s} />)}</div>
          )}

          {/* Google results for the same query — no second search box. */}
          {googleQuery ? (
            <section className="mt-10 border-t-[3px] border-espresso pt-5" aria-labelledby="google-title" data-testid="discover-google">
              <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
                <h2 id="google-title" className="font-serif text-[34px] leading-none">
                  On Google: <em className="text-terracotta-ink">“{googleQuery}”</em>
                </h2>
                <button className="text-[13px] font-semibold text-roast underline underline-offset-2" onClick={() => setGoogleQuery(null)}>Hide</button>
              </div>
              <GoogleCafeSearch query={googleQuery} />
            </section>
          ) : (
            f.text.trim() &&
            results.length > 0 && (
              <p className="mt-8 text-[13.5px] text-roast">
                Not seeing it?{" "}
                <button className="link font-semibold" onClick={searchGoogle} data-testid="discover-search-google">
                  Search Google for “{f.text.trim()}”
                </button>
              </p>
            )
          )}

          {excluded.length > 0 && (
            <div className="mt-10 text-[13px] text-muted" data-testid="excluded-note">
              <button className="underline underline-offset-2" aria-expanded={showExcluded} onClick={() => setShowExcluded((v) => !v)}>
                {excluded.length} journal {excluded.length === 1 ? "entry isn't" : "entries aren't"} counted as cafes
              </button>
              {showExcluded && (
                <ul className="mt-2 space-y-1">
                  {excluded.map(({ cafe, verdict }) => (
                    <li key={cafe.id}>
                      <Link href={`/cafe/${cafe.id}`} className="link font-semibold text-roast">{cafe.name}</Link> — {verdict.reason}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
