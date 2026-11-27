"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import CafeImage from "@/components/CafeImage";
import Icon from "@/components/Icon";
import LeaderboardRow, { FeatureEntry, isTied, placeLine } from "@/components/LeaderboardRow";
import { CategoryDot } from "@/components/Score";
import SampleDataButton from "@/components/SampleDataButton";
import { EmptyState, LoadingRows } from "@/components/States";
import { BRAND } from "@/lib/brand";
import { useCafes } from "@/lib/cafes-context";
import { CATEGORY_META } from "@/lib/categories";
import { matchesText } from "@/lib/filters";
import { useLocation } from "@/lib/location-context";
import { buildLeaderboard, type Leaderboard, type RankedCafe, type SortKey } from "@/lib/ranking";
import { fmtScore, MIN_CATEGORIES_PROVISIONAL } from "@/lib/scoring";
import { PRIMARY_CATEGORIES, type PrimaryCategory } from "@/lib/types";
import { useMedia } from "@/lib/useMedia";

const SORTS: SortKey[] = ["overall", ...PRIMARY_CATEGORIES];

/** Category boards mix tiers; definitive entries always come first. */
function topOf(board: Leaderboard, n: number): RankedCafe[] {
  return [...board.definitive, ...board.provisional].slice(0, n);
}

