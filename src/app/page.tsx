"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import LeaderboardRow from "@/components/LeaderboardRow";
import MiniList from "@/components/MiniList";
import Icon from "@/components/Icon";
import SampleDataButton from "@/components/SampleDataButton";
import { EmptyState, LoadingRows } from "@/components/States";
import { BRAND } from "@/lib/brand";
import { useCafes } from "@/lib/cafes-context";
import { CATEGORY_META } from "@/lib/categories";
import { matchesText } from "@/lib/filters";
import { useLocation } from "@/lib/location-context";
import { buildLeaderboard, type RankedCafe, type SortKey } from "@/lib/ranking";
import { MIN_CATEGORIES_PROVISIONAL } from "@/lib/scoring";
import { PRIMARY_CATEGORIES } from "@/lib/types";

const SORTS: SortKey[] = ["overall", ...PRIMARY_CATEGORIES];

/** Category boards mix tiers; definitive entries always come first. */
function topOf(board: ReturnType<typeof buildLeaderboard>, n: number): RankedCafe[] {
  return [...board.definitive, ...board.provisional].slice(0, n);
}

export default function RankingsPage() {
  const { scored, loading, cafes } = useCafes();
  const { location, radiusMi } = useLocation();
  const [sortKey, setSortKey] = useState<SortKey>("overall");
  const [q, setQ] = useState("");

  const visible = useMemo(() => scored.filter((s) => matchesText(s, q)), [scored, q]);
  const board = useMemo(() => buildLeaderboard(visible, sortKey), [visible, sortKey]);
  const coffee = useMemo(() => topOf(buildLeaderboard(scored, "coffee"), 3), [scored]);
  const work = useMemo(() => topOf(buildLeaderboard(scored, "workability"), 3), [scored]);
  const atmos = useMemo(() => topOf(buildLeaderboard(scored, "atmosphere"), 3), [scored]);
  const recent = useMemo(() => [...cafes].sort((a, b) => b.createdAt - a.createdAt).slice(0, 4), [cafes]);
  const label = sortKey === "overall" ? "Overall" : CATEGORY_META[sortKey].label;
  const today = new Date().toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });

  return (
    <div className="mx-auto max-w-page px-4 sm:px-6">
      {/* Masthead */}
      <section className="border-b border-espresso/80 pb-6 pt-8 sm:pt-12">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-line pb-2">
          <p className="label">The Leaderboard</p>
          <p className="label num">{today}</p>
        </div>
        <div className="mt-6 grid gap-6 lg:grid-cols-[1.4fr_1fr] lg:items-end">
          <div>
            <h1 className="font-serif text-[40px] leading-[1.05] tracking-tight sm:text-[56px]">
              The best corners in town, <em className="font-normal italic text-sage-ink">ranked.</em>
            </h1>
            <p className="mt-3 max-w-xl text-[15px] text-roast">
              Every cafe scored on six equal measures — coffee, food, atmosphere, service, value and workability.
              {" "}{BRAND.tagline}
            </p>
          </div>
          <div className="space-y-3">
            <label className="relative block">
              <span className="sr-only">Search the rankings</span>
              <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
              <input
                className="input !py-2.5 !pl-9"
                placeholder="Search cafes, neighborhoods, characteristics"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                data-testid="rankings-search"
              />
            </label>
            <p className="text-[13px] text-muted">
              <Icon name="pin" size={14} className="mr-1 inline -mt-0.5 text-sage-ink" />
              Distances from <span className="font-medium text-espresso">{location.label}</span> · {radiusMi} mi radius ·{" "}
              <Link href="/nearby" className="link">Open map</Link>
            </p>
          </div>
        </div>
      </section>

      {loading ? (
        <div className="py-8"><LoadingRows /></div>
      ) : cafes.length === 0 ? (
        <div className="py-12">
          <EmptyState
            title="The journal is empty"
            action={
              <div className="flex flex-wrap justify-center gap-2">
                <Link href="/add" className="btn-primary"><Icon name="plus" size={14} /> Add your first cafe</Link>
                <SampleDataButton />
              </div>
            }
          >
            Add a cafe from Google Places, rate it on six categories, and {BRAND.name} will start ranking.
          </EmptyState>
        </div>
      ) : (
        <div className="grid gap-12 py-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
          {/* Main leaderboard */}
          <section aria-labelledby="board-title">
            <div className="mb-2 flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="label">Ranked by</p>
                <h2 id="board-title" className="font-serif text-3xl">{label} leaderboard</h2>
              </div>
            </div>
            <div role="tablist" aria-label="Sort leaderboard by" className="-mx-1 mb-2 flex gap-1 overflow-x-auto border-b border-line pb-px">
              {SORTS.map((k) => (
                <button
                  key={k}
                  role="tab"
                  aria-selected={sortKey === k}
                  onClick={() => setSortKey(k)}
                  className={`relative whitespace-nowrap px-2.5 py-2 text-[13px] ${sortKey === k ? "font-semibold text-espresso" : "text-roast hover:text-espresso"}`}
                >
                  {k === "overall" ? "Overall" : CATEGORY_META[k].label}
                  {sortKey === k && <span className="absolute inset-x-2 -bottom-px h-[2px] bg-sage-ink" />}
                </button>
              ))}
            </div>

            {board.definitive.length === 0 && board.provisional.length === 0 ? (
              <p className="py-10 text-center text-sm text-muted">
                {q ? `No ranked cafes match “${q}”.` : `No cafes have a ${label.toLowerCase()} score yet.`}
              </p>
            ) : (
              <>
                {board.definitive.length > 0 ? (
                  <ol aria-label={`${label} leaderboard — fully rated`} data-testid="board-definitive">
                    {board.definitive.map((e, i) => (
                      <LeaderboardRow key={e.cafe.id} entry={e} sortKey={sortKey} featured={i === 0 && !q} />
                    ))}
                  </ol>
                ) : (
                  <p className="py-6 text-sm text-muted">
                    No cafe is fully rated yet — a definitive rank needs all six categories, including every workability detail.
                  </p>
                )}

                {board.provisional.length > 0 && (
                  <div className="mt-10">
                    <div className="mb-1 flex items-baseline justify-between gap-3 border-b border-clay/40 pb-2">
                      <h3 className="font-serif text-xl">Provisional standings</h3>
                      <span className="label !text-clay">Incomplete data</span>
                    </div>
                    <p className="mb-2 text-[13px] text-muted">
                      {sortKey === "overall"
                        ? `Rated in at least ${MIN_CATEGORIES_PROVISIONAL} of 6 categories, but not all. Ranked separately until complete.`
                        : "Workability scores based on fewer than all six details. Ranked separately until complete."}
                    </p>
                    <ol aria-label={`${label} leaderboard — provisional`} data-testid="board-provisional">
                      {board.provisional.map((e) => (
                        <LeaderboardRow key={e.cafe.id} entry={e} sortKey={sortKey} />
                      ))}
                    </ol>
                  </div>
                )}
              </>
            )}

            {board.unranked.length > 0 && (
              <p className="mt-6 text-[13px] text-muted" data-testid="unranked-note">
                {board.unranked.length} {board.unranked.length === 1 ? "cafe is" : "cafes are"} awaiting enough ratings to rank
                {sortKey === "overall" ? "" : ` on ${label.toLowerCase()}`}:{" "}
                {board.unranked.slice(0, 6).map((s, i) => (
                  <span key={s.cafe.id}>
                    {i > 0 && ", "}
                    <Link className="link" href={`/cafe/${s.cafe.id}`}>{s.cafe.name}</Link>
                  </span>
                ))}
                {board.unranked.length > 6 && "…"}
              </p>
            )}
          </section>

          {/* Editorial side columns */}
          <aside className="space-y-10">
            <MiniList kicker="For the cup" title="Top-rated coffee" entries={coffee} emptyText="No coffee scores yet." />
            <MiniList kicker="Bring a laptop" title="Best workability" entries={work} emptyText="No workability scores yet." />
            <MiniList kicker="Stay a while" title="Best atmosphere" entries={atmos} emptyText="No atmosphere scores yet." />
            <section aria-label="Recently added">
              <p className="label">New in the journal</p>
              <h2 className="mb-3 font-serif text-2xl">Recently added</h2>
              <ul className="divide-y divide-line border-y border-line">
                {recent.map((c) => (
                  <li key={c.id}>
                    <Link href={`/cafe/${c.id}`} className="flex items-baseline justify-between gap-3 py-2.5 hover:bg-paper">
                      <span className="truncate text-[14px] font-medium">{c.name}</span>
                      <span className="num shrink-0 text-[12px] text-muted">
                        {new Date(c.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          </aside>
        </div>
      )}
    </div>
  );
}
