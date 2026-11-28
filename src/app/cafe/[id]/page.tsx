"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import CafeImage, { hasPhoto } from "@/components/CafeImage";
import { CompareToggle, SaveButton } from "@/components/CafeActions";
import Icon from "@/components/Icon";
import { RankTab, strengthLabel } from "@/components/LeaderboardRow";
import { CategoryDot, OverallMark, ScoreBar, StatusTag } from "@/components/Score";
import { LoadingRows, NotFoundCafe } from "@/components/States";
import Visits from "@/components/Visits";
import { useCafes } from "@/lib/cafes-context";
import { CATEGORY_META, WORK_META, catColor, priceLabel } from "@/lib/categories";
import { distanceTo, fmtDistance, fmtWalk } from "@/lib/geo";
import { useLocation } from "@/lib/location-context";
import { standingOf } from "@/lib/ranking";
import { fmtScore, MIN_CATEGORIES_PROVISIONAL, MIN_WORK_SUBS_FOR_CATEGORY } from "@/lib/scoring";
import { PRIMARY_CATEGORIES, WORK_SUBCATEGORIES } from "@/lib/types";
import { useDocTitle } from "@/lib/useDocTitle";

/** Today's line from Google's weekday descriptions ("Monday: 7:00 AM – 6:00 PM"). */
function todaysHours(lines: string[]): string | null {
  const day = new Date().toLocaleDateString("en-US", { weekday: "long" });
  const line = lines.find((l) => l.startsWith(day));
  return line ? line.slice(day.length + 1).trim() : null;
}

