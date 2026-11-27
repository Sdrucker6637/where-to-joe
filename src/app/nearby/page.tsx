"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import CafeImage from "@/components/CafeImage";
import { CompareToggle, SaveButton } from "@/components/CafeActions";
import Icon from "@/components/Icon";
import { RadiusControl } from "@/components/LocationPicker";
import MapCanvas, { type MapPoint } from "@/components/map/MapCanvas";
import { ScoreNumeral, StatusTag } from "@/components/Score";
import { ApiError, nearbyCafesOnGoogle } from "@/lib/api";
import { useCafes } from "@/lib/cafes-context";
import { priceLabel } from "@/lib/categories";
import { distanceTo, fmtDistance, fmtWalk } from "@/lib/geo";
import { useLocation } from "@/lib/location-context";
import type { ScoredCafe } from "@/lib/ranking";
import { fmtScore, isRated } from "@/lib/scoring";
import type { PlaceResult } from "@/lib/types";

interface Entry {
  id: string;
  kind: "journal" | "google";
  name: string;
  lat: number;
  lng: number;
  distance: number;
  scored?: ScoredCafe;
  place?: PlaceResult;
}

type Source = "all" | "journal" | "google";
type Sort = "distance" | "overall" | "workability";

export default function NearbyPage() {
  const { scored, addFromPlace, loading } = useCafes();
  const { location, radiusMeters, radiusMi, hydrated } = useLocation();
  const router = useRouter();

  const [google, setGoogle] = useState<PlaceResult[]>([]);
  const [gState, setGState] = useState<{ loading: boolean; error: string | null; notConfigured: boolean }>({ loading: false, error: null, notConfigured: false });
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [view, setView] = useState<"list" | "map">("list");
  const [source, setSource] = useState<Source>("all");
  const [minOverall, setMinOverall] = useState<number | null>(null);
  const [minWork, setMinWork] = useState<number | null>(null);
  const [sort, setSort] = useState<Sort>("distance");
  const [adding, setAdding] = useState<string | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [addErr, setAddErr] = useState<string | null>(null);
  const itemRefs = useRef(new Map<string, HTMLLIElement>());

  // Google Places nearby cafes for the current location/radius (cached + deduped).
  useEffect(() => {
    if (!hydrated) return;
    let cancelled = false;
    setGState((s) => ({ ...s, loading: true, error: null }));
    nearbyCafesOnGoogle(location.lat, location.lng, radiusMeters)
      .then((r) => {
        if (cancelled) return;
        setGoogle(r);
        setGState({ loading: false, error: null, notConfigured: false });
      })
      .catch((e) => {
        if (cancelled) return;
        setGoogle([]);
        const nc = e instanceof ApiError && e.code === "not_configured";
        setGState({ loading: false, notConfigured: nc, error: nc ? null : e instanceof ApiError ? e.message : "Couldn't load Google cafes." });
      });
    return () => {
      cancelled = true;
    };
  }, [location.lat, location.lng, radiusMeters, hydrated]);

  const entries = useMemo<Entry[]>(() => {
    const out: Entry[] = [];
    const journalPlaceIds = new Set<string>();
    for (const s of scored) {
      if (s.cafe.placeId) journalPlaceIds.add(s.cafe.placeId);
      const d = distanceTo(location, s.cafe);
      if (d === null || d > radiusMeters) continue;
      out.push({ id: s.cafe.id, kind: "journal", name: s.cafe.name, lat: s.cafe.lat!, lng: s.cafe.lng!, distance: d, scored: s });
    }
    for (const p of google) {
      if (journalPlaceIds.has(p.placeId) || p.lat === null || p.lng === null) continue;
      const d = distanceTo(location, p)!;
      if (d > radiusMeters) continue;
      out.push({ id: `g:${p.placeId}`, kind: "google", name: p.name, lat: p.lat, lng: p.lng, distance: d, place: p });
    }
    return out;
  }, [scored, google, location, radiusMeters]);

  const filtered = useMemo(() => {
    const v = (x: number | null | undefined) => (isRated(x) ? x : -Infinity);
    const list = entries.filter((e) => {
      if (source !== "all" && e.kind !== source) return false;
      if (minOverall !== null && !(e.scored && isRated(e.scored.score.overall) && e.scored.score.overall >= minOverall)) return false;
      if (minWork !== null) {
        const w = e.scored?.score.categories.workability;
        if (!(isRated(w) && w >= minWork)) return false;
      }
      return true;
    });
    return list.sort((a, b) => {
      if (sort === "overall") return v(b.scored?.score.overall) - v(a.scored?.score.overall) || a.distance - b.distance;
      if (sort === "workability") return v(b.scored?.score.categories.workability) - v(a.scored?.score.categories.workability) || a.distance - b.distance;
      return a.distance - b.distance;
    });
  }, [entries, source, minOverall, minWork, sort]);

  const points = useMemo<MapPoint[]>(
    () =>
      filtered.map((e) => ({
        id: e.id,
        lat: e.lat,
        lng: e.lng,
        name: e.name,
        kind: e.kind,
        label: e.scored ? (isRated(e.scored.score.overall) ? fmtScore(e.scored.score.overall) : "") : "",
        provisional: e.scored?.score.status === "provisional",
      })),
    [filtered],
  );

  // Drop a selection that's been filtered out.
  useEffect(() => {
    if (selectedId && !filtered.some((e) => e.id === selectedId)) setSelectedId(null);
  }, [filtered, selectedId]);

  function selectFromMap(id: string | null) {
    setSelectedId(id);
    if (id) itemRefs.current.get(id)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }

  async function addGoogle(p: PlaceResult) {
    setAdding(p.placeId);
    setAddErr(null);
    try {
      const cafe = await addFromPlace(p);
      router.push(`/cafe/${cafe.id}/rate`);
    } catch (e) {
      console.error(e);
      setAddErr("Couldn't add that cafe. Please try again.");
      setAdding(null);
    }
  }

  const selected = filtered.find((e) => e.id === selectedId) || null;
  const journalCount = filtered.filter((e) => e.kind === "journal").length;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* Toolbar */}
      <div className="border-b-2 border-espresso bg-crema px-4 py-3 sm:px-6">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <h1 className="hidden font-serif text-[40px] leading-none sm:block">Near<em className="text-terracotta">by</em></h1>
          <div className="hidden items-center gap-2 text-[13px] text-roast md:flex">
            from <span className="font-bold text-espresso" data-testid="nearby-origin">{location.label}</span>
          </div>
          <RadiusControl compact />
          <button type="button" className="btn-secondary btn-sm ml-auto md:hidden" aria-expanded={showFilters} onClick={() => setShowFilters((v) => !v)}>
            <Icon name="sliders" size={14} /> Filters{(source !== "all" || minOverall !== null || minWork !== null) && " •"}
          </button>
          <div className={`w-full flex-wrap items-center gap-2 md:ml-auto md:flex md:w-auto ${showFilters ? "flex" : "hidden"}`}>
            <label className="sr-only" htmlFor="nb-source">Show</label>
            <select id="nb-source" className="input !w-auto !rounded-full !border-2 !border-espresso/30 !py-1.5 text-[13px] font-semibold" value={source} onChange={(e) => setSource(e.target.value as Source)} data-testid="nearby-source">
              <option value="all">All cafes</option>
              <option value="journal">In the journal</option>
              <option value="google">Unrated (Google)</option>
            </select>
            <label className="sr-only" htmlFor="nb-min">Minimum overall</label>
            <select id="nb-min" className="input !w-auto !rounded-full !border-2 !border-espresso/30 !py-1.5 text-[13px] font-semibold" value={minOverall ?? ""} onChange={(e) => setMinOverall(e.target.value ? Number(e.target.value) : null)} data-testid="nearby-min-overall">
              <option value="">Any overall</option>
              {[6, 7, 8, 9].map((m) => <option key={m} value={m}>Overall {m}+</option>)}
            </select>
            <label className="sr-only" htmlFor="nb-work">Minimum workability</label>
            <select id="nb-work" className="input !w-auto !rounded-full !border-2 !border-espresso/30 !py-1.5 text-[13px] font-semibold" value={minWork ?? ""} onChange={(e) => setMinWork(e.target.value ? Number(e.target.value) : null)}>
              <option value="">Any workability</option>
              {[6, 7, 8, 9].map((m) => <option key={m} value={m}>Work {m}+</option>)}
            </select>
            <label className="sr-only" htmlFor="nb-sort">Sort</label>
            <select id="nb-sort" className="input !w-auto !rounded-full !border-2 !border-espresso/30 !py-1.5 text-[13px] font-semibold" value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
              <option value="distance">Nearest</option>
              <option value="overall">Highest overall</option>
              <option value="workability">Best workability</option>
            </select>
          </div>
        </div>
      </div>

      {/* Mobile map/list toggle */}
      <div className="flex border-b-2 border-espresso md:hidden" role="tablist" aria-label="View">
        {(["list", "map"] as const).map((v) => (
          <button key={v} role="tab" aria-selected={view === v} onClick={() => setView(v)} className={`flex flex-1 items-center justify-center gap-1.5 py-2 text-[13px] ${view === v ? "bg-espresso font-bold text-cream" : "font-semibold text-muted"}`}>
            <Icon name={v} size={15} /> {v === "list" ? "List" : "Map"}
          </button>
        ))}
      </div>

      <div className="flex min-h-0 flex-1">
        {/* Results (≈40%) */}
        <section aria-label="Nearby cafes" className={`min-h-0 w-full overflow-y-auto border-r-2 border-espresso bg-cream md:block md:w-[40%] ${view === "list" ? "block" : "hidden"}`}>
          <div className="sticky top-0 z-10 flex items-baseline justify-between border-b-2 border-espresso/15 bg-cream/95 px-4 py-2 text-[13px] text-roast backdrop-blur sm:px-6">
            <span aria-live="polite" data-testid="nearby-count">
              <span className="numeral mr-0.5 text-[28px] text-terracotta">{filtered.length}</span> within {radiusMi} mi
              {journalCount > 0 && <> · {journalCount} rated</>}
            </span>
            {gState.loading && <span className="text-muted">Checking Google…</span>}
          </div>
          {gState.error && (
            <p role="alert" className="border-b border-line bg-clay-wash/60 px-4 py-2 text-[13px] text-danger sm:px-6">
              Google Places: {gState.error} Showing journal cafes only.
            </p>
          )}
          {gState.notConfigured && (
            <p className="border-b border-line bg-stone/50 px-4 py-2 text-[12.5px] text-roast sm:px-6">Google Places isn't configured — showing journal cafes only.</p>
          )}
          {addErr && <p role="alert" className="px-4 py-2 text-[13px] text-danger sm:px-6">{addErr}</p>}

          {loading ? (
            <p className="p-6 text-sm text-muted">Loading the journal…</p>
          ) : filtered.length === 0 ? (
            <div className="p-8 text-center">
              <p className="font-serif text-xl">No cafes within {radiusMi} mi</p>
              <p className="mt-1 text-sm text-muted">Widen the radius, relax a filter, or change your starting point.</p>
            </div>
          ) : (
            <ul>
              {filtered.map((e) => {
                const active = e.id === selectedId;
                const s = e.scored;
                return (
                  <li
                    key={e.id}
                    ref={(n) => {
                      if (n) itemRefs.current.set(e.id, n);
                      else itemRefs.current.delete(e.id);
                    }}
                    onMouseEnter={() => setHoveredId(e.id)}
                    onMouseLeave={() => setHoveredId((h) => (h === e.id ? null : h))}
                    onFocus={() => setHoveredId(e.id)}
                    onBlur={() => setHoveredId((h) => (h === e.id ? null : h))}
                    className={`relative border-b-2 border-espresso/10 transition-colors ${active ? "bg-ochre-wash" : "hover:bg-paper"}`}
                    data-testid="nearby-item"
                    data-id={e.id}
                    aria-current={active ? "true" : undefined}
                  >
                    {active && <span className="absolute inset-y-0 left-0 w-[5px] bg-terracotta" aria-hidden="true" />}
                    <div className="flex gap-3 px-4 py-3 sm:px-6">
                      {s ? (
                        <Link href={`/cafe/${s.cafe.id}`} className="flex min-w-0 flex-1 gap-3" data-testid="nearby-open">
                          <CafeImage cafe={s.cafe} width={200} className="h-[4.5rem] w-24 shrink-0" />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate font-serif text-[24px] leading-none">{e.name}</span>
                            <span className="num block text-[12.5px] text-muted">
                              {fmtDistance(e.distance)}{fmtWalk(e.distance) && ` · ${fmtWalk(e.distance)}`}
                              {s.cafe.priceLevel !== null && ` · ${priceLabel(s.cafe.priceLevel)}`}
                            </span>
                            <span className="mt-0.5 flex flex-wrap items-center gap-x-3 text-[12.5px]">
                              <span className="num"><span className="text-muted">Work</span> <b className="font-semibold">{fmtScore(s.score.categories.workability)}</b></span>
                              <StatusTag status={s.score.status} rated={s.score.ratedCount} total={s.score.total} workRated={s.score.workability.ratedCount} />
                            </span>
                          </span>
                          <span className="shrink-0 text-right">
                            <ScoreNumeral value={s.score.overall} status={s.score.status} size="md" />
                          </span>
                        </Link>
                      ) : (
                        <button type="button" onClick={() => setSelectedId(e.id)} className="flex min-w-0 flex-1 gap-3 text-left">
                          <span className="flex h-[4.5rem] w-24 shrink-0 items-center justify-center border-2 border-dashed border-forest/40 bg-forest-wash text-forest">
                            <Icon name="cup" size={20} />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate font-serif text-[24px] leading-none">{e.name}</span>
                            <span className="num block text-[12.5px] text-muted">
                              {fmtDistance(e.distance)}{fmtWalk(e.distance) && ` · ${fmtWalk(e.distance)}`}
                            </span>
                            <span className="block text-[12.5px] text-muted">
                              Not yet rated{e.place?.rating !== null && e.place?.rating !== undefined && <> · Google {e.place.rating.toFixed(1)}★</>}
                            </span>
                          </span>
                        </button>
                      )}
                      <button
                        type="button"
                        className="self-center rounded p-1.5 text-muted hover:bg-stone hover:text-espresso"
                        onClick={() => {
                          setSelectedId(e.id);
                          setView("map");
                        }}
                        aria-label={`Show ${e.name} on the map`}
                        title="Show on map"
                        data-testid="nearby-locate"
                      >
                        <Icon name="pin" size={17} />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Map (≈60%) */}
        <section aria-label="Map" className={`relative min-h-0 flex-1 md:block ${view === "map" ? "block" : "hidden"}`}>
          <MapCanvas
            center={{ lat: location.lat, lng: location.lng, label: location.label }}
            radiusMeters={radiusMeters}
            points={points}
            selectedId={selectedId}
            hoveredId={hoveredId}
            onSelect={selectFromMap}
          />
          {selected && (
            <div className="absolute inset-x-3 bottom-3 z-40 md:left-4 md:right-auto md:w-[22rem]" data-testid="map-preview">
              <div className="flex gap-3 border-2 border-espresso bg-paper p-3 shadow-[6px_6px_0_rgb(var(--terracotta))]">
                {selected.scored ? (
                  <CafeImage cafe={selected.scored.cafe} width={200} className="h-20 w-24 shrink-0" />
                ) : (
                  <span className="flex h-20 w-24 shrink-0 items-center justify-center border-2 border-dashed border-forest/40 bg-forest-wash text-forest"><Icon name="cup" size={22} /></span>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-serif text-[26px] leading-none">{selected.name}</p>
                    <button onClick={() => setSelectedId(null)} className="-mr-1 -mt-1 rounded p-1 text-muted hover:text-espresso" aria-label="Close preview">
                      <Icon name="close" size={14} />
                    </button>
                  </div>
                  <p className="num text-[12.5px] text-muted">{fmtDistance(selected.distance)}{fmtWalk(selected.distance) && ` · ${fmtWalk(selected.distance)}`}</p>
                  {selected.scored ? (
                    <>
                      <p className="num mt-1 text-[13px]">
                        Overall <b className="font-semibold">{fmtScore(selected.scored.score.overall)}</b>
                        {selected.scored.score.status === "provisional" && <span className="text-clay"> (provisional)</span>}
                        {" · "}Work <b className="font-semibold">{fmtScore(selected.scored.score.categories.workability)}</b>
                      </p>
                      <div className="mt-2 flex items-center gap-1">
                        <Link href={`/cafe/${selected.scored.cafe.id}`} className="btn-primary btn-sm">View cafe</Link>
                        <SaveButton cafe={selected.scored.cafe} />
                        <CompareToggle cafe={selected.scored.cafe} />
                      </div>
                    </>
                  ) : (
                    <>
                      <p className="mt-1 text-[13px] text-muted">
                        Not in the journal{selected.place?.rating != null && <> · Google {selected.place.rating.toFixed(1)}★</>}
                      </p>
                      <div className="mt-2 flex gap-2">
                        <button className="btn-primary btn-sm" disabled={adding === selected.place?.placeId} onClick={() => selected.place && addGoogle(selected.place)}>
                          {adding === selected.place?.placeId ? "Adding…" : "Add & rate"}
                        </button>
                        {selected.place?.mapsUri && (
                          <a className="btn-ghost btn-sm" href={selected.place.mapsUri} target="_blank" rel="noreferrer">Google Maps <Icon name="external" size={13} /></a>
                        )}
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
