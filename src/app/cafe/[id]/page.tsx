"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import CafeImage from "@/components/CafeImage";
import { CompareToggle, SaveButton } from "@/components/CafeActions";
import Icon from "@/components/Icon";
import { CategoryDot, ScoreBar, StatusTag } from "@/components/Score";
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

  if (loading) return <div className="mx-auto max-w-page px-6 py-12"><LoadingRows rows={3} /></div>;
  if (!s) return <NotFoundCafe />;

  const { score } = s;
  const c = s.cafe;
  const d = distanceTo(location, c);
  const g = c.google;
  const photos = g?.photos || [];
  const photo = photos[photoIdx];
  const verdict = verdictOf(c);

  async function del() {
    if (!confirm(`Remove ${c.name} from the journal? Ratings, visits and photos will be deleted for everyone.`)) return;
    await remove(c.id);
    router.push("/");
  }

  return (
    <article>
      {!verdict.isCafe && (
        <div className="border-b-2 border-espresso bg-clay-wash/70" role="status" data-testid="not-cafe-banner">
          <p className="mx-auto max-w-page px-4 py-2.5 text-[13.5px] text-espresso sm:px-6">
            <b className="font-bold">Not counted as a cafe</b> — {verdict.reason.charAt(0).toLowerCase() + verdict.reason.slice(1)}. It&apos;s left out of Rankings, Discover, Nearby and Saved.{" "}
            <button className="font-semibold text-terracotta-ink underline underline-offset-2" onClick={() => setClassOverride(c.id, verdict.source === "override" ? null : "cafe")} data-testid="count-as-cafe">
              {verdict.source === "override" ? "Undo" : "It is a cafe — include it"}
            </button>
          </p>
        </div>
      )}
      {/* ---------- Spread header ---------- */}
      <header className="border-b-2 border-espresso bg-crema">
        <div className="mx-auto max-w-page px-4 sm:px-6">
          <nav className="flex items-center justify-between pt-5 text-[13px]" aria-label="Breadcrumb">
            <Link href="/" className="inline-flex items-center gap-1 font-semibold text-roast hover:text-terracotta-ink"><Icon name="arrowLeft" size={14} /> Rankings</Link>
            <span className="kicker">
              {standing
                ? standing.tier === "definitive"
                  ? `No. ${standing.rank} of ${standing.of} · Leaderboard`
                  : `Provisional No. ${standing.rank} of ${standing.of}`
                : "Not yet ranked"}
            </span>
          </nav>
          <div className="grid gap-8 pb-10 pt-5 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
            <figure className="relative">
              <CafeImage cafe={c} photoName={photo?.name ?? null} width={1000} className="aspect-[4/3] w-full border-2 border-espresso" />
              {standing && (
                <span className={`numeral absolute -left-2 -top-3 px-3 pb-1 pt-2 text-[64px] sm:-left-4 ${standing.tier === "definitive" ? "bg-terracotta text-cream" : "bg-ochre text-espresso"}`} aria-hidden="true">
                  {standing.rank}
                </span>
              )}
              {photos.length > 1 && (
                <div className="mt-2 flex gap-2 overflow-x-auto" aria-label="More photos">
                  {photos.map((p, i) => (
                    <button key={p.name} onClick={() => setPhotoIdx(i)} aria-label={`Photo ${i + 1}`} aria-pressed={i === photoIdx} className={`shrink-0 ${i === photoIdx ? "ring-2 ring-terracotta ring-offset-1" : "opacity-80 hover:opacity-100"}`}>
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
              <h1 className="font-serif text-[58px] leading-[0.88] tracking-[-0.02em] sm:text-display-lg" data-testid="cafe-name">{c.name}</h1>
              <p className="mt-3 text-[17px] font-semibold text-roast">{[c.neighborhood, c.city].filter(Boolean).join(", ")}</p>
              {c.address && <p className="text-[14px] text-muted">{c.address}</p>}
              {c.tags.length > 0 && (
                <ul className="mt-4 flex flex-wrap gap-1.5" aria-label="Characteristics">
                  {c.tags.map((t) => <li key={t} className="rounded-full border border-espresso/20 bg-paper px-2.5 py-0.5 text-[12.5px] font-medium text-roast">{t}</li>)}
                </ul>
              )}

              <div className="mt-6 flex flex-wrap items-end gap-5">
                <div className={`flex flex-col px-5 pb-4 pt-3 ${score.status === "definitive" ? "bg-espresso text-cream" : score.status === "provisional" ? "bg-ochre text-espresso" : "bg-stone text-muted"}`}>
                  <span className={`text-[11px] font-bold uppercase tracking-label ${score.status === "definitive" ? "text-ochre" : ""}`}>Overall</span>
                  <span className="numeral text-[104px]" data-testid="overall-score">{fmtScore(score.overall)}</span>
                </div>
                <div className="max-w-[17rem] pb-1">
                  <StatusTag status={score.status} rated={score.ratedCount} total={score.total} workRated={score.workability.ratedCount} />
                  <p className="mt-2 text-[13px] leading-snug text-roast">
                    {score.status === "definitive" && "Mean of all six categories, equally weighted."}
                    {score.status === "provisional" && `Mean of the ${score.ratedCount} rated categories. Provisional until all six — and every workability detail — are rated.`}
                    {score.status === "insufficient" && `Needs at least ${MIN_CATEGORIES_PROVISIONAL} rated categories before an overall score is published.`}
                  </p>
                </div>
              </div>

              <div className="mt-6 flex flex-wrap gap-2">
                <Link href={`/cafe/${c.id}/rate`} className="btn-primary btn-sm" data-testid="edit-ratings"><Icon name="edit" size={14} /> {score.ratedCount ? "Edit ratings" : "Rate this cafe"}</Link>
                <SaveButton cafe={c} variant="full" />
                <CompareToggle cafe={c} variant="full" />
                {g?.mapsUri && <a href={g.mapsUri} target="_blank" rel="noreferrer" className="btn-ghost btn-sm">Google Maps <Icon name="external" size={13} /></a>}
              </div>
              {verdict.isCafe && (
                <p className="mt-4 text-[12.5px] text-muted" data-testid="cafe-classification">
                  {verdict.reason}.{" "}
                  <button className="font-semibold text-terracotta-ink underline underline-offset-2" onClick={() => setClassOverride(c.id, verdict.source === "override" ? null : "not_cafe")} data-testid="toggle-not-cafe">
                    {verdict.source === "override" ? "Use automatic classification" : "Not a cafe? Exclude it"}
                  </button>
                </p>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* ---------- The ratings: one tile per category ---------- */}
      <section aria-labelledby="ratings-title" className="mx-auto max-w-page px-4 py-12 sm:px-6">
        <div className="heavy-rule flex flex-wrap items-end justify-between gap-3 pt-4">
          <h2 id="ratings-title" className="section-title">The <em className="text-terracotta">ratings</em></h2>
          <span className="text-[13px] font-bold uppercase tracking-label text-muted"><span className="numeral mr-1 text-[40px] text-espresso">{score.ratedCount}/6</span> categories rated</span>
        </div>
        <ul className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-3" data-testid="category-bars">
          {PRIMARY_CATEGORIES.map((k) => {
            const v = k === "workability" ? (score.workability.countsAsCategory ? score.workability.score : null) : score.categories[k];
            const rated = v !== null;
            const partial = k === "workability" && score.workability.ratedCount > 0 && !score.workability.complete;
            return (
              <li key={k} className="relative border-2 border-espresso bg-paper">
                <div className="h-2" style={{ background: catColor(k) }} aria-hidden="true" />
                <div className="p-4">
                  <p className="flex items-center gap-2 text-[12px] font-bold uppercase tracking-label text-roast"><CategoryDot k={k} /> {CATEGORY_META[k].label}</p>
                  <p className={`numeral mt-2 text-[64px] sm:text-[76px] ${rated ? "" : "text-muted"}`} aria-label={`${CATEGORY_META[k].label}: ${rated ? fmtScore(v) : "not rated"}`}>{rated ? fmtScore(v) : "—"}</p>
                  <div className="mt-2 h-2 bg-stone" aria-hidden="true">
                    {rated && <div className="h-full" style={{ width: `${(v! / 10) * 100}%`, background: catColor(k) }} />}
                  </div>
                  <p className="mt-2 text-[12.5px] text-muted">
                    {!rated && !partial && "Not rated yet"}
                    {rated && !partial && CATEGORY_META[k].blurb}
                    {partial && (
                      <span className="font-semibold text-clay">
                        {score.workability.ratedCount}/6 details rated{score.workability.countsAsCategory ? " — incomplete" : ` — needs ${MIN_WORK_SUBS_FOR_CATEGORY} to count`}
                      </span>
                    )}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      {/* ---------- Workability: forest band ---------- */}
      <section aria-labelledby="work-title" className="grain border-y-2 border-espresso bg-forest text-cream">
        <div className="mx-auto grid max-w-page gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]">
          <div>
            <p className="text-[11.5px] font-bold uppercase tracking-label text-ochre">The laptop test</p>
            <h2 id="work-title" className="font-serif text-[56px] leading-[0.9] !text-cream sm:text-display-md">Work<em>ability</em></h2>
            <p className="numeral mt-4 text-[120px] text-ochre" data-testid="workability-score">
              {fmtScore(score.workability.score)}
              {score.workability.score !== null && !score.workability.complete && <span className="ml-2 align-middle font-sans text-[14px] font-bold uppercase tracking-label text-ochre-wash">incomplete</span>}
            </p>
            <p className="mt-3 max-w-sm text-[14px] text-cream/80">Mean of six equally weighted details — every one rated by hand, never inferred from reviews.</p>
          </div>
          <div className="bg-paper px-5 py-3 text-espresso" data-testid="work-bars">
            {WORK_SUBCATEGORIES.map((k) => (
              <ScoreBar key={k} label={WORK_META[k].label} value={c.workability[k].score} note={c.workability[k].note} color="rgb(var(--forest))" />
            ))}
          </div>
        </div>
      </section>

      <div className="mx-auto grid max-w-page gap-12 px-4 py-14 sm:px-6 lg:grid-cols-[minmax(0,1fr)_21rem]">
        <div className="space-y-12">
          <Visits cafe={c} />
        </div>

        {/* Practical details */}
        <aside className="space-y-8">
          <section className="grain border-2 border-espresso bg-tan p-5" aria-labelledby="info-title">
            <h2 id="info-title" className="mb-3 font-serif text-[34px] leading-none">The practical <em>bits</em></h2>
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
              <div className="mt-4 border-t-2 border-espresso/20 pt-3">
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
            <section className="border-2 border-dashed border-espresso/40 p-5" aria-labelledby="google-title">
              <h2 id="google-title" className="kicker mb-1">Google says</h2>
              <p className="text-[12.5px] text-muted">Kept separate from {"Where to Joe?"} scores.</p>
              {g.rating !== null ? (
                <p className="mt-2"><span className="numeral text-[52px]">{g.rating.toFixed(1)}</span><span className="text-muted"> / 5</span>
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
