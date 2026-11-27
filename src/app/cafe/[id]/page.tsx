"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import CafeImage from "@/components/CafeImage";
import { CompareToggle, SaveButton } from "@/components/CafeActions";
import Icon from "@/components/Icon";
import { ScoreBar, ScoreNumeral, StatusTag } from "@/components/Score";
import { LoadingRows, NotFoundCafe } from "@/components/States";
import Visits from "@/components/Visits";
import { useCafes } from "@/lib/cafes-context";
import { CATEGORY_META, WORK_META, priceLabel } from "@/lib/categories";
import { distanceTo, fmtDistance, fmtWalk } from "@/lib/geo";
import { useLocation } from "@/lib/location-context";
import { standingOf } from "@/lib/ranking";
import { fmtScore, MIN_CATEGORIES_PROVISIONAL, MIN_WORK_SUBS_FOR_CATEGORY } from "@/lib/scoring";
import { DIRECT_CATEGORIES, WORK_SUBCATEGORIES } from "@/lib/types";
import { useDocTitle } from "@/lib/useDocTitle";

export default function CafePage({ params }: { params: { id: string } }) {
  const { byId, leaderboard, loading, refreshGoogle, remove } = useCafes();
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

  if (loading) return <div className="mx-auto max-w-page px-6 py-12"><LoadingRows rows={3} /></div>;
  if (!s) return <NotFoundCafe />;

  const { score } = s;
  const c = s.cafe;
  const d = distanceTo(location, c);
  const g = c.google;
  const photos = g?.photos || [];
  const photo = photos[photoIdx];

  async function del() {
    if (!confirm(`Remove ${c.name} from the journal? Ratings, visits and photos will be deleted for everyone.`)) return;
    await remove(c.id);
    router.push("/");
  }

  return (
    <article className="mx-auto max-w-page px-4 sm:px-6">
      <nav className="pt-6 text-[13px]" aria-label="Breadcrumb">
        <Link href="/" className="inline-flex items-center gap-1 text-muted hover:text-espresso"><Icon name="arrowLeft" size={14} /> Rankings</Link>
      </nav>

      {/* Header */}
      <header className="grid gap-8 border-b border-espresso/80 pb-8 pt-4 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <figure>
          <CafeImage cafe={c} photoName={photo?.name ?? null} width={1000} className="aspect-[3/2] w-full" />
          {photos.length > 1 && (
            <div className="mt-2 flex gap-2 overflow-x-auto" aria-label="More photos">
              {photos.map((p, i) => (
                <button key={p.name} onClick={() => setPhotoIdx(i)} aria-label={`Photo ${i + 1}`} aria-pressed={i === photoIdx} className={`shrink-0 ${i === photoIdx ? "ring-2 ring-sage-ink ring-offset-1" : "opacity-80 hover:opacity-100"}`}>
                  <CafeImage cafe={c} photoName={p.name} width={160} className="h-12 w-16" />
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
          <p className="label">
            {standing
              ? standing.tier === "definitive"
                ? `No. ${standing.rank} of ${standing.of} · Leaderboard`
                : `Provisional No. ${standing.rank} of ${standing.of}`
              : "Not yet ranked"}
          </p>
          <h1 className="mt-1 font-serif text-4xl leading-[1.05] sm:text-5xl" data-testid="cafe-name">{c.name}</h1>
          <p className="mt-2 text-roast">
            {[c.neighborhood, c.city].filter(Boolean).join(", ")}
          </p>
          {c.address && <p className="text-[13.5px] text-muted">{c.address}</p>}

          <div className="mt-6 flex items-end gap-5 border-y border-line py-5">
            <div>
              <p className="label mb-1">Overall</p>
              <span data-testid="overall-score"><ScoreNumeral value={score.overall} status={score.status} size="xl" /></span>
            </div>
            <div className="pb-1">
              <StatusTag status={score.status} rated={score.ratedCount} total={score.total} workRated={score.workability.ratedCount} />
              <p className="mt-1 max-w-[16rem] text-[12.5px] leading-snug text-muted">
                {score.status === "definitive" && "Mean of all six categories, equally weighted."}
                {score.status === "provisional" && `Mean of the ${score.ratedCount} rated categories. Provisional until all six — and every workability detail — are rated.`}
                {score.status === "insufficient" && `Needs at least ${MIN_CATEGORIES_PROVISIONAL} rated categories before an overall score is published.`}
              </p>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap gap-2">
            <Link href={`/cafe/${c.id}/rate`} className="btn-primary btn-sm" data-testid="edit-ratings"><Icon name="edit" size={14} /> {score.ratedCount ? "Edit ratings" : "Rate this cafe"}</Link>
            <SaveButton cafe={c} variant="full" />
            <CompareToggle cafe={c} variant="full" />
            {g?.mapsUri && <a href={g.mapsUri} target="_blank" rel="noreferrer" className="btn-ghost btn-sm">Google Maps <Icon name="external" size={13} /></a>}
          </div>

          {c.tags.length > 0 && (
            <ul className="mt-5 flex flex-wrap gap-1.5" aria-label="Characteristics">
              {c.tags.map((t) => <li key={t} className="rounded-sm bg-stone/70 px-2 py-0.5 text-[12.5px] text-roast">{t}</li>)}
            </ul>
          )}
        </div>
      </header>

      <div className="grid gap-12 py-10 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="space-y-12">
          {/* Rating breakdown */}
          <section aria-labelledby="ratings-title">
            <div className="flex items-baseline justify-between border-b border-espresso/80 pb-2">
              <h2 id="ratings-title" className="font-serif text-3xl">The ratings</h2>
              <span className="label num">{score.ratedCount}/6 rated</span>
            </div>
            <div className="mt-3" data-testid="category-bars">
              {DIRECT_CATEGORIES.map((k) => (
                <ScoreBar key={k} label={CATEGORY_META[k].label} value={score.categories[k]} />
              ))}
              <ScoreBar
                label="Workability"
                value={score.workability.countsAsCategory ? score.workability.score : null}
                emphasis
                partial={
                  score.workability.ratedCount > 0 && !score.workability.complete
                    ? `${score.workability.ratedCount}/6 details rated${score.workability.countsAsCategory ? " — incomplete" : ` — needs ${MIN_WORK_SUBS_FOR_CATEGORY} to count`}`
                    : undefined
                }
              />
            </div>
          </section>

          {/* Workability breakdown */}
          <section aria-labelledby="work-title">
            <div className="flex items-baseline justify-between border-b border-espresso/80 pb-2">
              <h2 id="work-title" className="font-serif text-3xl">Workability</h2>
              <span className="num font-serif text-2xl" data-testid="workability-score">
                {fmtScore(score.workability.score)}
                {score.workability.score !== null && !score.workability.complete && <span className="ml-1 align-middle font-sans text-[12px] text-clay">incomplete</span>}
              </span>
            </div>
            <p className="mt-2 text-[13px] text-muted">Mean of six equally weighted details — every one rated by hand, never inferred from reviews.</p>
            <div className="mt-3" data-testid="work-bars">
              {WORK_SUBCATEGORIES.map((k) => (
                <ScoreBar key={k} label={WORK_META[k].label} value={c.workability[k].score} note={c.workability[k].note} />
              ))}
            </div>
          </section>

          <Visits cafe={c} />
        </div>

        {/* Practical details */}
        <aside className="space-y-8">
          <section className="border border-line bg-paper p-5" aria-labelledby="info-title">
            <h2 id="info-title" className="label mb-3">The practical bits</h2>
            <dl className="space-y-3 text-[14px]">
              <div className="flex justify-between gap-3"><dt className="text-muted">Price</dt><dd className="font-medium">{priceLabel(c.priceLevel)}</dd></div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted">From {location.label}</dt>
                <dd className="num text-right font-medium">{fmtDistance(d)}{d !== null && fmtWalk(d) && <span className="block text-[12px] font-normal text-muted">{fmtWalk(d)} (est.)</span>}</dd>
              </div>
              {g?.phone && <div className="flex justify-between gap-3"><dt className="text-muted">Phone</dt><dd><a className="link" href={`tel:${g.phone.replace(/[^+\d]/g, "")}`}>{g.phone}</a></dd></div>}
              {g?.website && <div className="flex justify-between gap-3"><dt className="text-muted">Website</dt><dd className="truncate"><a className="link" href={g.website} target="_blank" rel="noreferrer">{g.website.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")}</a></dd></div>}
            </dl>
            {g && g.openingHours.length > 0 && (
              <div className="mt-4 border-t border-line pt-3">
                <p className="label mb-1.5 flex items-center gap-1"><Icon name="clock" size={13} /> Hours</p>
                <ul className="num space-y-0.5 text-[13px] text-roast">
                  {g.openingHours.map((h) => <li key={h}>{h}</li>)}
                </ul>
              </div>
            )}
            {gErr && <p className="mt-3 text-[12.5px] text-danger" role="alert">Google details: {gErr}</p>}
            {!c.placeId && <p className="mt-3 text-[12.5px] text-muted">Added by hand — not linked to Google Places.</p>}
          </section>

          {g && (
            <section className="border border-line p-5" aria-labelledby="google-title">
              <h2 id="google-title" className="label mb-2">Google says</h2>
              <p className="text-[12.5px] text-muted">Kept separate from {"Where to Joe?"} scores.</p>
              {g.rating !== null ? (
                <p className="mt-2"><span className="num font-serif text-3xl">{g.rating.toFixed(1)}</span><span className="text-muted"> / 5</span>
                  {g.userRatingCount !== null && <span className="num ml-2 text-[13px] text-muted">{g.userRatingCount.toLocaleString()} reviews</span>}
                </p>
              ) : (
                <p className="mt-2 text-sm text-muted">No Google rating.</p>
              )}
              {g.editorialSummary && <p className="mt-3 font-serif text-[15px] italic text-roast">“{g.editorialSummary}”</p>}
              {g.businessStatus && g.businessStatus !== "OPERATIONAL" && (
                <p className="mt-3 text-[13px] text-clay">Google lists this place as {g.businessStatus.replace(/_/g, " ").toLowerCase()}.</p>
              )}
            </section>
          )}

          <section className="text-[13px]">
            <button onClick={del} className="inline-flex items-center gap-1 text-muted hover:text-danger"><Icon name="trash" size={14} /> Remove from journal</button>
          </section>
        </aside>
      </div>
    </article>
  );
}
