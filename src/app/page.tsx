"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import CategoryGlyph from "@/components/Glyph";
import Icon from "@/components/Icon";
import LeaderboardRow, { FeatureEntry, isTied, placeLine } from "@/components/LeaderboardRow";
import { ABBR } from "@/components/Score";
import SampleDataButton from "@/components/SampleDataButton";
import { LoadingRows } from "@/components/States";
import { useCafes } from "@/lib/cafes-context";
import { CATEGORY_META, catColor } from "@/lib/categories";
import { matchesText } from "@/lib/filters";
import { useLocation } from "@/lib/location-context";
import { buildLeaderboard, type Leaderboard, type RankedCafe, type SortKey } from "@/lib/ranking";
import { fmtScore, MIN_CATEGORIES_PROVISIONAL } from "@/lib/scoring";
import { PRIMARY_CATEGORIES, type PrimaryCategory } from "@/lib/types";

const SORTS: SortKey[] = ["overall", ...PRIMARY_CATEGORIES];

/** Category boards mix tiers; definitive entries always come first. */
function topOf(board: Leaderboard, n: number): RankedCafe[] {
  return [...board.definitive, ...board.provisional].slice(0, n);
}

/** A category's top three on the sage band. */
function Leaders({ k, title, entries }: { k: PrimaryCategory; title: string; entries: RankedCafe[] }) {
  return (
    <section aria-label={title} className="min-w-0">
      <div className="flex items-end justify-between gap-3 border-b-2 border-espresso pb-2">
        <h3 className="voice text-[30px] leading-none">{title}</h3>
        <CategoryGlyph k={k} size={40} />
      </div>
      {entries.length === 0 ? (
        <p className="mt-3 text-[15px] text-espresso">No {CATEGORY_META[k].label.toLowerCase()} scores yet.</p>
      ) : (
        <ol className="mt-1">
          {entries.map((e) => (
            <li key={e.cafe.id}>
              <Link href={`/cafe/${e.cafe.id}`} className="group flex items-baseline gap-3 border-b border-espresso/20 py-2.5">
                <span className="figure w-7 text-[20px] text-espresso">{String(e.rank).padStart(2, "0")}</span>
                <span className="min-w-0 flex-1 truncate font-serif text-[19px] font-medium group-hover:underline">{e.cafe.name}</span>
                <span className={`figure text-[26px] text-espresso ${e.tier === "provisional" ? "underline decoration-caramel-ink decoration-dotted decoration-2 underline-offset-4" : ""}`}>
                  {fmtScore(e.value)}
                </span>
              </Link>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

/** The empty front page: the table, printed and waiting. */
function BlankIssue() {
  return (
    <section className="mx-auto max-w-page px-4 pb-16 pt-8 sm:px-6 sm:pt-14" aria-labelledby="blank-title">
      <div className="grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-16">
        <div>
          <h1 id="blank-title" className="font-serif text-[52px] font-medium leading-[0.92] tracking-[-0.03em] sm:text-[84px]">
            Nothing&apos;s <span className="voice">been ranked</span> yet<span className="text-terracotta">.</span>
          </h1>
          <p className="mt-5 max-w-md text-[17px] leading-relaxed text-roast">
            This is a guide the circle writes itself: add a cafe from Google Places, score it on six measures, and the table on the right starts to fill.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Link href="/add" className="btn-primary"><Icon name="plus" size={15} /> Add the first cafe</Link>
            <SampleDataButton />
          </div>
        </div>
        <div aria-hidden="true">
          <p className="dept text-[15px] text-muted">The table, waiting</p>
          <ol className="mt-2 border-b border-espresso/20">
            {[1, 2, 3].map((n) => (
              <li key={n} className="grid grid-cols-[4.2rem_minmax(0,1fr)_3.4rem] items-center gap-4 border-t border-espresso/20 py-4">
                <span className={`figure text-[52px] ${n === 1 ? "text-olive" : "text-sage-deep"}`} style={{ fontWeight: 900 }}>{String(n).padStart(2, "0")}</span>
                <span>
                  <span className="block h-3 w-3/4 border-b-2 border-dotted border-espresso/30" />
                  <span className="mt-3 grid max-w-[16rem] grid-cols-6 gap-2">
                    {PRIMARY_CATEGORIES.map((k) => (
                      <span key={k} className="flex items-center gap-1"><CategoryGlyph k={k} size={11} /><span className="dept text-[11px] text-muted">{ABBR[k]}</span></span>
                    ))}
                  </span>
                </span>
                <span className="flex h-[3.4rem] w-[3.4rem] items-center justify-center rounded-full border-2 border-dotted border-muted/60 figure text-[22px] text-muted">—</span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

export default function RankingsPage() {
  const { scored, loading, cafes, leaderboard } = useCafes();
  const { location, radiusMi } = useLocation();
  const [sortKey, setSortKey] = useState<SortKey>("overall");
  const [q, setQ] = useState("");

  const visible = useMemo(() => scored.filter((s) => matchesText(s, q)), [scored, q]);
  const board = useMemo(() => buildLeaderboard(visible, sortKey), [visible, sortKey]);
  const coffee = useMemo(() => topOf(buildLeaderboard(scored, "coffee"), 3), [scored]);
  const work = useMemo(() => topOf(buildLeaderboard(scored, "workability"), 3), [scored]);
  const atmos = useMemo(() => topOf(buildLeaderboard(scored, "atmosphere"), 3), [scored]);
  const recent = useMemo(() => [...cafes].sort((a, b) => b.createdAt - a.createdAt).slice(0, 6), [cafes]);
  const label = sortKey === "overall" ? "Overall" : CATEGORY_META[sortKey].label;
  const feature = !q && board.definitive.length >= 4;
  const rest = feature ? board.definitive.slice(1) : board.definitive;
  // The chosen measure tints the "Ranked by" highlighter in its own ink.
  const mark = sortKey === "overall" ? "rgb(var(--sage))" : catColor(sortKey, 0.45);

  if (loading) return <div className="mx-auto max-w-page px-4 py-10 sm:px-6"><LoadingRows /></div>;
  if (cafes.length === 0) return <BlankIssue />;

  return (
    <div>
      <section aria-labelledby="board-title" className="mx-auto max-w-page px-4 pt-6 sm:px-6 sm:pt-10">
        <h1 id="board-title" className="sr-only">Rankings</h1>
        <ol aria-label={`${label} leaderboard, fully rated`} data-testid="board-definitive">
          {feature && <FeatureEntry entry={board.definitive[0]} sortKey={sortKey} tied={isTied(board.definitive, board.definitive[0])} />}

          {/* The table's head: what it's ranked by, and a search set as a printed line. */}
          <li className="list-none" aria-hidden={false}>
            <div className="grid gap-x-10 gap-y-3 border-t-[3px] border-espresso pb-3 pt-4 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-end">
              <div className="min-w-0">
                <h2 className="font-serif text-[34px] font-medium leading-none tracking-[-0.02em] sm:text-[44px]">
                  The <span className="voice">table</span>
                </h2>
                <p className="mt-1.5 text-[15px] text-roast">
                  <span className="num">{leaderboard.definitive.length}</span> fully rated · distances from {location.label} (<span className="num">{radiusMi}</span> mi)
                </p>
                <div role="tablist" aria-label="Rank by" className="rank-by -mx-4 mt-2 px-4 sm:mx-0 sm:px-0" style={{ ["--mark" as string]: mark }}>
                  <span className="dept shrink-0 self-center text-[14px] text-muted">Ranked by</span>
                  {SORTS.map((k) => (
                    <button
                      key={k}
                      role="tab"
                      aria-selected={sortKey === k}
                      onClick={() => setSortKey(k)}
                      className="rank-by-opt"
                      style={sortKey === k ? { backgroundImage: `linear-gradient(${mark}, ${mark})` } : undefined}
                    >
                      {k !== "overall" && <CategoryGlyph k={k} size={13} />}
                      {k === "overall" ? "Overall" : CATEGORY_META[k].label}
                    </button>
                  ))}
                </div>
              </div>
              <label className="relative block">
                <span className="sr-only">Search the rankings</span>
                <Icon name="search" size={18} className="pointer-events-none absolute left-0 top-1/2 -translate-y-1/2 text-olive" />
                <input className="field-line !pl-7 !text-[20px]" type="search" placeholder="Find a cafe or neighborhood…" value={q} onChange={(e) => setQ(e.target.value)} data-testid="rankings-search" />
              </label>
            </div>
          </li>

          {board.definitive.length === 0 && board.provisional.length === 0 ? (
            <li className="list-none border-t border-espresso/20 py-10">
              <p className="voice text-[26px] text-roast">{q ? `Nothing in the table matches “${q}”.` : `No cafe has a ${label.toLowerCase()} score yet.`}</p>
            </li>
          ) : board.definitive.length === 0 ? (
            <li className="list-none border-t border-espresso/20 py-6 text-[16px] text-roast">
              No cafe is fully rated yet. A definitive rank needs all six measures, including every workability detail.
            </li>
          ) : (
            rest.map((e) => <LeaderboardRow key={e.cafe.id} entry={e} sortKey={sortKey} tied={isTied(board.definitive, e)} />)
          )}
        </ol>
        <div className="border-t border-espresso/20" />

        {board.provisional.length > 0 && (
          <div className="relative mt-12 bg-caramel-wash/70 px-4 pb-4 pt-6 sm:-mx-6 sm:px-6">
            <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-1">
              <h3 className="font-serif text-[30px] font-medium leading-none sm:text-[36px]">
                Still <span className="voice">being argued over</span>
              </h3>
              <p className="max-w-md text-[15px] text-roast">
                {sortKey === "overall"
                  ? `Rated on at least ${MIN_CATEGORIES_PROVISIONAL} of the six measures, but not all. Ranked apart until the circle finishes.`
                  : "Workability rests on fewer than all six details. Ranked apart until it's complete."}
              </p>
            </div>
            <ol aria-label={`${label} leaderboard, provisional`} data-testid="board-provisional" className="mt-4 [&>li:first-child]:border-t-espresso/40">
              {board.provisional.map((e) => <LeaderboardRow key={e.cafe.id} entry={e} sortKey={sortKey} tied={isTied(board.provisional, e)} />)}
            </ol>
          </div>
        )}

        {board.unranked.length > 0 && (
          <p className="mt-6 text-[16px] text-roast" data-testid="unranked-note">
            <span className="voice text-[18px] text-espresso">Waiting for enough ratings{sortKey === "overall" ? "" : ` on ${label.toLowerCase()}`}:</span>{" "}
            {board.unranked.slice(0, 6).map((s, i) => (
              <span key={s.cafe.id}>
                {i > 0 && ", "}
                <Link className="link" href={`/cafe/${s.cafe.id}`}>{s.cafe.name}</Link>
              </span>
            ))}
            {board.unranked.length > 6 && ` and ${board.unranked.length - 6} more`}.
          </p>
        )}
      </section>

      {/* ---------- The leaders: a full sage band with the category marks ---------- */}
      <section className="relative mt-16 overflow-hidden bg-sage" aria-labelledby="leaders-title">
        <div className="halftone pointer-events-none absolute -left-16 top-0 h-full w-1/3 opacity-40 [mask-image:linear-gradient(90deg,black,transparent)]" aria-hidden="true" />
        <div className="relative mx-auto max-w-page px-4 py-12 sm:px-6 sm:py-16">
          <h2 id="leaders-title" className="max-w-3xl font-serif text-[40px] font-medium leading-[0.95] tracking-[-0.025em] sm:text-[64px]">
            For the cup, <span className="voice">the laptop,</span> the long afternoon<span className="text-terracotta-ink">.</span>
          </h2>
          <div className="mt-10 grid gap-10 md:grid-cols-3">
            <Leaders k="coffee" title="For the cup" entries={coffee} />
            <Leaders k="workability" title="For the laptop" entries={work} />
            <Leaders k="atmosphere" title="For the room" entries={atmos} />
          </div>
        </div>
      </section>

      {/* ---------- Recent additions: an index, not a gallery of placeholders ---------- */}
      <section aria-labelledby="recent-title" className="mx-auto grid max-w-page gap-8 px-4 py-14 sm:px-6 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:gap-16">
        <div>
          <h2 id="recent-title" className="font-serif text-[36px] font-medium leading-[0.95] tracking-[-0.02em] sm:text-[48px]">
            New <span className="voice">in the guide</span>
          </h2>
          <p className="mt-3 max-w-xs text-[16px] text-roast">The latest cafes the circle has added, rated or not.</p>
          <Link href="/discover" className="link mt-4 inline-block text-[16px]">Browse every cafe</Link>
        </div>
        <ol className="border-b border-espresso/20">
          {recent.map((c) => (
            <li key={c.id}>
              <Link href={`/cafe/${c.id}`} className="group grid grid-cols-[4.5rem_minmax(0,1fr)_auto] items-baseline gap-4 border-t border-espresso/20 py-3">
                <span className="dept text-[14px] text-muted">{new Date(c.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</span>
                <span className="min-w-0">
                  <span className="font-serif text-[22px] font-medium leading-tight group-hover:text-olive">{c.name}</span>
                  <span className="ml-2 text-[15px] text-muted">{c.neighborhood || placeLine(c)}</span>
                </span>
                <Icon name="chevronRight" size={16} className="text-muted group-hover:text-olive" />
              </Link>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
