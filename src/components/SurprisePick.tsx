"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { ApiError, nearbyCafesOnGoogle } from "@/lib/api";
import { useCafes } from "@/lib/cafes-context";
import { classifyPlace } from "@/lib/classify";
import { distanceTo, fmtDistance, fmtWalk } from "@/lib/geo";
import { useLocation } from "@/lib/location-context";
import type { ScoredCafe } from "@/lib/ranking";
import { drawPicks } from "@/lib/shuffle";
import type { PlaceResult } from "@/lib/types";
import Icon from "./Icon";
import { strengthLabel } from "./LeaderboardRow";
import { OverallMark } from "./Score";

type Source = "guide" | "new";
interface Pick {
  id: string;
  name: string;
  href: string;
  where: string;
  distance: number | null;
  scored?: ScoredCafe;
  place?: PlaceResult;
}

/**
 * "Surprise me": one cafe at a time, dealt at random, never repeating until
 * every option has had its turn (like the bar app's Surprise Us).
 *   From the guide — any cafe the circle has logged.
 *   Somewhere new  — Google cafes near the starting point that aren't in the
 *                    guide yet. Uses the same cached nearby request as the
 *                    Nearby page, so it costs nothing extra.
 */
export default function SurprisePick() {
  const { scored, cafes, excluded } = useCafes();
  const { location, radiusMeters, radiusMi } = useLocation();
  const [source, setSource] = useState<Source>("guide");
  const [pick, setPick] = useState<Pick | null>(null);
  const [google, setGoogle] = useState<PlaceResult[] | null>(null);
  const [gErr, setGErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const seen = useRef<Record<Source, Set<string>>>({ guide: new Set(), new: new Set() });

  // A new starting point starts a fresh round.
  useEffect(() => {
    seen.current = { guide: new Set(), new: new Set() };
    setGoogle(null);
    setPick(null);
  }, [location.lat, location.lng, radiusMeters]);

  const guidePool = useMemo<Pick[]>(
    () =>
      scored.map((s) => ({
        id: s.cafe.id,
        name: s.cafe.name,
        href: `/cafe/${s.cafe.id}`,
        where: s.cafe.neighborhood || s.cafe.city || s.cafe.address,
        distance: distanceTo(location, s.cafe),
        scored: s,
      })),
    [scored, location],
  );

  const newPool = useMemo<Pick[]>(() => {
    if (!google) return [];
    const known = new Set([...cafes, ...excluded.map((x) => x.cafe)].map((c) => c.placeId || "").filter(Boolean));
    return google
      .filter((p) => !known.has(p.placeId) && classifyPlace(p).isCafe)
      .map((p) => ({
        id: `g:${p.placeId}`,
        name: p.name,
        href: `/place/${encodeURIComponent(p.placeId)}`,
        where: p.neighborhood || p.address,
        distance: distanceTo(location, p),
        place: p,
      }));
  }, [google, cafes, excluded, location]);

  function deal(from: Source, pool: Pick[]) {
    if (pool.length === 0) {
      setPick(null);
      return;
    }
    const r = drawPicks(pool, 1, seen.current[from], new Set(pick ? [pick.id] : []));
    seen.current[from] = r.seen;
    setPick(r.picks[0]);
  }

  async function surprise(from: Source = source) {
    setSource(from);
    setGErr(null);
    if (from === "guide") return deal("guide", guidePool);
    if (google) return deal("new", newPool);
    setLoading(true);
    try {
      const list = await nearbyCafesOnGoogle(location.lat, location.lng, radiusMeters);
      setGoogle(list);
      const known = new Set([...cafes, ...excluded.map((x) => x.cafe)].map((c) => c.placeId || "").filter(Boolean));
      const pool = list
        .filter((p) => !known.has(p.placeId) && classifyPlace(p).isCafe)
        .map((p) => ({ id: `g:${p.placeId}`, name: p.name, href: `/place/${encodeURIComponent(p.placeId)}`, where: p.neighborhood || p.address, distance: distanceTo(location, p), place: p }));
      deal("new", pool);
    } catch (e) {
      setPick(null);
      setGErr(
        e instanceof ApiError && e.code === "not_configured"
          ? "Finding new cafes needs the Google connection, which isn't set up in this copy. Try “From the guide”."
          : "Couldn't reach Google just now. Try again, or pick from the guide.",
      );
    } finally {
      setLoading(false);
    }
  }

  const pool = source === "guide" ? guidePool : newPool;
  const s = pick?.scored;
  const note = s ? strengthLabel(s) : null;

  return (
    <section className="relative overflow-hidden bg-sage px-4 py-6 sm:px-7 sm:py-8" aria-labelledby="surprise-title" data-testid="surprise">
      <div className="halftone pointer-events-none absolute -right-8 -top-8 h-56 w-72 opacity-50 [mask-image:radial-gradient(closest-side,black,transparent)]" aria-hidden="true" />
      <div className="relative grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-center">
        <div>
          <h2 id="surprise-title" className="font-serif text-[34px] font-medium leading-[0.95] tracking-[-0.02em] sm:text-[44px]">
            Can&apos;t decide? <span className="voice">Let us pick.</span>
          </h2>
          <div role="radiogroup" aria-label="Pick from" className="mt-4 inline-flex border border-espresso/40">
            {(["guide", "new"] as const).map((k) => (
              <button
                key={k}
                type="button"
                role="radio"
                aria-checked={source === k}
                onClick={() => {
                  setSource(k);
                  setPick(null);
                  setGErr(null);
                }}
                className={`min-h-[2.5rem] px-3.5 text-[15px] font-semibold transition-colors ${source === k ? "bg-espresso text-paper" : "text-espresso hover:bg-sage-wash"}`}
              >
                {k === "guide" ? "From the guide" : "Somewhere new"}
              </button>
            ))}
          </div>
          <p className="mt-2 max-w-sm text-[14px] text-espresso/80">
            {source === "guide" ? "Any cafe the circle has logged, rated or not." : `Cafes within ${radiusMi} mi of ${location.label} that aren't in the guide yet.`}
          </p>
          <button type="button" className="btn-dark mt-4" onClick={() => surprise()} disabled={loading} data-testid="surprise-me">
            <Icon name="shuffle" size={16} /> {loading ? "Looking…" : pick ? "Another one" : "Surprise me"}
          </button>
        </div>

        <div aria-live="polite" className="min-h-[9rem]">
          {gErr ? (
            <p className="voice text-[22px] leading-snug text-espresso">{gErr}</p>
          ) : pick ? (
            <Link href={pick.href} className="group block bg-paper p-5 sm:p-6" data-testid="surprise-result">
              <p className="dept text-[14px] text-terracotta-ink">How about</p>
              <div className="mt-1 flex items-start justify-between gap-4">
                <h3 className="font-serif text-[34px] font-medium leading-[0.98] tracking-[-0.02em] group-hover:text-olive sm:text-[46px]">{pick.name}</h3>
                {s ? (
                  <OverallMark value={s.score.overall} status={s.score.status} size="md" />
                ) : pick.place?.rating != null ? (
                  <span className="shrink-0 text-right">
                    <span className="figure block text-[34px]">{pick.place.rating.toFixed(1)}</span>
                    <span className="dept text-[12px] text-muted">Google</span>
                  </span>
                ) : null}
              </div>
              <p className="mt-2 text-[15px] text-roast">
                {pick.where}
                {pick.distance !== null && <> · <span className="num">{fmtDistance(pick.distance)}</span>{fmtWalk(pick.distance) && <span className="num"> · {fmtWalk(pick.distance)}</span>}</>}
              </p>
              {note && <p className="voice mt-3 text-[20px]"><span className="text-terracotta">&ldquo;</span>{note}.<span className="text-terracotta">&rdquo;</span></p>}
              {!s && <p className="voice mt-3 text-[18px] text-roast">Not in the guide yet. Open it to add and rate.</p>}
              <p className="mt-4 inline-flex items-center gap-1 text-[15px] font-semibold text-olive">Open <Icon name="chevronRight" size={15} /></p>
            </Link>
          ) : (
            <p className="voice text-[24px] leading-snug text-espresso/80">
              {pool.length === 0 && source === "guide" ? "The guide is empty, so there's nothing to pick from yet." : "One cafe, chosen at random. Ask again for another."}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
