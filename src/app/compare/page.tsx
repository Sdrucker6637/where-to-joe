"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import CafeImage from "@/components/CafeImage";
import Icon from "@/components/Icon";
import PageHeader from "@/components/PageHeader";
import { ScoreNumeral, StatusTag } from "@/components/Score";
import { EmptyState } from "@/components/States";
import { useCafes } from "@/lib/cafes-context";
import { CATEGORY_META, WORK_META, priceLabel } from "@/lib/categories";
import { MAX_COMPARE, useCompare } from "@/lib/compare-context";
import { winners } from "@/lib/compare";
import { matchesText } from "@/lib/filters";
import { distanceTo, fmtDistance } from "@/lib/geo";
import { useLocation } from "@/lib/location-context";
import type { ScoredCafe } from "@/lib/ranking";
import { fmtScore, isRated } from "@/lib/scoring";
import { DIRECT_CATEGORIES, WORK_SUBCATEGORIES } from "@/lib/types";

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

/** Each compared cafe gets its own color, used consistently in every row. */
const CAFE_COLORS = ["--terracotta", "--forest", "--ochre", "--cat-coffee"];
const cafeColor = (i: number) => `rgb(var(${CAFE_COLORS[i % CAFE_COLORS.length]}))`;

function MetricBlock({ m, cafes }: { m: Metric; cafes: ScoredCafe[] }) {
  const win = winners(m.values, m.better);
  const max = m.max ?? 10;
  return (
    <div className="grid gap-x-6 border-b-2 border-espresso/10 py-4 md:grid-cols-[12rem_1fr]" data-testid={`metric-${m.key}`}>
      <p className={`pb-1 font-serif leading-none md:pt-0.5 ${m.strong ? "text-[32px]" : "text-[24px] text-roast"}`}>{m.label}</p>
      <ul className="space-y-1.5">
        {cafes.map((s, i) => {
          const v = m.values[i];
          const isWin = win.includes(i);
          const rated = isRated(v);
          return (
            <li key={s.cafe.id} className="grid grid-cols-[minmax(0,9rem)_1fr_5.5rem] items-center gap-3" data-winner={isWin || undefined}>
              <span className={`flex items-center gap-1.5 truncate text-[13px] ${isWin ? "font-bold text-espresso" : "text-roast"}`}>
                <span className="h-2.5 w-2.5 shrink-0" style={{ background: cafeColor(i) }} aria-hidden="true" />
                {s.cafe.name}
              </span>
              <span className="relative h-4 overflow-hidden bg-stone" aria-hidden="true">
                {rated ? (
                  <span className="absolute inset-y-0 left-0" style={{ width: `${Math.min(100, (v / max) * 100)}%`, background: cafeColor(i), opacity: isWin || win.length === 0 ? 1 : 0.45 }} />
                ) : (
                  <span className="absolute inset-0" style={{ backgroundImage: "repeating-linear-gradient(135deg, rgb(var(--line)) 0 4px, transparent 4px 8px)" }} />
                )}
              </span>
              <span className={`text-right ${rated ? "numeral text-[24px]" : "text-[12.5px] font-semibold text-muted"}`}>
                {isWin && <span className="mr-1 align-middle text-[14px] text-terracotta" aria-hidden="true">★</span>}
                {rated ? (m.display ? m.display(v) : fmtScore(v)) : "Not rated"}
                {isWin && <span className="sr-only"> (best)</span>}
                {m.note?.(i) && <span className="text-clay" title={m.note(i)!}>*</span>}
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
        kicker="Compare"
        tone="ochre"
        title={<>Side by <em>side</em></>}
        intro={<>Pick two to {MAX_COMPARE} cafes. A ★ marks the stronger performer in each measure; unrated measures are left out, never scored as zero.</>}
      />

      <div className="mx-auto max-w-page px-4 pb-6 sm:px-6">
      <section className="py-6" aria-label="Choose cafes">
        <div className="flex flex-wrap items-center gap-3">
          <label className="relative min-w-[16rem] flex-1">
            <span className="sr-only">Find a cafe to compare</span>
            <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input className="input !rounded-full !border-2 !border-espresso !py-2.5 !pl-10" value={q} onChange={(e) => setQ(e.target.value)} placeholder={full ? `Compare holds up to ${MAX_COMPARE} cafes` : "Add a cafe from the journal"} disabled={full} data-testid="compare-search" />
          </label>
          {cafes.length > 0 && <button className="btn-ghost btn-sm" onClick={clear}>Clear all</button>}
        </div>
        {q && !full && (
          <ul className="mt-2 divide-y divide-line border border-line bg-paper">
            {candidates.length === 0 && <li className="px-3 py-2 text-sm text-muted">No matching cafes.</li>}
            {candidates.map((s) => (
              <li key={s.cafe.id}>
                <button className="flex w-full items-center justify-between px-3 py-2 text-left hover:bg-stone/60" onClick={() => { toggle(s.cafe.id); setQ(""); }}>
                  <span className="text-sm font-medium">{s.cafe.name}</span>
                  <span className="num text-[13px] text-muted">{fmtScore(s.score.overall)}</span>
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
          <div className={`grid gap-4 sm:grid-cols-2 ${cafes.length > 2 ? "lg:grid-cols-4" : ""}`} data-testid="compare-cards">
            {cafes.map((s, i) => (
              <div key={s.cafe.id} className="border-2 border-espresso bg-paper">
                <div className="h-2.5" style={{ background: cafeColor(i) }} aria-hidden="true" />
                <CafeImage cafe={s.cafe} width={480} className="aspect-[16/10] w-full" />
                <div className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <Link href={`/cafe/${s.cafe.id}`} className="font-serif text-[30px] leading-[0.95] hover:text-terracotta-ink">{s.cafe.name}</Link>
                    <button onClick={() => remove(s.cafe.id)} className="rounded p-1 text-muted hover:text-espresso" aria-label={`Remove ${s.cafe.name}`}><Icon name="close" size={14} /></button>
                  </div>
                  <p className="text-[12.5px] text-muted">{s.cafe.neighborhood || s.cafe.address}</p>
                  <div className="mt-3 flex items-end justify-between">
                    <div>
                      <ScoreNumeral value={s.score.overall} status={s.score.status} size="lg" />
                      <div className="mt-1"><StatusTag status={s.score.status} rated={s.score.ratedCount} total={s.score.total} workRated={s.score.workability.ratedCount} /></div>
                    </div>
                    <p className="text-right text-[11px] font-bold uppercase tracking-label text-muted"><span className="numeral block text-[44px]" style={{ color: cafeColor(i) === "rgb(var(--ochre))" ? "rgb(var(--clay))" : cafeColor(i) }}>{winCounts[i]}</span>categories led</p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <section className="mt-14" aria-labelledby="cmp-cat">
            <h2 id="cmp-cat" className="heavy-rule section-title mb-2 pt-4">The <em className="text-terracotta">scores</em></h2>
            {metrics.filter((m) => m.key === "overall" || (DIRECT_CATEGORIES as readonly string[]).includes(m.key) || m.key === "workability").map((m) => <MetricBlock key={m.key} m={m} cafes={cafes} />)}
          </section>
          <section className="mt-14" aria-labelledby="cmp-work">
            <h2 id="cmp-work" className="heavy-rule section-title mb-2 pt-4">Workability <em className="text-forest">details</em></h2>
            {metrics.filter((m) => m.key.startsWith("w-")).map((m) => <MetricBlock key={m.key} m={{ ...m, label: m.label.replace("— ", "") }} cafes={cafes} />)}
          </section>
          <section className="mt-14" aria-labelledby="cmp-prac">
            <h2 id="cmp-prac" className="heavy-rule section-title mb-2 pt-4">Practical<em className="text-terracotta">ities</em></h2>
            <p className="mb-1 text-[12.5px] text-muted">Lower is marked here: cheaper, and closer to your starting point.</p>
            {metrics.filter((m) => m.key === "price" || m.key === "distance").map((m) => <MetricBlock key={m.key} m={m} cafes={cafes} />)}
          </section>
        </>
      )}
      </div>
    </div>
  );
}
