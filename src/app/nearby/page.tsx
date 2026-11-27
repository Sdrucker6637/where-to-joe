"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import CafeImage from "@/components/CafeImage";
import Icon from "@/components/Icon";
import { RadiusControl } from "@/components/LocationPicker";
import MapCanvas, { type MapPoint } from "@/components/map/MapCanvas";
import { ScoreNumeral } from "@/components/Score";
import { ApiError, nearbyCafesOnGoogle } from "@/lib/api";
import { useCafes } from "@/lib/cafes-context";
import { classifyPlace } from "@/lib/classify";
import { distanceTo, fmtDistance, fmtWalk } from "@/lib/geo";
import { useLocation } from "@/lib/location-context";
import type { ScoredCafe } from "@/lib/ranking";
import { fmtScore, isRated } from "@/lib/scoring";
import { drawPicks } from "@/lib/shuffle";
import type { PlaceResult } from "@/lib/types";

interface Entry {
  id: string;
  kind: "journal" | "google";
  name: string;
  lat: number;
  lng: number;
  distance: number;
  href: string;
  scored?: ScoredCafe;
  place?: PlaceResult;
}

/** How many cafes one shuffle shows. */
const PICKS = 6;

/**
 * Nearby: open it and see cafes around the selected starting location.
 * A random handful is shown (like the bar app's random nearby discovery);
 * Shuffle draws a new set, avoiding repeats until the pool runs out.
 * The map always shows exactly the cafes in the list.
 */
