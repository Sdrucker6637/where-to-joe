"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { ApiError, searchCafesOnGoogle } from "@/lib/api";
import { useCafes } from "@/lib/cafes-context";
import { priceLabel } from "@/lib/categories";
import { distanceTo, fmtDistance } from "@/lib/geo";
import { useLocation } from "@/lib/location-context";
import type { PlaceResult } from "@/lib/types";
import Icon from "./Icon";
import { ErrorNote } from "./States";

/** Find a cafe on Google Places and add it to the journal. */
export default function GoogleCafeSearch({ initialQuery = "", autoNavigate = true }: { initialQuery?: string; autoNavigate?: boolean }) {
  const { location, radiusMeters } = useLocation();
  const { byPlaceId, addFromPlace } = useCafes();
  const router = useRouter();
  const [q, setQ] = useState(initialQuery);
  const [results, setResults] = useState<PlaceResult[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [adding, setAdding] = useState<string | null>(null);

  async function run(e: FormEvent) {
    e.preventDefault();
    if (!q.trim()) return;
    setBusy(true);
    setErr(null);
    try {
      setResults(await searchCafesOnGoogle(q.trim(), location.lat, location.lng, Math.max(radiusMeters, 8000)));
    } catch (x) {
      setResults(null);
      setErr(x instanceof ApiError ? x.message : "Search failed.");
    } finally {
      setBusy(false);
    }
  }

  async function add(p: PlaceResult, saved = false) {
    setAdding(p.placeId);
    setErr(null);
    try {
      const cafe = await addFromPlace(p, { saved });
      if (autoNavigate) router.push(saved ? `/cafe/${cafe.id}` : `/cafe/${cafe.id}/rate`);
    } catch (x) {
      console.error(x);
      setErr("Couldn't add that cafe to the journal. Please try again.");
    } finally {
      setAdding(null);
    }
  }

  return (
    <div className="space-y-4">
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
      <p className="text-[12.5px] text-muted">Results are biased toward {location.label}. Google data is shown separately from {"Where to Joe?"} ratings.</p>
      {err && <ErrorNote>{err}</ErrorNote>}
      {results && results.length === 0 && <p className="text-sm text-muted">Google found no matching places. Try a different spelling or add a neighborhood.</p>}
      {results && results.length > 0 && (
        <ul className="divide-y-2 divide-espresso/10 border-y-2 border-espresso" data-testid="google-results">
          {results.map((p) => {
            const existing = byPlaceId(p.placeId);
            const d = distanceTo(location, p);
            return (
              <li key={p.placeId} className="flex flex-wrap items-center gap-3 py-3">
                <div className="min-w-0 flex-1">
                  <p className="font-serif text-[26px] leading-none">{p.name}</p>
                  <p className="truncate text-[12.5px] text-muted">
                    {p.address}
                    {d !== null && ` · ${fmtDistance(d)}`}
                    {p.priceLevel !== null && ` · ${priceLabel(p.priceLevel)}`}
                    {p.rating !== null && ` · Google ${p.rating.toFixed(1)}★`}
                  </p>
                </div>
                {existing ? (
                  <button className="btn-secondary btn-sm" onClick={() => router.push(`/cafe/${existing.id}`)}>In journal — open</button>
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
          })}
        </ul>
      )}
    </div>
  );
}
