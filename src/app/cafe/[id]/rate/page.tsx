"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import Icon from "@/components/Icon";
import ScoreInput from "@/components/ScoreInput";
import { CategoryDot, ScoreNumeral, StatusTag } from "@/components/Score";
import PageHeader from "@/components/PageHeader";
import { ErrorNote, LoadingRows, NotFoundCafe } from "@/components/States";
import { useCafes } from "@/lib/cafes-context";
import { CATEGORY_META, PRICE_LABELS, WORK_META, catColor } from "@/lib/categories";
import type { CafePatch } from "@/lib/data/store";
import { fmtScore, MIN_WORK_SUBS_FOR_CATEGORY, scoreCafe } from "@/lib/scoring";
import { DIRECT_CATEGORIES, WORK_SUBCATEGORIES, type Cafe } from "@/lib/types";
import { useDocTitle } from "@/lib/useDocTitle";
import { useMedia } from "@/lib/useMedia";

type Draft = Pick<Cafe, "ratings" | "workability" | "tags" | "neighborhood" | "city" | "address" | "priceLevel">;

const pick = (c: Cafe): Draft => structuredClone({
  ratings: c.ratings,
  workability: c.workability,
  tags: c.tags,
  neighborhood: c.neighborhood,
  city: c.city,
  address: c.address,
  priceLevel: c.priceLevel,
});

/** Field-level diff so concurrent editors only overwrite what they changed. */
function diff(before: Draft, after: Draft): CafePatch {
  const p: CafePatch = {};
  for (const k of DIRECT_CATEGORIES) if (before.ratings[k] !== after.ratings[k]) p[`ratings.${k}`] = after.ratings[k];
  for (const k of WORK_SUBCATEGORIES) {
    if (before.workability[k].score !== after.workability[k].score) p[`workability.${k}.score`] = after.workability[k].score;
    if (before.workability[k].note !== after.workability[k].note) p[`workability.${k}.note`] = after.workability[k].note;
  }
  if (before.tags.join("|") !== after.tags.join("|")) p.tags = after.tags;
  for (const k of ["neighborhood", "city", "address", "priceLevel"] as const) if (before[k] !== after[k]) p[k] = after[k];
  return p;
}

