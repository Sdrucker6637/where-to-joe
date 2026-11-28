"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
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
import { useMedia } from "@/lib/useMedia";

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

const toggleIn = <T,>(arr: T[], v: T) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);

function Group({ legend, hint, children }: { legend: string; hint?: string; children: React.ReactNode }) {
  return (
    <fieldset>
      <legend className="dept text-[15px] text-espresso">{legend}</legend>
      {hint && <p className="mt-0.5 text-[13px] text-muted">{hint}</p>}
      <div className="mt-2 flex flex-wrap gap-1.5">{children}</div>
    </fieldset>
  );
}

/** Every filter, in one panel: a sidebar on wide screens, a sheet on phones. */
function FilterPanel({ f, setF, allTags }: { f: CafeFilters; setF: React.Dispatch<React.SetStateAction<CafeFilters>>; allTags: string[] }) {
  const set = <K extends keyof CafeFilters>(k: K, v: CafeFilters[K]) => setF((x) => ({ ...x, [k]: v }));
  return (
    <div className="space-y-6">
      <Group legend="Price">
        {[1, 2, 3, 4].map((p) => (
          <button key={p} className={`chip ${f.prices.includes(p) ? "chip-on" : ""}`} aria-pressed={f.prices.includes(p)} onClick={() => set("prices", toggleIn(f.prices, p))}>
            {PRICE_LABELS[p]}
          </button>
        ))}
      </Group>
      <Group legend="Overall at least">
        {MIN_OPTIONS.map((m) => (
          <button key={m} className={`chip num ${f.minOverall === m ? "chip-on" : ""}`} aria-pressed={f.minOverall === m} onClick={() => set("minOverall", f.minOverall === m ? null : m)}>
            {m}+
          </button>
        ))}
      </Group>
      <Group legend="Workability at least">
        {MIN_OPTIONS.map((m) => (
          <button key={m} className={`chip num ${f.minWorkability === m ? "chip-on" : ""}`} aria-pressed={f.minWorkability === m} onClick={() => set("minWorkability", f.minWorkability === m ? null : m)} data-testid={`work-min-${m}`}>
            {m}+
          </button>
        ))}
      </Group>
      <Group legend="For working" hint={`From the circle's own ratings of ${TRAIT_THRESHOLD}+ only, never inferred.`}>
        {(Object.keys(TRAIT_LABELS) as WorkSubcategory[]).map((t) => (
          <button key={t} className={`chip ${f.traits.includes(t) ? "chip-on" : ""}`} aria-pressed={f.traits.includes(t)} onClick={() => set("traits", toggleIn(f.traits, t))}>
            {TRAIT_LABELS[t]}
          </button>
        ))}
      </Group>
      {allTags.length > 0 && (
        <Group legend="Characteristics">
          {allTags.map((t) => (
            <button key={t} className={`chip ${f.tags.includes(t) ? "chip-on" : ""}`} aria-pressed={f.tags.includes(t)} onClick={() => set("tags", toggleIn(f.tags, t))}>
              {t}
            </button>
          ))}
        </Group>
      )}
      <fieldset className="space-y-2">
        <legend className="dept mb-1 text-[15px] text-espresso">Show only</legend>
        <label className="flex min-h-[2.25rem] items-center gap-2.5 text-[15px]">
          <input type="checkbox" className="h-4 w-4 accent-[rgb(var(--olive))]" checked={f.completeOnly} onChange={(e) => set("completeOnly", e.target.checked)} />
          Fully rated cafes
        </label>
        <label className="flex min-h-[2.25rem] items-center gap-2.5 text-[15px]">
          <input type="checkbox" className="h-4 w-4 accent-[rgb(var(--olive))]" checked={f.savedOnly} onChange={(e) => set("savedOnly", e.target.checked)} />
          Saved cafes
        </label>
      </fieldset>
    </div>
  );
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
  const [sheet, setSheet] = useState(false);
  const wide = useMedia("(min-width: 1024px)");
  const searchGoogle = () => f.text.trim() && setGoogleQuery(f.text.trim());
  const set = <K extends keyof CafeFilters>(k: K, v: CafeFilters[K]) => setF((x) => ({ ...x, [k]: v }));

  const allTags = useMemo(() => {
    const counts = new Map<string, number>();
    cafes.forEach((c) => c.tags.forEach((t) => counts.set(t, (counts.get(t) || 0) + 1)));
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 14).map(([t]) => t);
  }, [cafes]);

  const results = useMemo(() => sortList(applyFilters(scored, f), sort, location), [scored, f, sort, location]);
  const activeCount =
    f.prices.length + (f.minOverall !== null ? 1 : 0) + (f.minWorkability !== null ? 1 : 0) + (f.completeOnly ? 1 : 0) + f.traits.length + f.tags.length + (f.savedOnly ? 1 : 0);
  const clear = () => setF((x) => ({ ...emptyFilters(), text: x.text }));

  useEffect(() => {
    if (!sheet) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setSheet(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [sheet]);
  useEffect(() => {
    if (wide) setSheet(false);
  }, [wide]);

  return (
    <div>
      <PageHeader
        folio="02"
        title={<>Discover <span className="voice">the whole guide</span></>}
        intro="Every cafe the circle has logged. Search it, filter it, or sort it."
      >
        <form
          role="search"
          className="relative block max-w-3xl"
          onSubmit={(e) => {
            e.preventDefault();
            searchGoogle();
          }}
        >
          <label htmlFor="discover-q" className="dept text-[15px] text-espresso">Search the guide</label>
          <div className="mt-1 flex items-end gap-3">
            <div className="relative min-w-0 flex-1">
              <Icon name="search" size={20} className="pointer-events-none absolute left-0 top-1/2 -translate-y-1/2 text-olive" />
              <input
                className="field-line !pl-8 !pr-10"
                id="discover-q"
                type="search"
                value={f.text}
                onChange={(e) => {
                  set("text", e.target.value);
                  if (!e.target.value.trim()) setGoogleQuery(null);
                }}
                placeholder="Name, neighborhood, street or trait"
                aria-describedby="discover-q-help"
                data-testid="discover-search"
              />
              {f.text && (
                <button
                  type="button"
                  onClick={() => {
                    set("text", "");
                    setGoogleQuery(null);
                  }}
                  className="absolute right-0 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center text-muted hover:text-espresso"
                  aria-label="Clear search"
                >
                  <Icon name="close" size={16} />
                </button>
              )}
            </div>
            <button type="submit" className="btn-primary mb-0.5 shrink-0" disabled={!f.text.trim()} data-testid="discover-submit">
              Search
            </button>
          </div>
          <p id="discover-q-help" className="mt-2 text-[14px] text-muted">
            The list below narrows as you type. <span className="font-semibold text-roast">Search</span> also checks Google for cafes that aren&apos;t in the guide yet.
          </p>
        </form>
      </PageHeader>

      <div className="mx-auto grid max-w-page gap-10 px-4 pb-14 pt-5 sm:px-6 lg:grid-cols-[15.5rem_minmax(0,1fr)] lg:pt-10">
        {wide && (
          <aside aria-label="Filters" className="self-start lg:sticky lg:top-24">
            <div className="mb-5 flex items-baseline justify-between border-b border-line pb-2">
              <h2 className="voice text-[28px] leading-none">Filters</h2>
              {activeCount > 0 && (
                <button className="text-[14px] font-semibold text-olive underline underline-offset-2" onClick={clear}>Clear {activeCount}</button>
              )}
            </div>
            <FilterPanel f={f} setF={setF} allTags={allTags} />
          </aside>
        )}

        <section aria-label="Results" className="min-w-0">
          {/* Phones: a few quick filters and the full set in a sheet. */}
          {!wide && (
            <div className="-mx-4 mb-3 flex gap-2 overflow-x-auto px-4 pb-1">
              <button className={`chip shrink-0 ${activeCount ? "chip-on" : ""}`} onClick={() => setSheet(true)} aria-haspopup="dialog" data-testid="filters-open">
                <Icon name="sliders" size={15} /> Filters{activeCount ? ` (${activeCount})` : ""}
              </button>
              <button className={`chip shrink-0 ${f.completeOnly ? "chip-on" : ""}`} aria-pressed={f.completeOnly} onClick={() => set("completeOnly", !f.completeOnly)}>Fully rated</button>
              <button className={`chip shrink-0 ${f.minWorkability === 8 ? "chip-on" : ""}`} aria-pressed={f.minWorkability === 8} onClick={() => set("minWorkability", f.minWorkability === 8 ? null : 8)}>Work 8+</button>
              <button className={`chip shrink-0 ${f.traits.includes("wifi") ? "chip-on" : ""}`} aria-pressed={f.traits.includes("wifi")} onClick={() => set("traits", toggleIn(f.traits, "wifi"))}>Strong Wi-Fi</button>
              <button className={`chip shrink-0 ${f.savedOnly ? "chip-on" : ""}`} aria-pressed={f.savedOnly} onClick={() => set("savedOnly", !f.savedOnly)}>Saved</button>
            </div>
          )}

          <div className="flex flex-wrap items-end justify-between gap-3 border-b-[3px] border-espresso pb-2">
            <p className="text-[15px] text-roast" aria-live="polite" data-testid="discover-count">
              <span className="figure mr-1.5 text-[44px] text-espresso">{results.length}</span>of {cafes.length} cafes
              {f.text.trim() && <> matching <span className="voice text-[17px] text-espresso">&ldquo;{f.text.trim()}&rdquo;</span></>}
            </p>
            <label className="flex items-center gap-2 text-[14px] text-roast">
              Sort
              <select className="input !w-auto !py-1.5 !text-[15px]" value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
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
                title={cafes.length === 0 ? "No cafes in the guide yet" : "Nothing in the guide matches"}
                action={
                  f.text.trim() && googleQuery !== f.text.trim() ? (
                    <button className="btn-secondary" onClick={searchGoogle}>
                      <Icon name="search" size={15} /> Search Google for “{f.text.trim()}”
                    </button>
                  ) : activeCount ? (
                    <button className="btn-secondary" onClick={clear}>Clear filters</button>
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
            <section className="relative mt-12 overflow-hidden bg-sage-wash p-4 sm:p-7" aria-labelledby="google-title" data-testid="discover-google">
              <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
                <h2 id="google-title" className="font-serif text-[28px] font-medium leading-tight">Further afield, <span className="voice">on Google</span>: “{googleQuery}”</h2>
                <button className="text-[14px] font-semibold text-roast underline underline-offset-2" onClick={() => setGoogleQuery(null)}>Hide</button>
              </div>
              <GoogleCafeSearch query={googleQuery} />
            </section>
          ) : (
            f.text.trim() &&
            results.length > 0 && (
              <p className="mt-8 text-[15px] text-roast">
                Not seeing it?{" "}
                <button className="link" onClick={searchGoogle} data-testid="discover-search-google">
                  Search Google for “{f.text.trim()}”
                </button>
              </p>
            )
          )}

          {excluded.length > 0 && (
            <div className="mt-10 text-[14px] text-muted" data-testid="excluded-note">
              <button className="underline underline-offset-2" aria-expanded={showExcluded} onClick={() => setShowExcluded((v) => !v)}>
                {excluded.length} journal {excluded.length === 1 ? "entry isn't" : "entries aren't"} counted as cafes
              </button>
              {showExcluded && (
                <ul className="mt-2 space-y-1">
                  {excluded.map(({ cafe, verdict }) => (
                    <li key={cafe.id}>
                      <Link href={`/cafe/${cafe.id}`} className="link">{cafe.name}</Link> — {verdict.reason}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </section>
      </div>

      {/* Filter sheet (phones) */}
      {sheet && !wide && (
        <div className="fixed inset-0 z-50 flex flex-col justify-end" role="dialog" aria-modal="true" aria-label="Filters">
          <button className="absolute inset-0 bg-espresso/40" aria-label="Close filters" onClick={() => setSheet(false)} />
          <div className="relative max-h-[85dvh] overflow-y-auto rounded-t-lg bg-paper px-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] pt-4 shadow-float">
            <div className="sticky top-0 -mx-5 mb-4 flex items-center justify-between border-b border-line bg-paper px-5 pb-3">
              <h2 className="voice text-[28px] leading-none">Filters</h2>
              <div className="flex items-center gap-1">
                {activeCount > 0 && <button className="btn-ghost btn-sm" onClick={clear}>Clear {activeCount}</button>}
                <button className="btn-primary btn-sm" onClick={() => setSheet(false)} autoFocus>
                  Show {results.length}
                </button>
              </div>
            </div>
            <FilterPanel f={f} setF={setF} allTags={allTags} />
          </div>
        </div>
      )}
    </div>
  );
}
