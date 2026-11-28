"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import Icon from "@/components/Icon";
import PageHeader from "@/components/PageHeader";
import { OverallMark } from "@/components/Score";
import { EmptyState } from "@/components/States";
import { useCafes } from "@/lib/cafes-context";
import { CATEGORY_META, WORK_META, catColor, priceLabel } from "@/lib/categories";
import { MAX_COMPARE, useCompare } from "@/lib/compare-context";
import { winners } from "@/lib/compare";
import { matchesText } from "@/lib/filters";
import { distanceTo, fmtDistance } from "@/lib/geo";
import { useLocation } from "@/lib/location-context";
import type { ScoredCafe } from "@/lib/ranking";
import { fmtScore, isRated } from "@/lib/scoring";
import { DIRECT_CATEGORIES, PRIMARY_CATEGORIES, WORK_SUBCATEGORIES, type PrimaryCategory } from "@/lib/types";

interface Metric {
  key: string;
  label: string;
  values: (number | null)[];
  display?: (v: number | null) => string;
  max?: number;
  better?: "higher" | "lower";
  note?: (i: number) => string | null;
  strong?: boolean;
}

/** Compared cafes are marked A–D: neutral letters, so no colour competes
 *  with the category hues or implies a ranking. */
const LETTERS = ["A", "B", "C", "D"];
function Letter({ i, size = "sm" }: { i: number; size?: "sm" | "lg" }) {
  return (
    <span className={`voice inline-flex shrink-0 items-center justify-center rounded-full border-[1.5px] border-espresso leading-none text-espresso ${size === "lg" ? "h-11 w-11 text-[24px]" : "h-6 w-6 text-[14px]"}`} aria-hidden="true">
      {LETTERS[i]}
    </span>
  );
}