export default function CafePage({ params }: { params: { id: string } }) {
  const { byId, leaderboard, loading, refreshGoogle, remove, verdictOf, setClassOverride } = useCafes();
  const { location } = useLocation();
  const router = useRouter();
  const s = byId(params.id);
  const [photoIdx, setPhotoIdx] = useState(0);
  const [gErr, setGErr] = useState<string | null>(null);
  useDocTitle(s?.cafe.name);

  // Fetch/refresh Google details (hours, website, phone…) when stale.
  const cafe = s?.cafe;
  useEffect(() => {
    if (!cafe?.placeId) return;
    refreshGoogle(cafe).catch((e) => setGErr(e instanceof Error ? e.message : "Couldn't refresh Google details."));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cafe?.id, cafe?.placeId]);

  const standing = useMemo(() => (s ? standingOf(s.cafe.id, leaderboard) : null), [s, leaderboard]);

  if (loading) return <div className="mx-auto max-w-page px-4 py-12 sm:px-6"><LoadingRows rows={3} /></div>;
  if (!s) return <NotFoundCafe />;

  const { score } = s;
  const c = s.cafe;
  const d = distanceTo(location, c);
  const g = c.google;
  const photos = g?.photos || [];
  const photo = hasPhoto(c) ? photos[photoIdx] : undefined;
  const verdict = verdictOf(c);
  const today = g ? todaysHours(g.openingHours) : null;
  const directions =
    c.lat !== null && c.lng !== null
      ? `https://www.google.com/maps/dir/?api=1&destination=${c.lat},${c.lng}${c.placeId ? `&destination_place_id=${encodeURIComponent(c.placeId)}` : ""}`
      : c.address
        ? `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(c.address)}`
        : null;

  async function del() {
    if (!confirm(`Remove ${c.name} from the guide? Ratings, visits and photos will be deleted for everyone.`)) return;
    await remove(c.id);
    router.push("/");
  }

  return (
    <article>
      {!verdict.isCafe && (
        <div className="border-b border-caramel/50 bg-caramel-wash" role="status" data-testid="not-cafe-banner">
          <p className="mx-auto max-w-page px-4 py-2.5 text-[15px] text-espresso sm:px-6">
            <b className="font-semibold">Not counted as a cafe:</b> {verdict.reason.charAt(0).toLowerCase() + verdict.reason.slice(1)}. It&apos;s left out of Rankings, Discover, Nearby and Saved.{" "}
            <button className="font-semibold text-olive underline underline-offset-2" onClick={() => setClassOverride(c.id, verdict.source === "override" ? null : "cafe")} data-testid="count-as-cafe">
              {verdict.source === "override" ? "Undo" : "It is a cafe, include it"}
            </button>
          </p>
        </div>
      )}

      {/* ---------- The entry: name, how to get there, the score ---------- */}
      <header>
        <div className="mx-auto max-w-page px-4 sm:px-6">
          <nav className="flex items-center justify-between gap-3 pt-4 text-[15px]" aria-label="Breadcrumb">
            <Link href="/" className="inline-flex min-h-[2.5rem] items-center gap-1 font-semibold text-roast hover:text-olive"><Icon name="arrowLeft" size={15} /> Rankings</Link>
            <span className="dept text-[15px] text-muted">
              {standing
                ? standing.tier === "definitive"
                  ? `No. ${standing.rank} of ${standing.of} in the guide`
                  : `Provisional No. ${standing.rank} of ${standing.of}`
                : "Not ranked yet"}
            </span>
          </nav>

          <div className="grid gap-6 pb-8 pt-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-12 lg:pb-12">
            <div className="flex flex-col lg:order-1">
              <h1 className="font-serif text-[48px] font-medium leading-[0.92] tracking-[-0.03em] sm:text-[80px]" data-testid="cafe-name">{c.name}</h1>
              <p className="voice mt-3 text-[22px] text-roast">{[c.neighborhood, c.city].filter(Boolean).join(", ") || "Location not set"}</p>
              {strengthLabel(s) && (
                <p className="voice mt-4 text-[26px] leading-tight text-espresso"><span className="text-terracotta">&ldquo;</span>{strengthLabel(s)}.<span className="text-terracotta">&rdquo;</span></p>
              )}
              {c.address && <p className="text-[15px] text-muted">{c.address}</p>}

              {/* Getting there: the first thing someone on the street needs. */}
              <div className="mt-6 border-y-2 border-espresso py-3" data-testid="getting-there">
                <p className="num flex flex-wrap items-center gap-x-4 gap-y-1 text-[16px]">
                  <span className="inline-flex items-center gap-1.5 font-semibold"><Icon name="walk" size={17} className="text-olive" />{d !== null ? <>{fmtDistance(d)}{fmtWalk(d) && <span className="font-normal text-roast"> · {fmtWalk(d)}</span>}</> : "Distance unknown"}</span>
                  {c.priceLevel !== null && <span><span className="text-muted">Price</span> <b className="font-semibold">{priceLabel(c.priceLevel)}</b></span>}
                  {today && <span className="inline-flex items-center gap-1.5"><Icon name="clock" size={16} className="text-olive" /><span><span className="text-muted">Today</span> {today}</span></span>}
                </p>
                <p className="mt-1 text-[13px] text-muted">From {location.label}{d !== null ? ", walking time estimated" : ""}.</p>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                {directions && (
                  <a href={directions} target="_blank" rel="noreferrer" className="btn-primary" data-testid="directions">
                    <Icon name="pin" size={16} /> Directions
                  </a>
                )}
                <Link href={`/cafe/${c.id}/rate`} className="btn-secondary" data-testid="edit-ratings"><Icon name="edit" size={15} /> {score.ratedCount ? "Edit ratings" : "Rate this cafe"}</Link>
                <SaveButton cafe={c} variant="full" />
                <CompareToggle cafe={c} variant="full" />
              </div>

              <div className="mt-8 flex flex-wrap items-end gap-5">
                <span className={photo ? "" : "lg:hidden"}><OverallMark value={score.overall} status={score.status} size="lg" testId={photo ? "overall-score" : undefined} /></span>
                <div className="max-w-[18rem] pb-1">
                  <StatusTag status={score.status} rated={score.ratedCount} total={score.total} workRated={score.workability.ratedCount} />
                  <p className="mt-2 text-[15px] leading-snug text-roast">
                    {score.status === "definitive" && "The mean of all six categories, equally weighted."}
                    {score.status === "provisional" && `The mean of ${score.ratedCount} rated categories. Provisional until all six, and every workability detail, are rated.`}
                    {score.status === "insufficient" && `Needs at least ${MIN_CATEGORIES_PROVISIONAL} rated categories before an overall score is published.`}
                  </p>
                </div>
              </div>
            </div>

            <figure className="relative lg:order-2">
              {photo ? (
                <CafeImage cafe={c} photoName={photo.name} width={1000} className="aspect-[4/3] w-full" />
              ) : (
                <div className="relative flex aspect-[4/3] w-full flex-col justify-between overflow-hidden bg-sage p-6 sm:p-8" role="img" aria-label={`Overall ${fmtScore(score.overall)} out of 10`}>
                  <div className="halftone absolute inset-0 opacity-60 [mask-image:linear-gradient(200deg,black,transparent_70%)]" />
                  <p className="dept relative text-[16px] text-espresso">Overall, out of ten{score.status === "provisional" ? " · provisional" : ""}</p>
                  <p className={`figure relative text-[150px] leading-[0.8] sm:text-[230px] ${score.status === "insufficient" ? "text-olive/40" : "text-olive"}`} style={{ fontWeight: 900 }} data-testid="overall-score">{fmtScore(score.overall)}</p>
                </div>
              )}
              {standing && (
                <span className="absolute -top-3 right-4 bg-paper px-2"><RankTab rank={standing.rank} provisional={standing.tier === "provisional"} size="lg" /></span>
              )}
              {photos.length > 1 && (
                <div className="mt-2 flex gap-2 overflow-x-auto" aria-label="More photos">
                  {photos.map((p, i) => (
                    <button key={p.name} onClick={() => setPhotoIdx(i)} aria-label={`Photo ${i + 1}`} aria-pressed={i === photoIdx} className={`shrink-0 ${i === photoIdx ? "ring-2 ring-olive ring-offset-2 ring-offset-paper" : "opacity-75 hover:opacity-100"}`}>
                      <CafeImage cafe={c} photoName={p.name} width={160} className="h-12 w-16" />
                    </button>
                  ))}
                </div>
              )}
              {photo && photo.attributions.length > 0 && (
                <figcaption className="mt-1.5 text-[13px] text-muted">
                  Photo: {photo.attributions.map((a, i) => (
                    <span key={i}>{i > 0 && ", "}{a.uri ? <a className="underline" href={a.uri} target="_blank" rel="noreferrer">{a.displayName}</a> : a.displayName}</span>
                  ))}, via Google
                </figcaption>
              )}
            </figure>
          </div>
        </div>
      </header>

      {/* ---------- The six measures ---------- */}
      <section aria-labelledby="ratings-title" className="mx-auto max-w-page px-4 py-10 sm:px-6 sm:py-14">
        <div className="flex flex-wrap items-baseline justify-between gap-3 border-b-2 border-espresso pb-2">
          <h2 id="ratings-title" className="section-title">The six <span className="voice">measures</span></h2>
          <span className="text-[15px] text-muted"><span className="figure mr-1 text-[22px] text-espresso">{score.ratedCount} of 6</span> rated</span>
        </div>
        <ul className="mt-2 grid gap-x-12 md:grid-cols-2" data-testid="category-bars">
          {PRIMARY_CATEGORIES.map((k) => {
            const v = k === "workability" ? (score.workability.countsAsCategory ? score.workability.score : null) : score.categories[k];
            const rated = v !== null;
            const partial = k === "workability" && score.workability.ratedCount > 0 && !score.workability.complete;
            return (
              <li key={k} className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-4 border-b border-line py-4">
                <div className="min-w-0">
                  <p className="flex items-center gap-2.5 font-serif text-[24px] font-medium leading-tight"><CategoryDot k={k} size={16} /> {CATEGORY_META[k].label}</p>
                  <p className="mt-1 text-[14px] text-muted">
                    {!rated && !partial && "Not rated yet."}
                    {rated && !partial && CATEGORY_META[k].blurb}
                    {partial && (
                      <span className="font-semibold text-caramel-ink">
                        {score.workability.ratedCount} of 6 details rated{score.workability.countsAsCategory ? ", incomplete" : `; needs ${MIN_WORK_SUBS_FOR_CATEGORY} to count`}
                      </span>
                    )}
                  </p>
                  <div className={`mt-2.5 h-2 rounded-[1px] ${rated ? "bg-track" : "unrated-track"}`} aria-hidden="true">
                    {rated && <div className="h-full rounded-[1px]" style={{ width: `${(v! / 10) * 100}%`, background: catColor(k) }} />}
                  </div>
                </div>
                <p className={`figure text-[56px] ${rated ? "" : "text-muted"}`} aria-label={`${CATEGORY_META[k].label}: ${rated ? fmtScore(v) : "not rated"}`}>{rated ? fmtScore(v) : "—"}</p>
              </li>
            );
          })}
        </ul>
      </section>

      {/* ---------- Workability: the laptop test, on the olive spine ---------- */}
      <section aria-labelledby="work-title" className="bg-olive text-paper">
        <div className="mx-auto grid max-w-page gap-8 px-4 py-10 sm:px-6 sm:py-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] lg:gap-12">
          <div>
            <h2 id="work-title" className="font-serif text-[36px] font-medium leading-none !text-paper sm:text-[52px]">The <span className="voice">laptop</span> test</h2>
            <p className="figure mt-4 text-[120px] text-sage" style={{ fontWeight: 900 }} data-testid="workability-score">
              {fmtScore(score.workability.score)}
              {score.workability.score !== null && !score.workability.complete && <span className="ml-3 align-middle font-sans text-[15px] font-semibold text-caramel">incomplete</span>}
            </p>
            <p className="mt-3 max-w-sm text-[15px] text-paper/85">Workability is the mean of six equally weighted details, each rated by hand and never inferred from reviews.</p>
          </div>
          <div className="rounded-sm bg-paper px-5 py-3 text-espresso" data-testid="work-bars">
            {WORK_SUBCATEGORIES.map((k) => (
              <ScoreBar key={k} label={WORK_META[k].label} value={c.workability[k].score} note={c.workability[k].note} color="rgb(var(--cat-workability))" />
            ))}
          </div>
        </div>
      </section>

      <div className="mx-auto grid max-w-page gap-12 px-4 py-12 sm:px-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="space-y-12">
          <Visits cafe={c} />
        </div>

        <aside className="space-y-8">
          <section aria-labelledby="info-title">
            <h2 id="info-title" className="voice mb-2 border-b-2 border-espresso pb-2 text-[28px] leading-none">The details</h2>
            <dl className="divide-y divide-line text-[15px]">
              <div className="flex justify-between gap-3 py-2"><dt className="text-muted">Price</dt><dd className="font-medium">{priceLabel(c.priceLevel)}</dd></div>
              {g?.phone && <div className="flex justify-between gap-3 py-2"><dt className="text-muted">Phone</dt><dd><a className="link" href={`tel:${g.phone.replace(/[^+\d]/g, "")}`}>{g.phone}</a></dd></div>}
              {g?.website && <div className="flex justify-between gap-3 py-2"><dt className="text-muted">Website</dt><dd className="truncate"><a className="link" href={g.website} target="_blank" rel="noreferrer">{g.website.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")}</a></dd></div>}
              {g?.mapsUri && <div className="flex justify-between gap-3 py-2"><dt className="text-muted">Map</dt><dd><a className="link" href={g.mapsUri} target="_blank" rel="noreferrer">Google Maps</a></dd></div>}
            </dl>
            {g && g.openingHours.length > 0 && (
              <div className="mt-3">
                <p className="mb-1 flex items-center gap-1.5 text-[15px] font-semibold"><Icon name="clock" size={15} className="text-olive" /> Hours</p>
                <ul className="num space-y-0.5 text-[14px] text-roast">
                  {g.openingHours.map((h) => <li key={h}>{h}</li>)}
                </ul>
              </div>
            )}
            {gErr && <p className="mt-3 text-[14px] text-danger" role="alert">Couldn&apos;t refresh details from Google. Hours and contact info may be out of date.</p>}
            {!c.placeId && <p className="mt-3 text-[14px] text-muted">Added by hand, not linked to Google Places.</p>}
          </section>

          {g && (
            <section className="border border-dashed border-espresso/30 p-4" aria-labelledby="google-title">
              <h2 id="google-title" className="text-[15px] font-semibold text-espresso">What Google says</h2>
              <p className="text-[13px] text-muted">Kept separate from {"Where to Joe?"} scores.</p>
              {g.rating !== null ? (
                <p className="mt-2"><span className="figure text-[40px]">{g.rating.toFixed(1)}</span><span className="text-muted"> / 5</span>
                  {g.userRatingCount !== null && <span className="num ml-2 text-[14px] text-muted">{g.userRatingCount.toLocaleString()} reviews</span>}
                </p>
              ) : (
                <p className="mt-2 text-[15px] text-muted">No Google rating.</p>
              )}
              {g.editorialSummary && <p className="mt-3 font-serif text-[16px] text-roast">&ldquo;{g.editorialSummary}&rdquo;</p>}
              {g.businessStatus && g.businessStatus !== "OPERATIONAL" && (
                <p className="mt-3 text-[14px] text-caramel-ink">Google lists this place as {g.businessStatus.replace(/_/g, " ").toLowerCase()}.</p>
              )}
            </section>
          )}

          <section className="space-y-2 text-[14px]">
            {verdict.isCafe && (
              <p className="text-muted" data-testid="cafe-classification">
                {verdict.reason}.{" "}
                <button className="font-semibold text-olive underline underline-offset-2" onClick={() => setClassOverride(c.id, verdict.source === "override" ? null : "not_cafe")} data-testid="toggle-not-cafe">
                  {verdict.source === "override" ? "Use automatic classification" : "Not a cafe? Exclude it"}
                </button>
              </p>
            )}
            <button onClick={del} className="inline-flex min-h-[2.25rem] items-center gap-1.5 text-muted hover:text-danger"><Icon name="trash" size={15} /> Remove from the guide</button>
          </section>
        </aside>
      </div>
    </article>
  );
}
