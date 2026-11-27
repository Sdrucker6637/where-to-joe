"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { ApiError, searchCafesOnGoogle } from "@/lib/api";
import { useCafes } from "@/lib/cafes-context";
import { priceLabel } from "@/lib/categories";
import { distanceTo, fmtDistance } from "@/lib/geo";
import { useLocation } from "@/lib/location-context";
import type { PlaceResult } from "@/lib/types";
import Icon from "./Icon";
import { ErrorNote } from "./States";

/**
 * Find a cafe on Google Places and add it to the journal.
 *
 * With `query` set, the search is driven by the caller's own search box (no
 * second input). Results Google returns that don't qualify as cafes are kept
 * apart in a collapsed list, so a mis-typed cafe can still be added — which
 * records a manual "this is a cafe" correction.
 */
export default function GoogleCafeSearch({ initialQuery = "", query, autoNavigate = true }: { initialQuery?: string; query?: string; autoNavigate?: boolean }) {
  const { location, radiusMeters } = useLocation();
  const { byPlaceId, addFromPlace } = useCafes();
  const router = useRouter();
  const controlled = query !== undefined;
  const [q, setQ] = useState(initialQuery);
  const [results, setResults] = useState<PlaceResult[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [adding, setAdding] = useState<string | null>(null);
  const [showOthers, setShowOthers] = useState(false);

  async function search(text: string) {
    if (!text.trim()) return;
    setBusy(true);
    setErr(null);
    setShowOthers(false);
    try {
      setResults(await searchCafesOnGoogle(text.trim(), location.lat, location.lng, Math.max(radiusMeters, 8000)));
    } catch (x) {
      setResults(null);
      setErr(x instanceof ApiError ? x.message : "Search failed.");
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    if (controlled) search(query);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [controlled, query]);

  function run(e: FormEvent) {
    e.preventDefault();
    search(q);
  }

  async function add(p: PlaceResult, saved = false) {
    setAdding(p.placeId);
    setErr(null);
    try {
      const cafe = await addFromPlace(p, { saved, classOverride: p.isCafe === false ? "cafe" : undefined });
      if (autoNavigate) router.push(saved ? `/cafe/${cafe.id}` : `/cafe/${cafe.id}/rate`);
    } catch (x) {
      console.error(x);
      setErr("Couldn't add that cafe to the journal. Please try again.");
    } finally {
      setAdding(null);
    }
  }

  const cafes = results?.filter((p) => p.isCafe !== false) ?? [];
  const others = results?.filter((p) => p.isCafe === false) ?? [];

  const row = (p: PlaceResult) => {
    const existing = byPlaceId(p.placeId);
    const d = distanceTo(location, p);
    const notCafe = p.isCafe === false;
    return (
      <li key={p.placeId} className="flex flex-wrap items-center gap-3 py-3" data-testid={notCafe ? "google-other" : "google-result"}>
        <div className="min-w-0 flex-1">
          <p className={`font-serif leading-none ${notCafe ? "text-[22px] text-roast" : "text-[26px]"}`}>{p.name}</p>
          <p className="truncate text-[12.5px] text-muted">
            {p.address}
            {d !== null && ` · ${fmtDistance(d)}`}
            {p.priceLevel !== null && ` · ${priceLabel(p.priceLevel)}`}
            {p.rating !== null && ` · Google ${p.rating.toFixed(1)}★`}
          </p>
          {notCafe && p.classReason && <p className="text-[12px] text-clay">{p.classReason}</p>}
        </div>
        {existing ? (
          <button className="btn-secondary btn-sm" onClick={() => router.push(`/cafe/${existing.id}`)}>In journal — open</button>
        ) : notCafe ? (
          <button className="btn-ghost btn-sm" disabled={adding === p.placeId} onClick={() => add(p)} title="Adds it to the journal and marks it as a cafe">
            {adding === p.placeId ? "Adding…" : "It's a cafe — add & rate"}
          </button>
        ) : (
          <div className="flex gap-2">
            <button className="btn-secondary btn-sm" disabled={adding === p.placeId} onClick={() => add(p, true)}>
              <Icon name="bookmark" size={14} /> Save for later
            </button>
            <button className="btn-primary btn-sm" disabled={adding === p.placeId} onClick={() => add(p)}>
              {adding === p.placeId ? "Adding…" : "Add & rate"}
            </button>
          </div>
        )}
      </li>
    );
  };

  return (
    <div className="space-y-4">
      {!controlled && (
        <form onSubmit={run} className="flex gap-2" role="search">
          <label className="relative flex-1">
            <span className="sr-only">Search Google for a cafe</span>
            <Icon name="search" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-terracotta" />
            <input
              className="input !rounded-full !border-2 !border-espresso !py-2.5 !pl-10"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Cafe name, plus a neighborhood or street if you like"
              data-testid="google-search-input"
            />
          </label>
          <button className="btn-primary" disabled={busy || !q.trim()}>{busy ? "Searching…" : "Search"}</button>
        </form>
      )}
      <p className="text-[12.5px] text-muted">
        {controlled && busy ? "Searching Google… " : ""}Results are biased toward {location.label}. Only cafes, coffee shops and bakery-cafes are listed. Google data is shown separately from {"Where to Joe?"} ratings.
      </p>
      {err && <ErrorNote>{err}</ErrorNote>}
      {results && cafes.length === 0 && (
        <p className="text-sm text-muted">Google found no matching cafes. Try a different spelling or add a neighborhood.</p>
      )}
      {cafes.length > 0 && (
        <ul className="divide-y-2 divide-espresso/10 border-y-2 border-espresso" data-testid="google-results">
          {cafes.map(row)}
        </ul>
      )}
      {others.length > 0 && (
        <div>
          <button type="button" className="text-[13px] font-semibold text-roast underline underline-offset-2" aria-expanded={showOthers} onClick={() => setShowOthers((v) => !v)} data-testid="google-others-toggle">
            {showOthers ? "Hide" : "Show"} {others.length} other {others.length === 1 ? "place" : "places"} not counted as cafes
          </button>
          {showOthers && <ul className="mt-2 divide-y divide-espresso/10 border-y border-espresso/30">{others.map(row)}</ul>}
        </div>
      )}
    </div>
  );
}