export default function NearbyPage() {
  const { scored, cafes, excluded, loading } = useCafes();
  const { location, radiusMeters, radiusMi, hydrated } = useLocation();

  const [google, setGoogle] = useState<PlaceResult[]>([]);
  const [gState, setGState] = useState<{ loading: boolean; error: string | null; notConfigured: boolean; forKey: string }>({ loading: true, error: null, notConfigured: false, forKey: "" });
  const [mode, setMode] = useState<"picks" | "all">("picks");
  const [pickIds, setPickIds] = useState<string[]>([]);
  const pickRef = useRef<string[]>([]);
  pickRef.current = pickIds;
  const seen = useRef<Set<string>>(new Set());
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [view, setView] = useState<"list" | "map">("list");
  const itemRefs = useRef(new Map<string, HTMLLIElement>());

  // Qualifying Google cafes around the starting location (server-classified, cached).
  const placeKey = `${location.lat},${location.lng},${radiusMeters}`;
  useEffect(() => {
    if (!hydrated) return;
    let cancelled = false;
    setGState((s) => ({ ...s, loading: true, error: null }));
    nearbyCafesOnGoogle(location.lat, location.lng, radiusMeters)
      .then((r) => {
        if (cancelled) return;
        setGoogle(r);
        setGState({ loading: false, error: null, notConfigured: false, forKey: placeKey });
      })
      .catch((e) => {
        if (cancelled) return;
        setGoogle([]);
        const nc = e instanceof ApiError && e.code === "not_configured";
        setGState({ loading: false, notConfigured: nc, error: nc ? null : e instanceof ApiError ? e.message : "Couldn't load Google cafes.", forKey: placeKey });
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [placeKey, hydrated]);

  // The pool: journal cafes (already classified) + Google cafes not in the journal.
  const pool = useMemo<Entry[]>(() => {
    const out: Entry[] = [];
    // Any journal record — including ones marked "not a cafe" — suppresses the
    // Google duplicate, so a manual correction sticks here too.
    const journalPlaceIds = new Set<string>([...cafes, ...excluded.map((x) => x.cafe)].map((c) => c.placeId || "").filter(Boolean));
    for (const s of scored) {
      const d = distanceTo(location, s.cafe);
      if (d === null || d > radiusMeters) continue;
      out.push({ id: s.cafe.id, kind: "journal", name: s.cafe.name, lat: s.cafe.lat!, lng: s.cafe.lng!, distance: d, href: `/cafe/${s.cafe.id}`, scored: s });
    }
    for (const p of google) {
      if (journalPlaceIds.has(p.placeId) || p.lat === null || p.lng === null || !classifyPlace(p).isCafe) continue;
      const d = distanceTo(location, p)!;
      if (d > radiusMeters) continue;
      out.push({ id: `g:${p.placeId}`, kind: "google", name: p.name, lat: p.lat, lng: p.lng, distance: d, href: `/place/${encodeURIComponent(p.placeId)}`, place: p });
    }
    return out.sort((a, b) => a.distance - b.distance);
  }, [scored, cafes, excluded, google, location, radiusMeters]);

  const byId = useMemo(() => new Map(pool.map((e) => [e.id, e])), [pool]);
  const poolKey = useMemo(() => pool.map((e) => e.id).sort().join("|"), [pool]);
  // Picks are drawn once the Google results for *this* location are in, so a
  // first draw never comes from journal cafes alone.
  const ready = !loading && !gState.loading && gState.forKey === placeKey;

  function shuffle() {
    const r = drawPicks(pool, PICKS, seen.current, new Set(pickIds));
    seen.current = r.seen;
    setPickIds(r.picks.map((e) => e.id));
    setSelectedId(null);
  }

  // A new starting point or radius starts a fresh cycle.
  useEffect(() => {
    seen.current = new Set();
  }, [placeKey]);

  // Draw automatically whenever the pool changes (first load, Google results
  // arriving, location or radius change). Kept picks that are still in the
  // pool survive a refresh of the same area.
  useEffect(() => {
    if (!ready) return;
    const cur = pickRef.current;
    const still = cur.filter((id) => byId.has(id));
    if (still.length === cur.length && still.length === Math.min(PICKS, pool.length)) return;
    const r = drawPicks(pool.filter((e) => !still.includes(e.id)), PICKS - still.length, seen.current);
    const ids = [...still, ...r.picks.map((e) => e.id)];
    seen.current = new Set([...seen.current, ...ids]);
    setPickIds(ids);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [poolKey, ready]);

  const shown = useMemo(() => {
    if (mode === "all") return pool;
    return pickIds.map((id) => byId.get(id)).filter((e): e is Entry => !!e).sort((a, b) => a.distance - b.distance);
  }, [mode, pool, pickIds, byId]);

  const points = useMemo<MapPoint[]>(
    () =>
      shown.map((e) => ({
        id: e.id,
        lat: e.lat,
        lng: e.lng,
        name: e.name,
        kind: e.kind,
        label: e.scored ? (isRated(e.scored.score.overall) ? fmtScore(e.scored.score.overall) : "") : "",
        provisional: e.scored?.score.status === "provisional",
      })),
    [shown],
  );

  useEffect(() => {
    if (selectedId && !shown.some((e) => e.id === selectedId)) setSelectedId(null);
  }, [shown, selectedId]);

  function selectFromMap(id: string | null) {
    setSelectedId(id);
    if (id) itemRefs.current.get(id)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }

  const selected = shown.find((e) => e.id === selectedId) || null;
  const busy = !ready && (mode === "picks" || pool.length === 0);
  const canShuffle = mode === "picks" && pool.length > PICKS;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* Toolbar: where from, how far, shuffle. Nothing to configure. */}
      <div className="border-b-2 border-espresso bg-crema px-4 py-3 sm:px-6">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <h1 className="hidden font-serif text-[40px] leading-none sm:block">Near<em className="text-terracotta">by</em></h1>
          <p className="min-w-0 text-[13px] text-roast">
            Cafes near <span className="font-bold text-espresso" data-testid="nearby-origin">{location.label}</span>
          </p>
          <div className="flex w-full items-center gap-2 sm:ml-auto sm:w-auto sm:flex-1">
            <RadiusControl compact />
            <button
              type="button"
              className="btn-primary btn-sm ml-auto shrink-0"
              aria-label={mode === "all" ? "Random picks" : "Shuffle"}
              onClick={() => (mode === "all" ? setMode("picks") : shuffle())}
              disabled={mode === "picks" && !canShuffle}
              title={mode === "picks" && !canShuffle ? "Every cafe in range is already showing" : "Show a different random set"}
              data-testid="nearby-shuffle"
            >
              <Icon name="shuffle" size={15} /> <span className="hidden min-[420px]:inline">{mode === "all" ? "Random picks" : "Shuffle"}</span>
            </button>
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
        <section aria-label="Nearby cafes" className={`min-h-0 w-full overflow-y-auto border-r-2 border-espresso bg-cream md:block md:w-[40%] ${view === "list" ? "block" : "hidden"}`}>
          <div className="sticky top-0 z-10 flex items-baseline justify-between gap-3 border-b-2 border-espresso/15 bg-cream/95 px-4 py-2 text-[13px] text-roast backdrop-blur sm:px-6">
            <span aria-live="polite" data-testid="nearby-count">
              {mode === "picks" ? (
                <>
                  <span className="numeral mr-0.5 text-[28px] text-terracotta">{shown.length}</span> random {shown.length === 1 ? "pick" : "picks"} of {pool.length} within {radiusMi} mi
                </>
              ) : (
                <>
                  <span className="numeral mr-0.5 text-[28px] text-terracotta">{pool.length}</span> cafes within {radiusMi} mi
                </>
              )}
            </span>
            {gState.loading ? (
              <span className="text-muted">Finding cafes…</span>
            ) : (
              pool.length > PICKS && (
                <button type="button" className="font-semibold text-terracotta-ink underline underline-offset-2" onClick={() => setMode(mode === "all" ? "picks" : "all")} data-testid="nearby-mode">
                  {mode === "all" ? "Back to random picks" : `See all ${pool.length}`}
                </button>
              )
            )}
          </div>
          {gState.error && (
            <p role="alert" className="border-b border-line bg-clay-wash/60 px-4 py-2 text-[13px] text-danger sm:px-6">
              Google Places: {gState.error} Showing journal cafes only.
            </p>
          )}
          {gState.notConfigured && (
            <p className="border-b border-line bg-stone/50 px-4 py-2 text-[12.5px] text-roast sm:px-6">Google Places isn&apos;t configured — showing journal cafes only.</p>
          )}

          {busy ? (
            <p className="p-6 text-sm text-muted">Finding cafes near {location.label}…</p>
          ) : shown.length === 0 ? (
            <div className="p-8 text-center">
              <p className="font-serif text-xl">No cafes within {radiusMi} mi</p>
              <p className="mt-1 text-sm text-muted">Try a wider radius or a different starting point.</p>
            </div>
          ) : (
            <ul>
              {shown.map((e) => {
                const active = e.id === selectedId;
                const s = e.scored;
                const photoName = s ? undefined : e.place?.photo?.name ?? null;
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
                      <Link href={e.href} className="flex min-w-0 flex-1 gap-3" data-testid="nearby-open">
                        <CafeImage cafe={s ? s.cafe : { name: e.name, google: null }} photoName={photoName} width={240} className="h-20 w-24 shrink-0" />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-serif text-[24px] leading-none">{e.name}</span>
                          <span className="num mt-0.5 block text-[12.5px] text-muted">
                            {fmtDistance(e.distance)}
                            {fmtWalk(e.distance) && ` · ${fmtWalk(e.distance)}`}
                          </span>
                          <span className="mt-0.5 block text-[12.5px] text-muted">
                            {s ? (
                              s.score.status === "insufficient" ? "In the journal · awaiting ratings" : s.score.status === "provisional" ? "Where to Joe? score · provisional" : "Where to Joe? score"
                            ) : (
                              <>Not yet rated{e.place?.userRatingCount ? <> · {e.place.userRatingCount.toLocaleString()} Google reviews</> : null}</>
                            )}
                          </span>
                        </span>
                        <span className="shrink-0 self-center text-right">
                          {s ? (
                            <ScoreNumeral value={s.score.overall} status={s.score.status} size="md" />
                          ) : e.place?.rating != null ? (
                            <span className="numeral text-[30px] text-roast" title="Google rating">
                              {e.place.rating.toFixed(1)}
                              <span className="text-[16px] text-ochre">★</span>
                            </span>
                          ) : (
                            <span className="numeral text-[30px] text-muted">—</span>
                          )}
                        </span>
                      </Link>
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
          {mode === "picks" && canShuffle && shown.length > 0 && (
            <div className="px-4 py-5 text-center sm:px-6">
              <button type="button" className="btn-secondary btn-sm" onClick={() => shuffle()}>
                <Icon name="shuffle" size={14} /> Show me different cafes
              </button>
            </div>
          )}
        </section>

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
                <CafeImage
                  cafe={selected.scored ? selected.scored.cafe : { name: selected.name, google: null }}
                  photoName={selected.scored ? undefined : selected.place?.photo?.name ?? null}
                  width={200}
                  className="h-20 w-24 shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-serif text-[26px] leading-none">{selected.name}</p>
                    <button onClick={() => setSelectedId(null)} className="-mr-1 -mt-1 rounded p-1 text-muted hover:text-espresso" aria-label="Close preview">
                      <Icon name="close" size={14} />
                    </button>
                  </div>
                  <p className="num text-[12.5px] text-muted">
                    {fmtDistance(selected.distance)}
                    {fmtWalk(selected.distance) && ` · ${fmtWalk(selected.distance)}`}
                  </p>
                  <p className="num mt-1 text-[13px]">
                    {selected.scored ? (
                      <>
                        Overall <b className="font-semibold">{fmtScore(selected.scored.score.overall)}</b>
                        {selected.scored.score.status === "provisional" && <span className="text-clay"> (provisional)</span>}
                      </>
                    ) : (
                      <>Not yet rated{selected.place?.rating != null && <> · Google {selected.place.rating.toFixed(1)}★</>}</>
                    )}
                  </p>
                  <Link href={selected.href} className="btn-primary btn-sm mt-2">View cafe</Link>
                </div>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