function MetricBlock({ m, cafes }: { m: Metric; cafes: ScoredCafe[] }) {
  const win = winners(m.values, m.better);
  // The winning bar prints in the measure's own ink; others stay neutral.
  const ink = (PRIMARY_CATEGORIES as readonly string[]).includes(m.key) ? catColor(m.key as PrimaryCategory) : m.key.startsWith("w-") ? catColor("workability") : "rgb(var(--olive))";
  const max = m.max ?? 10;
  return (
    <div className="grid gap-x-6 border-b border-line py-4 md:grid-cols-[12rem_1fr]" data-testid={`metric-${m.key}`}>
      <p className={`pb-2 leading-tight md:pt-0.5 ${m.strong ? "font-serif text-[28px] font-medium" : "voice text-[21px] text-roast"}`}>{m.label}</p>
      <ul className="space-y-1.5">
        {cafes.map((s, i) => {
          const v = m.values[i];
          const isWin = win.includes(i);
          const rated = isRated(v);
          return (
            <li key={s.cafe.id} className="grid grid-cols-[minmax(0,9.5rem)_1fr_5.5rem] items-center gap-3" data-winner={isWin || undefined}>
              <span className={`flex items-center gap-2 truncate text-[14px] ${isWin ? "font-semibold text-espresso" : "text-roast"}`}>
                <Letter i={i} />
                <span className="truncate">{s.cafe.name}</span>
              </span>
              <span className={`relative h-3 overflow-hidden rounded-[1px] ${rated ? "bg-track" : "unrated-track"}`} aria-hidden="true">
                {rated && <span className="absolute inset-y-0 left-0" style={{ width: `${Math.min(100, (v / max) * 100)}%`, background: isWin ? ink : "rgb(var(--sage) / 0.75)" }} />}
              </span>
              <span className={`inline-flex items-center justify-end gap-1 ${rated ? "figure text-[22px]" : "text-[14px] font-semibold text-muted"}`}>
                {isWin && <Icon name="star" size={14} filled className="text-terracotta" />}
                {rated ? (m.display ? m.display(v) : fmtScore(v)) : "Not rated"}
                {isWin && <span className="sr-only"> (best)</span>}
                {m.note?.(i) && <span className="text-caramel-ink" title={m.note(i)!}>*</span>}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export default function ComparePage() {
  const { ids, toggle, remove, clear, full } = useCompare();
  const { byId, scored } = useCafes();
  const { location } = useLocation();
  const [q, setQ] = useState("");


  const cafes = useMemo(() => ids.map((id) => byId(id)).filter((x): x is ScoredCafe => !!x), [ids, byId]);
  const candidates = useMemo(() => scored.filter((s) => !ids.includes(s.cafe.id) && matchesText(s, q)).slice(0, 8), [scored, ids, q]);

  const metrics: Metric[] = useMemo(() => {
    const dist = cafes.map((s) => distanceTo(location, s.cafe));
    const maxDist = Math.max(1, ...dist.filter((d): d is number => d !== null));
    return [
      { key: "overall", label: "Overall", values: cafes.map((s) => s.score.overall), strong: true, note: (i) => (cafes[i].score.status === "provisional" ? "Provisional" : null) },
      ...DIRECT_CATEGORIES.map((k) => ({ key: k, label: CATEGORY_META[k].label, values: cafes.map((s) => s.score.categories[k]) })),
      {
        key: "workability",
        label: "Workability",
        values: cafes.map((s) => s.score.categories.workability),
        strong: true,
        note: (i: number) => (cafes[i].score.workability.complete ? null : "Not all workability details rated"),
      },
      ...WORK_SUBCATEGORIES.map((k) => ({ key: `w-${k}`, label: `— ${WORK_META[k].label}`, values: cafes.map((s) => s.cafe.workability[k].score) })),
      { key: "price", label: "Price level", values: cafes.map((s) => s.cafe.priceLevel), max: 4, better: "lower" as const, display: (v) => priceLabel(v) },
      { key: "distance", label: `Distance from ${location.label}`, values: dist, max: maxDist, better: "lower" as const, display: (v) => fmtDistance(v) },
    ];
  }, [cafes, location]);

  const winCounts = useMemo(() => {
    const counts = cafes.map(() => 0);
    metrics.filter((m) => ["overall", ...DIRECT_CATEGORIES, "workability"].includes(m.key)).forEach((m) => winners(m.values).forEach((i) => counts[i]++));
    return counts;
  }, [cafes, metrics]);

  return (
    <div>
      <PageHeader
        folio="04"
        title={<>Compare, <span className="voice">side by side</span></>}
        intro={<>Two to {MAX_COMPARE} cafes, measure by measure. The inked bar and star mark the stronger cafe in each row; unrated measures are left out, never scored as zero.</>}
      />

      <div className="mx-auto max-w-page px-4 pb-6 sm:px-6">
      <section className="py-6" aria-label="Choose cafes">
        <div className="flex flex-wrap items-center gap-3">
          <label className="relative min-w-[16rem] flex-1">
            <span className="sr-only">Find a cafe to compare</span>
            <Icon name="search" size={18} className="pointer-events-none absolute left-0 top-1/2 -translate-y-1/2 text-olive" />
            <input className="field-line !pl-7 !text-[20px]" value={q} onChange={(e) => setQ(e.target.value)} placeholder={full ? `Compare holds up to ${MAX_COMPARE} cafes` : "Add a cafe from the journal"} disabled={full} data-testid="compare-search" />
          </label>
          {cafes.length > 0 && <button className="btn-ghost btn-sm" onClick={clear}>Clear all</button>}
        </div>
        {q && !full && (
          <ul className="mt-2 divide-y divide-line border border-line bg-paper-raised">
            {candidates.length === 0 && <li className="px-3 py-2 text-[15px] text-muted">No matching cafes.</li>}
            {candidates.map((s) => (
              <li key={s.cafe.id}>
                <button className="flex min-h-[2.75rem] w-full items-center justify-between px-3 text-left hover:bg-sage-wash" onClick={() => { toggle(s.cafe.id); setQ(""); }}>
                  <span className="text-[15px] font-medium">{s.cafe.name}</span>
                  <span className="figure text-[17px] text-roast">{fmtScore(s.score.overall)}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {cafes.length < 2 ? (
        <EmptyState
          title={cafes.length === 0 ? "Nothing to compare yet" : "Add one more cafe"}
          action={<Link href="/discover" className="btn-secondary">Browse cafes</Link>}
        >
          Use the compare icon on any cafe, or search above.
          {cafes.length === 1 && <> <b>{cafes[0].cafe.name}</b> is waiting for a rival.</>}
        </EmptyState>
      ) : (
        <>
          <ol className={`grid border-y-[3px] border-espresso bg-sage-wash sm:grid-cols-2 ${cafes.length === 3 ? "lg:grid-cols-3" : cafes.length === 4 ? "lg:grid-cols-4" : ""}`} data-testid="compare-cards">
            {cafes.map((s, i) => (
              <li key={s.cafe.id} className="flex gap-3 border-b border-sage-deep/25 p-4 last:border-b-0 sm:border-b-0 sm:border-r sm:last:border-r-0">
                <Letter i={i} size="lg" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <Link href={`/cafe/${s.cafe.id}`} className="font-serif text-[22px] leading-tight hover:text-olive">{s.cafe.name}</Link>
                    <button onClick={() => remove(s.cafe.id)} className="-mr-2 -mt-1 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-sm text-muted hover:bg-paper hover:text-espresso" aria-label={`Remove ${s.cafe.name}`}><Icon name="close" size={14} /></button>
                  </div>
                  <p className="text-[14px] text-muted">{s.cafe.neighborhood || s.cafe.address}</p>
                  <div className="mt-3 flex items-end justify-between gap-3">
                    <OverallMark value={s.score.overall} status={s.score.status} size="sm" />
                    <p className="text-right text-[14px] text-roast"><span className="figure block text-[34px] text-espresso">{winCounts[i]}<span className="text-[20px] text-muted">/7</span></span>rows won</p>
                  </div>
                </div>
              </li>
            ))}
          </ol>

          <section className="mt-12" aria-labelledby="cmp-cat">
            <h2 id="cmp-cat" className="section-title border-b-2 border-espresso pb-2">Overall <span className="voice">and the six measures</span></h2>
            {metrics.filter((m) => m.key === "overall" || (DIRECT_CATEGORIES as readonly string[]).includes(m.key) || m.key === "workability").map((m) => <MetricBlock key={m.key} m={m} cafes={cafes} />)}
          </section>
          <section className="mt-12" aria-labelledby="cmp-work">
            <h2 id="cmp-work" className="section-title border-b-2 border-espresso pb-2">Workability, <span className="voice">detail by detail</span></h2>
            {metrics.filter((m) => m.key.startsWith("w-")).map((m) => <MetricBlock key={m.key} m={{ ...m, label: m.label.replace("— ", "") }} cafes={cafes} />)}
          </section>
          <section className="mt-12" aria-labelledby="cmp-prac">
            <h2 id="cmp-prac" className="section-title border-b-2 border-espresso pb-2">Price <span className="voice">and distance</span></h2>
            <p className="mt-2 text-[14px] text-muted">Lower is marked here: cheaper, and closer to your starting point.</p>
            {metrics.filter((m) => m.key === "price" || m.key === "distance").map((m) => <MetricBlock key={m.key} m={m} cafes={cafes} />)}
          </section>
        </>
      )}
      </div>
    </div>
  );
}