export default function RatePage({ params }: { params: { id: string } }) {
  const { byId, loading, update } = useCafes();
  const router = useRouter();
  const s = byId(params.id);
  const [original, setOriginal] = useState<Draft | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [tagText, setTagText] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const wide = useMedia("(min-width: 1024px)");
  useDocTitle(s ? `Rate ${s.cafe.name}` : "Rate");

  useEffect(() => {
    if (s && !draft) {
      setOriginal(pick(s.cafe));
      setDraft(pick(s.cafe));
    }
  }, [s, draft]);

  const preview = useMemo(() => (draft ? scoreCafe(draft) : null), [draft]);

  if (loading) return <div className="mx-auto max-w-3xl px-6 py-12"><LoadingRows rows={3} /></div>;
  if (!s) return <NotFoundCafe />;
  if (!draft || !original || !preview) return null;

  const c = s.cafe;
  const setRating = (k: (typeof DIRECT_CATEGORIES)[number], v: number | null) => setDraft((d) => d && { ...d, ratings: { ...d.ratings, [k]: v } });
  const setWork = (k: (typeof WORK_SUBCATEGORIES)[number], patch: Partial<{ score: number | null; note: string }>) =>
    setDraft((d) => d && { ...d, workability: { ...d.workability, [k]: { ...d.workability[k], ...patch } } });

  function addTags(raw: string) {
    const next = raw
      .split(",")
      .map((t) => t.trim().toLowerCase().replace(/\s+/g, " ").slice(0, 30))
      .filter(Boolean);
    if (!next.length) return;
    setDraft((d) => d && { ...d, tags: Array.from(new Set([...d.tags, ...next])).slice(0, 12) });
    setTagText("");
  }

  async function save() {
    if (!draft || !original) return;
    const patch = diff(original, draft);
    if (tagText.trim()) {
      // Include a typed-but-not-added tag.
      const extra = tagText.split(",").map((t) => t.trim().toLowerCase()).filter(Boolean);
      patch.tags = Array.from(new Set([...draft.tags, ...extra])).slice(0, 12);
    }
    setBusy(true);
    setErr(null);
    try {
      if (Object.keys(patch).length) {
        const rated = DIRECT_CATEGORIES.some((k) => draft.ratings[k] !== null) || WORK_SUBCATEGORIES.some((k) => draft.workability[k].score !== null);
        await update(c.id, { ...patch, ratedAt: rated ? Date.now() : null });
      }
      router.push(`/cafe/${c.id}`);
    } catch (e) {
      console.error(e);
      setErr("Couldn't save your ratings. Check your connection and try again — nothing was lost on this page.");
      setBusy(false);
    }
  }

  const dirty = Object.keys(diff(original, draft)).length > 0 || tagText.trim() !== "";

  return (
    <div>
      <PageHeader
        tone="sage"
        title={<><span className="voice">Rating</span> {c.name}</>}
        intro={<>Score what you&apos;ve actually experienced, 0 to 10. Leave anything you haven&apos;t tried as Not rated; missing scores never count as zero.</>}
      >
        <Link href={`/cafe/${c.id}`} className="inline-flex min-h-[2.5rem] items-center gap-1 text-[15px] font-semibold text-roast hover:text-olive"><Icon name="arrowLeft" size={15} /> Back to {c.name}</Link>
      </PageHeader>
      <div className="mx-auto max-w-page px-4 sm:px-6">

      <div className="grid gap-10 py-8 pb-28 lg:grid-cols-[minmax(0,1fr)_18rem] lg:pb-12">
        <div className="space-y-10">
          <section aria-labelledby="primary-h">
            <h2 id="primary-h" className="section-title border-b-2 border-espresso pb-2">The five direct measures</h2>
            <div className="divide-y divide-line">
              {DIRECT_CATEGORIES.map((k) => (
                <ScoreInput key={k} label={CATEGORY_META[k].label} hint={CATEGORY_META[k].blurb} value={draft.ratings[k]} onChange={(v) => setRating(k, v)} testId={`rate-${k}`} color={catColor(k)} />
              ))}
            </div>
          </section>

          <section aria-labelledby="work-h">
            <div className="flex items-baseline justify-between border-b-2 border-espresso pb-2">
              <h2 id="work-h" className="section-title">Workability, in six details</h2>
              <span className="text-[15px] text-muted"><span className="figure mr-1 text-[22px] text-espresso">{preview.workability.ratedCount} of 6</span> rated</span>
            </div>
            <p className="mt-2 text-[15px] text-muted">
              The sixth category is the mean of these six. Rate only what you&apos;ve verified: Wi-Fi, outlets, seating and noise are never assumed from reviews.
              It counts toward the overall score once {MIN_WORK_SUBS_FOR_CATEGORY} details are rated.
            </p>
            <div className="mt-4 space-y-3">
              {WORK_SUBCATEGORIES.map((k) => (
                <div key={k} className="rounded-sm bg-sage-wash px-4 pb-4">
                  <ScoreInput label={WORK_META[k].label} hint={WORK_META[k].hint} value={draft.workability[k].score} onChange={(v) => setWork(k, { score: v })} testId={`work-${k}`} color="rgb(var(--cat-workability))" />
                  <label className="block">
                    <span className="sr-only">{WORK_META[k].label} note</span>
                    <input className="input !py-2 !text-[15px]" placeholder={WORK_META[k].placeholder} value={draft.workability[k].note} maxLength={280} onChange={(e) => setWork(k, { note: e.target.value })} />
                  </label>
                </div>
              ))}
            </div>
          </section>

          <section aria-labelledby="about-h" className="space-y-4">
            <h2 id="about-h" className="section-title border-b-2 border-espresso pb-2">About the place</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="sm:col-span-2"><span className="mb-1 block text-[14px] font-semibold text-espresso">Address</span><input className="input" value={draft.address} onChange={(e) => setDraft({ ...draft, address: e.target.value })} /></label>
              <label><span className="mb-1 block text-[14px] font-semibold text-espresso">Neighborhood</span><input className="input" value={draft.neighborhood} onChange={(e) => setDraft({ ...draft, neighborhood: e.target.value })} /></label>
              <label><span className="mb-1 block text-[14px] font-semibold text-espresso">City</span><input className="input" value={draft.city} onChange={(e) => setDraft({ ...draft, city: e.target.value })} /></label>
            </div>
            <fieldset>
              <legend className="mb-2 text-[14px] font-semibold text-espresso">Price</legend>
              <div className="flex flex-wrap gap-1.5">
                {[null, 1, 2, 3, 4].map((p) => (
                  <button type="button" key={String(p)} className={`chip ${draft.priceLevel === p ? "chip-on" : ""}`} aria-pressed={draft.priceLevel === p} onClick={() => setDraft({ ...draft, priceLevel: p })}>
                    {p === null ? "Unknown" : PRICE_LABELS[p]}
                  </button>
                ))}
              </div>
            </fieldset>
            <div>
              <span className="mb-2 block text-[14px] font-semibold text-espresso">Characteristics</span>
              <ul className="mb-2 flex flex-wrap gap-1.5">
                {draft.tags.map((t) => (
                  <li key={t} className="inline-flex items-center gap-1 rounded-sm bg-sage-wash py-1 pl-2.5 pr-1 text-[14px]">
                    {t}
                    <button type="button" aria-label={`Remove ${t}`} onClick={() => setDraft({ ...draft, tags: draft.tags.filter((x) => x !== t) })} className="inline-flex h-6 w-6 items-center justify-center text-muted hover:text-espresso"><Icon name="close" size={12} /></button>
                  </li>
                ))}
              </ul>
              <form onSubmit={(e) => { e.preventDefault(); addTags(tagText); }} className="flex gap-2">
                <input className="input" value={tagText} onChange={(e) => setTagText(e.target.value)} placeholder="e.g. pour-over, pastries, outdoor seating" aria-label="Add characteristics, comma separated" />
                <button className="btn-secondary shrink-0">Add</button>
              </form>
            </div>
          </section>
        </div>

        {wide ? (
          <aside className="lg:sticky lg:top-24 lg:self-start">
            <div className="rounded-sm border border-sage-deep/40 bg-sage-wash p-5" aria-live="polite">
              <p className="text-[15px] font-semibold text-espresso">Live score</p>
              <div className="mt-2" data-testid="preview-overall"><ScoreNumeral value={preview.overall} status={preview.status} size="xl" /></div>
              <div className="mt-2"><StatusTag status={preview.status} rated={preview.ratedCount} total={preview.total} workRated={preview.workability.ratedCount} /></div>
              <dl className="mt-4 divide-y divide-sage-deep/20 border-t border-sage-deep/30 text-[15px]">
                {DIRECT_CATEGORIES.map((k) => (
                  <div key={k} className="flex items-center justify-between py-1.5"><dt className="flex items-center gap-2 text-roast"><CategoryDot k={k} />{CATEGORY_META[k].label}</dt><dd className="figure text-[18px]">{fmtScore(preview.categories[k])}</dd></div>
                ))}
                <div className="flex items-center justify-between py-1.5">
                  <dt className="flex items-center gap-2 text-roast"><CategoryDot k="workability" />Workability</dt>
                  <dd className="figure text-[18px]" data-testid="preview-work">
                    {fmtScore(preview.workability.score)}
                    {preview.workability.score !== null && !preview.workability.countsAsCategory && <span className="font-sans text-[13px] font-normal text-caramel-ink"> (not counted)</span>}
                  </dd>
                </div>
              </dl>
              {err && <div className="mt-4"><ErrorNote>{err}</ErrorNote></div>}
              <div className="mt-5 flex gap-2">
                <button className="btn-primary flex-1" onClick={save} disabled={busy || !dirty} data-testid="save-ratings">{busy ? "Saving…" : "Save ratings"}</button>
                <Link href={`/cafe/${c.id}`} className="btn-ghost">Cancel</Link>
              </div>
              {!dirty && !busy && <p className="mt-2 text-[13px] text-muted">Change a score to enable saving.</p>}
            </div>
          </aside>
        ) : (
          /* Phones: the live score and Save stay in reach above the tab bar. */
          <div className="fixed inset-x-0 bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-30 border-t border-sage-deep/50 bg-sage-wash px-4 py-2.5" aria-live="polite">
            {err && <div className="mb-2"><ErrorNote>{err}</ErrorNote></div>}
            <div className="flex items-center gap-3">
              <div className="min-w-0 flex-1">
                <p className="text-[13px] text-muted">Live score</p>
                <p className="flex items-baseline gap-2">
                  <span data-testid="preview-overall"><ScoreNumeral value={preview.overall} status={preview.status} size="md" /></span>
                  <span className="truncate text-[13px] text-roast" data-testid="preview-work">
                    Work {fmtScore(preview.workability.score)}
                    {preview.workability.score !== null && !preview.workability.countsAsCategory && " (not counted)"}
                  </span>
                </p>
              </div>
              <Link href={`/cafe/${c.id}`} className="btn-ghost btn-sm">Cancel</Link>
              <button className="btn-primary" onClick={save} disabled={busy || !dirty} data-testid="save-ratings">{busy ? "Saving…" : dirty ? "Save" : "No changes"}</button>
            </div>
          </div>
        )}
      </div>
      </div>
    </div>
  );
}
