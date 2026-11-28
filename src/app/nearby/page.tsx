"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import CafeImage, { hasPhoto } from "@/components/CafeImage";
import Icon from "@/components/Icon";
import { RadiusControl } from "@/components/LocationPicker";
import MapCanvas, { type MapPoint } from "@/components/map/MapCanvas";
import { OverallMark } from "@/components/Score";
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
      <div className="border-b-[3px] border-espresso bg-paper px-4 py-3 sm:px-6">
        <div className="flex flex-wrap items-end gap-x-5 gap-y-2">
          <h1 className="font-serif text-[30px] font-medium leading-none tracking-[-0.02em] sm:text-[40px]">
            Near <span className="voice" data-testid="nearby-origin">{location.label}</span>
          </h1>
          <div className="flex w-full items-center gap-2 sm:ml-auto sm:w-auto sm:flex-1">
            <RadiusControl compact />
            <button
              type="button"
              className="btn-primary ml-auto shrink-0"
              onClick={() => (mode === "all" ? setMode("picks") : shuffle())}
              disabled={mode === "picks" && !canShuffle}
              title={mode === "picks" && !canShuffle ? "Every cafe in range is already showing" : "Show a different random set"}
              data-testid="nearby-shuffle"
            >
              <Icon name="shuffle" size={16} /> {mode === "all" ? "Random picks" : "Deal again"}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile map/list toggle */}
      <div className="flex border-b border-espresso/30 bg-paper md:hidden" role="tablist" aria-label="View">
        {(["list", "map"] as const).map((v) => (
          <button key={v} role="tab" aria-selected={view === v} onClick={() => setView(v)} className={`flex min-h-[2.75rem] flex-1 items-center justify-center ${view === v ? "voice bg-sage text-[19px] text-espresso" : "dept text-[16px] text-roast"}`}>
            {v === "list" ? "List" : "Map"}
          </button>
        ))}
      </div>

      <div className="flex min-h-0 flex-1">
        <section aria-label="Nearby cafes" className={`min-h-0 w-full overflow-y-auto border-r border-sage-deep/40 bg-paper md:block md:w-[40%] ${view === "list" ? "block" : "hidden"}`}>
          <div className="sticky top-0 z-10 flex items-baseline justify-between gap-3 border-b border-line bg-paper px-4 py-2 text-[14px] text-roast sm:px-6">
            <span aria-live="polite" data-testid="nearby-count">
              {mode === "picks" ? (
                <>
                  <span className="figure mr-0.5 text-[26px] text-espresso">{shown.length}</span> random {shown.length === 1 ? "pick" : "picks"} of {pool.length} within {radiusMi} mi
                </>
              ) : (
                <>
                  <span className="figure mr-0.5 text-[26px] text-espresso">{pool.length}</span> cafes within {radiusMi} mi
                </>
              )}
            </span>
            {gState.loading ? (
              <span className="text-muted">Finding cafes…</span>
            ) : (
              pool.length > PICKS && (
                <button type="button" className="min-h-[2.25rem] font-semibold text-olive underline underline-offset-2" onClick={() => setMode(mode === "all" ? "picks" : "all")} data-testid="nearby-mode">
                  {mode === "all" ? "Back to random picks" : `See all ${pool.length}`}
                </button>
              )
            )}
          </div>
          {gState.error && (
            <p role="alert" className="border-b border-line bg-terracotta-wash px-4 py-2 text-[14px] text-danger sm:px-6">
              Couldn&apos;t reach Google just now, so these are cafes already in the guide.
            </p>
          )}
          {gState.notConfigured && (
            <p className="border-b border-line bg-caramel-wash px-4 py-2 text-[14px] text-roast sm:px-6">Showing cafes already in the guide; live Google listings aren&apos;t connected in this copy.</p>
          )}

          {busy ? (
            <p className="p-6 text-[15px] text-muted">Finding cafes near {location.label}…</p>
          ) : shown.length === 0 ? (
            <div className="p-8 text-center">
              <p className="voice text-[28px]">{gState.notConfigured && scored.length === 0 ? "The guide has no cafes yet" : `No cafes within ${radiusMi} mi`}</p>
              <p className="mt-1 text-[15px] text-muted">{gState.notConfigured && scored.length === 0 ? "Add one, or load the sample guide from Rankings." : "Try a wider radius or a different starting point."}</p>
            </div>
          ) : (
            <ul>
              {shown.map((e, idx) => {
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
                    className={`deal-in relative border-b border-line transition-colors ${active ? "bg-sage-wash" : "hover:bg-paper-raised"}`}
                    style={{ animationDelay: `${Math.min(idx, 8) * 45}ms` }}
                    data-testid="nearby-item"
                    data-id={e.id}
                    aria-current={active ? "true" : undefined}
                  >
                    <div className="flex gap-3 px-4 py-3.5 sm:px-6">
                      <Link href={e.href} className="flex min-w-0 flex-1 items-center gap-3.5" data-testid="nearby-open">
                        {(s ? hasPhoto(s.cafe) : !!photoName) ? (
                          <CafeImage cafe={s ? s.cafe : { name: e.name, google: null }} photoName={photoName} width={240} className="h-[4.5rem] w-[4.5rem] shrink-0 sm:h-20 sm:w-24" />
                        ) : (
                          <span className={`figure w-11 shrink-0 text-[40px] ${s ? "text-olive" : "text-sage-deep"}`} style={{ fontWeight: 900 }} aria-hidden="true">{String(idx + 1).padStart(2, "0")}</span>
                        )}
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-serif text-[22px] font-medium leading-tight">{e.name}</span>
                          <span className="num mt-0.5 block text-[14px] text-muted">
                            {fmtDistance(e.distance)}
                            {fmtWalk(e.distance) && ` · ${fmtWalk(e.distance)}`}
                          </span>
                          <span className="mt-0.5 block text-[13px] text-muted">
                            {s ? (
                              s.score.status === "insufficient" ? "In the guide, awaiting ratings" : s.score.status === "provisional" ? "Rated by the circle, provisional" : "Rated by the circle"
                            ) : (
                              <>Not yet rated{e.place?.userRatingCount ? <> · {e.place.userRatingCount.toLocaleString()} Google reviews</> : null}</>
                            )}
                          </span>
                        </span>
                        <span className="shrink-0 self-center text-right">
                          {s ? (
                            <OverallMark value={s.score.overall} status={s.score.status} size="sm" />
                          ) : e.place?.rating != null ? (
                            <span className="inline-flex flex-col items-center px-1" title="Google rating, not the circle's">
                              <span className="figure text-[24px] text-roast">{e.place.rating.toFixed(1)}</span>
                              <span className="mt-1 text-[12px] font-semibold leading-none text-muted">Google</span>
                            </span>
                          ) : (
                            <span className="figure text-[24px] text-muted">—</span>
                          )}
                        </span>
                      </Link>
                      <button
                        type="button"
                        className="inline-flex h-10 w-10 shrink-0 items-center justify-center self-center rounded-sm text-muted hover:bg-sage-wash hover:text-espresso"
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
              <div className="flex gap-3 rounded-sm border border-espresso/15 bg-paper p-3 shadow-float">
                <CafeImage
                  cafe={selected.scored ? selected.scored.cafe : { name: selected.name, google: null }}
                  photoName={selected.scored ? undefined : selected.place?.photo?.name ?? null}
                  width={200}
                  className="h-20 w-24 shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-serif text-[22px] leading-tight">{selected.name}</p>
                    <button onClick={() => setSelectedId(null)} className="-mr-2 -mt-2 inline-flex h-9 w-9 items-center justify-center rounded-sm text-muted hover:bg-sage-wash hover:text-espresso" aria-label="Close preview">
                      <Icon name="close" size={14} />
                    </button>
                  </div>
                  <p className="num text-[14px] text-muted">
                    {fmtDistance(selected.distance)}
                    {fmtWalk(selected.distance) && ` · ${fmtWalk(selected.distance)}`}
                  </p>
                  <p className="num mt-1 text-[14px]">
                    {selected.scored ? (
                      <>
                        Overall <b className="font-semibold">{fmtScore(selected.scored.score.overall)}</b>
                        {selected.scored.score.status === "provisional" && <span className="text-caramel-ink"> (provisional)</span>}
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
