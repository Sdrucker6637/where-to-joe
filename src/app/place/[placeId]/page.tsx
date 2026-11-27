"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import CafeImage from "@/components/CafeImage";
import Icon from "@/components/Icon";
import { ErrorNote, LoadingRows } from "@/components/States";
import { ApiError, placeDetails } from "@/lib/api";
import { useCafes } from "@/lib/cafes-context";
import { classifyPlace } from "@/lib/classify";
import { priceLabel } from "@/lib/categories";
import { distanceTo, fmtDistance, fmtWalk } from "@/lib/geo";
import { useLocation } from "@/lib/location-context";
import type { GoogleInfo, PlaceResult } from "@/lib/types";
import { useDocTitle } from "@/lib/useDocTitle";

type Place = PlaceResult & { google: GoogleInfo };

/** A cafe found on Google that isn't in the journal yet. Journal cafes
 *  redirect to their full page at /cafe/[id]. */
export default function PlacePage({ params }: { params: { placeId: string } }) {
  const placeId = decodeURIComponent(params.placeId);
  const { byPlaceId, addFromPlace, loading } = useCafes();
  const { location } = useLocation();
  const router = useRouter();
  const [place, setPlace] = useState<Place | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [photoIdx, setPhotoIdx] = useState(0);
  const existing = byPlaceId(placeId);
  useDocTitle(place?.name);

  // Already in the journal → its full page. Not while this page is adding it
  // itself: that navigation (to the rating sheet, or back to Nearby) wins.
  const acting = useRef(false);
  useEffect(() => {
    if (!loading && existing && !acting.current) router.replace(`/cafe/${existing.id}`);
  }, [loading, existing, router]);

  useEffect(() => {
    let cancelled = false;
    placeDetails(placeId)
      .then((p) => !cancelled && setPlace(p))
      .catch((e) => !cancelled && setErr(e instanceof ApiError ? e.message : "Couldn't load this cafe from Google."));
    return () => {
      cancelled = true;
    };
  }, [placeId]);

  async function add(kind: "rate" | "save" | "not_cafe") {
    if (!place) return;
    acting.current = true;
    setBusy(kind);
    setErr(null);
    try {
      if (kind === "not_cafe") {
        await addFromPlace(place, { classOverride: "not_cafe" });
        router.push("/nearby");
        return;
      }
      // Adding a place the classifier rejected is an explicit "this is a cafe".
      const cafe = await addFromPlace(place, { saved: kind === "save", classOverride: classifyPlace(place).isCafe ? undefined : "cafe" });
      router.push(kind === "save" ? `/cafe/${cafe.id}` : `/cafe/${cafe.id}/rate`);
    } catch (e) {
      console.error(e);
      setErr("Couldn't update the journal. Please try again.");
      acting.current = false;
      setBusy(null);
    }
  }

  if (err && !place) return <div className="mx-auto max-w-page px-4 py-12 sm:px-6"><ErrorNote>{err}</ErrorNote></div>;
  if (!place) return <div className="mx-auto max-w-page px-4 py-12 sm:px-6"><LoadingRows rows={3} /></div>;

  const g = place.google;
  const photos = g.photos.length ? g.photos : place.photo ? [place.photo] : [];
  const photo = photos[photoIdx];
  const d = distanceTo(location, place);
  const verdict = classifyPlace(place);

  return (
    <article>
      <header className="border-b-2 border-espresso bg-crema">
        <div className="mx-auto max-w-page px-4 sm:px-6">
          <nav className="flex items-center justify-between pt-5 text-[13px]" aria-label="Breadcrumb">
            <Link href="/nearby" className="inline-flex items-center gap-1 font-semibold text-roast hover:text-terracotta-ink"><Icon name="arrowLeft" size={14} /> Nearby</Link>
            <span className="kicker">Not yet in the journal</span>
          </nav>
          <div className="grid gap-8 pb-10 pt-5 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
            <figure>
              <CafeImage cafe={{ name: place.name, google: null }} photoName={photo?.name ?? null} width={1000} className="aspect-[4/3] w-full border-2 border-espresso" />
              {photos.length > 1 && (
                <div className="mt-2 flex gap-2 overflow-x-auto" aria-label="More photos">
                  {photos.map((p, i) => (
                    <button key={p.name} onClick={() => setPhotoIdx(i)} aria-label={`Photo ${i + 1}`} aria-pressed={i === photoIdx} className={`shrink-0 ${i === photoIdx ? "ring-2 ring-terracotta ring-offset-1" : "opacity-80 hover:opacity-100"}`}>
                      <CafeImage cafe={{ name: place.name, google: null }} photoName={p.name} width={160} className="h-12 w-16" />
                    </button>
                  ))}
                </div>
              )}
              {photo && photo.attributions.length > 0 && (
                <figcaption className="mt-1 text-[11.5px] text-muted">
                  Photo: {photo.attributions.map((a, i) => (
                    <span key={i}>{i > 0 && ", "}{a.uri ? <a className="underline" href={a.uri} target="_blank" rel="noreferrer">{a.displayName}</a> : a.displayName}</span>
                  ))} via Google
                </figcaption>
              )}
            </figure>

            <div className="flex flex-col">
              <h1 className="font-serif text-[58px] leading-[0.88] tracking-[-0.02em] sm:text-display-lg" data-testid="place-name">{place.name}</h1>
              <p className="mt-3 text-[17px] font-semibold text-roast">{[place.neighborhood, place.city].filter(Boolean).join(", ")}</p>
              {place.address && <p className="text-[14px] text-muted">{place.address}</p>}
              <p className="num mt-2 text-[14px] text-roast">
                {d !== null && <>{fmtDistance(d)}{fmtWalk(d) && ` · ${fmtWalk(d)}`}</>}
                {place.priceLevel !== null && ` · ${priceLabel(place.priceLevel)}`}
              </p>

              <div className="mt-6 flex flex-wrap items-end gap-5">
                <div className="flex flex-col bg-stone px-5 pb-4 pt-3 text-muted">
                  <span className="text-[11px] font-bold uppercase tracking-label">Where to Joe?</span>
                  <span className="numeral text-[64px]">—</span>
                </div>
                {g.rating !== null && (
                  <div className="pb-1">
                    <p className="text-[11px] font-bold uppercase tracking-label text-muted">Google rating</p>
                    <p className="numeral text-[44px] text-roast">{g.rating.toFixed(1)}<span className="text-[22px] text-ochre">★</span></p>
                    {g.userRatingCount ? <p className="text-[12.5px] text-muted">{g.userRatingCount.toLocaleString()} reviews</p> : null}
                  </div>
                )}
              </div>

              <div className="mt-6 flex flex-wrap gap-2">
                <button className="btn-primary btn-sm" disabled={!!busy} onClick={() => add("rate")} data-testid="place-add">
                  <Icon name="plus" size={14} /> {busy === "rate" ? "Adding…" : "Add & rate"}
                </button>
                <button className="btn-secondary btn-sm" disabled={!!busy} onClick={() => add("save")}>
                  <Icon name="bookmark" size={14} /> Save for later
                </button>
                {g.mapsUri && <a href={g.mapsUri} target="_blank" rel="noreferrer" className="btn-ghost btn-sm">Google Maps <Icon name="external" size={13} /></a>}
              </div>
              {err && <div className="mt-3"><ErrorNote>{err}</ErrorNote></div>}

              {g.editorialSummary && <p className="mt-6 text-[15px] italic text-roast">{g.editorialSummary}</p>}
              <dl className="mt-6 space-y-2 text-[14px]">
                {g.openingHours.length > 0 && (
                  <div className="flex gap-2"><dt><Icon name="clock" className="mt-0.5 text-terracotta" /></dt><dd><ul>{g.openingHours.map((h) => <li key={h}>{h}</li>)}</ul></dd></div>
                )}
                {g.website && (
                  <div className="flex gap-2"><dt><Icon name="globe" className="mt-0.5 text-terracotta" /></dt><dd><a className="link break-all" href={g.website} target="_blank" rel="noreferrer">{g.website.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")}</a></dd></div>
                )}
                {g.phone && (
                  <div className="flex gap-2"><dt><Icon name="phone" className="mt-0.5 text-terracotta" /></dt><dd>{g.phone}</dd></div>
                )}
              </dl>

              <p className="mt-8 border-t border-espresso/15 pt-3 text-[12.5px] text-muted">
                {verdict.isCafe ? "Counted as a cafe" : "Not counted as a cafe"} — {verdict.reason.charAt(0).toLowerCase() + verdict.reason.slice(1)}.{" "}
                {verdict.isCafe ? (
                  <button className="font-semibold text-terracotta-ink underline underline-offset-2" disabled={!!busy} onClick={() => add("not_cafe")} data-testid="place-not-cafe">
                    Not a cafe? Hide it everywhere
                  </button>
                ) : (
                  <>Adding it to the journal counts it as a cafe.</>
                )}
              </p>
            </div>
          </div>
        </div>
      </header>
    </article>
  );
}