/** A category's top three, set as a short ranked column. */
function Leaders({ k, title, entries }: { k: PrimaryCategory; title: string; entries: RankedCafe[] }) {
  return (
    <section aria-label={title} className="min-w-0">
      <h3 className="flex items-center gap-2 font-serif text-[22px] leading-tight">
        <CategoryDot k={k} size={12} /> {title}
      </h3>
      {entries.length === 0 ? (
        <p className="mt-3 text-[15px] text-muted">No {CATEGORY_META[k].label.toLowerCase()} scores yet.</p>
      ) : (
        <ol className="mt-3">
          {entries.map((e, i) => (
            <li key={e.cafe.id}>
              <Link href={`/cafe/${e.cafe.id}`} className="group flex items-center gap-3 border-t border-sage-deep/25 py-2.5">
                <span className="w-5 font-serif text-[18px] text-muted">{e.rank}</span>
                <span className={`min-w-0 flex-1 truncate group-hover:text-olive ${i === 0 ? "font-serif text-[19px]" : "text-[16px] font-medium"}`}>{e.cafe.name}</span>
                <span className={`figure text-[22px] ${e.tier === "provisional" ? "text-caramel-ink underline decoration-caramel decoration-dotted decoration-2 underline-offset-4" : ""}`}>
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
  const wide = useMedia("(min-width: 768px)");
  const feature = wide && !q && board.definitive.length >= 4;
  const rest = feature ? board.definitive.slice(1) : board.definitive;

  return (
    <div>
      {/* ---------- Heading: the guide's title page, kept to a few lines ---------- */}
      <section className="mx-auto max-w-page px-4 pt-6 sm:px-6 sm:pt-10">
        <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] md:items-end">
          <div>
            <h1 className="font-serif text-[36px] leading-none sm:text-display">Rankings</h1>
            <p className="mt-2 text-[16px] text-roast" data-testid="rankings-summary">
              <span className="num font-semibold text-espresso">{cafes.length}</span> cafes in the guide,{" "}
              <span className="num font-semibold text-espresso">{leaderboard.definitive.length}</span> fully rated. Distances from{" "}
              <b className="font-semibold text-espresso">{location.label}</b> <span className="num">({radiusMi} mi)</span>.
            </p>
          </div>
          <label className="relative block">
            <span className="sr-only">Search the rankings</span>
            <Icon name="search" size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-olive" />
            <input
              className="input !pl-10"
              type="search"
              placeholder="Name, neighborhood or trait"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              data-testid="rankings-search"
            />
          </label>
        </div>
      </section>

      {loading ? (
        <div className="mx-auto max-w-page px-4 py-8 sm:px-6"><LoadingRows /></div>
      ) : cafes.length === 0 ? (
        <div className="mx-auto max-w-page px-4 py-10 sm:px-6">
          <EmptyState
            title="The guide is empty"
            action={
              <div className="flex flex-wrap justify-center gap-2">
                <Link href="/add" className="btn-primary"><Icon name="plus" size={15} /> Add your first cafe</Link>
                <SampleDataButton />
              </div>
            }
          >
            Add a cafe from Google Places, rate it on six categories, and {BRAND.name} will start ranking.
          </EmptyState>
        </div>
      ) : (
        <>
          {/* ---------- The leaderboard: index tabs over a sage field ---------- */}
          <section aria-labelledby="board-title" className="mx-auto max-w-page px-4 pb-14 pt-5 sm:px-6 sm:pt-8">
            <h2 id="board-title" className="sr-only">{label} leaderboard</h2>
            <div role="tablist" aria-label="Rank by" className="index-tabs -mx-4 px-4 sm:mx-0 sm:px-0">
              {SORTS.map((k) => (
                <button key={k} role="tab" aria-selected={sortKey === k} onClick={() => setSortKey(k)} className="index-tab">
                  {k !== "overall" && <CategoryDot k={k} />}
                  {k === "overall" ? "Overall" : CATEGORY_META[k].label}
                </button>
              ))}
            </div>
            <div className="-mx-4 border-y border-sage-deep/40 bg-sage-wash px-3 sm:mx-0 sm:border sm:px-5">
              {board.definitive.length === 0 && board.provisional.length === 0 ? (
                <p className="py-10 text-center text-[16px] text-roast">
                  {q ? `No ranked cafes match “${q}”.` : `No cafes have a ${label.toLowerCase()} score yet.`}
                </p>
              ) : (
                <>
                  <div className="hidden grid-cols-[2.6rem_5rem_minmax(0,1fr)_17.5rem_4.75rem] gap-x-4 border-b border-sage-deep/40 py-2.5 pr-2 lg:grid" aria-hidden="true">
                    <span />
                    <span />
                    <span className="label">Cafe</span>
                    <span className="label">The six measures</span>
                    <span className="label text-right">{label}</span>
                  </div>
                  {board.definitive.length > 0 ? (
                    <ol aria-label={`${label} leaderboard, fully rated`} data-testid="board-definitive">
                      {/* Wide screens give No. 1 a feature; phones keep it a row so the list starts at once. */}
                      {feature && <FeatureEntry entry={board.definitive[0]} sortKey={sortKey} tied={isTied(board.definitive, board.definitive[0])} />}
                      {rest.map((e) => <LeaderboardRow key={e.cafe.id} entry={e} sortKey={sortKey} tied={isTied(board.definitive, e)} />)}
                    </ol>
                  ) : (
                    <p className="py-6 text-[16px] text-roast">
                      No cafe is fully rated yet. A definitive rank needs all six categories, including every workability detail.
                    </p>
                  )}
                </>
              )}
            </div>

            {board.provisional.length > 0 && (
              <div className="mt-8">
                <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                  <h3 className="font-serif text-[26px] leading-tight">Provisional standings</h3>
                  <p className="max-w-lg text-[15px] text-roast">
                    {sortKey === "overall"
                      ? `Rated in at least ${MIN_CATEGORIES_PROVISIONAL} of 6 categories, but not all. Ranked apart until complete.`
                      : "Workability based on fewer than all six details. Ranked apart until complete."}
                  </p>
                </div>
                <ol aria-label={`${label} leaderboard, provisional`} data-testid="board-provisional" className="-mx-4 mt-3 border-y border-dashed border-caramel-ink/50 bg-caramel-wash/50 px-3 sm:mx-0 sm:border sm:px-5">
                  {board.provisional.map((e) => <LeaderboardRow key={e.cafe.id} entry={e} sortKey={sortKey} tied={isTied(board.provisional, e)} />)}
                </ol>
              </div>
            )}

            {board.unranked.length > 0 && (
              <p className="mt-6 text-[15px] text-roast" data-testid="unranked-note">
                Waiting for enough ratings{sortKey === "overall" ? "" : ` on ${label.toLowerCase()}`}:{" "}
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

          {/* ---------- Category leaders: three short columns on the olive spine ---------- */}
          <section className="bg-sage" aria-labelledby="leaders-title">
            <div className="mx-auto max-w-page px-4 py-10 sm:px-6 sm:py-14">
              <h2 id="leaders-title" className="max-w-xl font-serif text-[30px] leading-[1.05] sm:text-[40px]">For the cup, the laptop, the long afternoon</h2>
              <div className="mt-8 grid gap-8 md:grid-cols-3 md:gap-10">
                <Leaders k="coffee" title="Best coffee" entries={coffee} />
                <Leaders k="workability" title="Best for working" entries={work} />
                <Leaders k="atmosphere" title="Best rooms" entries={atmos} />
              </div>
            </div>
          </section>

          {/* ---------- Recently added: a shelf strip ---------- */}
          <section aria-labelledby="recent-title" className="mx-auto max-w-page px-4 py-10 sm:px-6 sm:py-14">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <h2 id="recent-title" className="section-title">New in the guide</h2>
              <Link href="/discover" className="link text-[15px]">Browse every cafe</Link>
            </div>
            <ul className="-mx-4 mt-5 flex snap-x gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0 lg:grid-cols-6">
              {recent.map((c) => (
                <li key={c.id} className="w-40 shrink-0 snap-start sm:w-auto">
                  <Link href={`/cafe/${c.id}`} className="group block">
                    <CafeImage cafe={c} width={360} className="aspect-[4/5] w-full" />
                    <p className="mt-2 font-serif text-[17px] leading-tight group-hover:text-olive">{c.name}</p>
                    <p className="mt-0.5 text-[13px] text-muted">
                      {c.neighborhood || placeLine(c)} · <span className="num">{new Date(c.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</span>
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
    </div>
  );
}
