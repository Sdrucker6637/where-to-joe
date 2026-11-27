"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import CafeImage from "@/components/CafeImage";
import Icon from "@/components/Icon";
import LeaderboardRow, { FeatureEntry, RunnerUpEntry, placeLine } from "@/components/LeaderboardRow";
import { CategoryDot } from "@/components/Score";
import SampleDataButton from "@/components/SampleDataButton";
import { EmptyState, LoadingRows } from "@/components/States";
import { BRAND } from "@/lib/brand";
import { useCafes } from "@/lib/cafes-context";
import { CATEGORY_COLOR, CATEGORY_META, CATEGORY_ON_DARK_TEXT, catColor } from "@/lib/categories";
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

/** A shortlist column: the category champion presented large, then 2–3. */
function Shortlist({ k, kicker, title, entries }: { k: PrimaryCategory; kicker: string; title: string; entries: RankedCafe[] }) {
  const dark = CATEGORY_ON_DARK_TEXT[k];
  const [first, ...rest] = entries;
  return (
    <section aria-label={title} className="flex flex-col border-2 border-espresso bg-paper">
      <div className={`grain px-5 pb-4 pt-4 ${dark ? "text-cream" : "text-espresso"}`} style={{ background: catColor(k) }}>
        <p className="text-[11px] font-bold uppercase tracking-label opacity-85">{kicker}</p>
        <h3 className={`font-serif text-[38px] leading-[0.95] ${dark ? "!text-cream" : ""}`}>{title}</h3>
      </div>
      {!first ? (
        <p className="p-5 text-sm text-muted">No {CATEGORY_META[k].label.toLowerCase()} scores yet.</p>
      ) : (
        <>
          <Link href={`/cafe/${first.cafe.id}`} className="group grid grid-cols-[1fr_auto] items-end gap-3 border-b-2 border-espresso/10 p-5 hover:bg-crema">
            <div className="min-w-0">
              <CafeImage cafe={first.cafe} width={420} avoid={CATEGORY_COLOR[k]} className="mb-3 aspect-[16/9] w-full" />
              <p className="truncate font-serif text-[28px] leading-none">{first.cafe.name}</p>
              <p className="truncate text-[12.5px] text-muted">{placeLine(first.cafe)}</p>
            </div>
            <span className={`numeral text-[56px] ${first.tier === "provisional" ? "text-clay" : ""}`} style={first.tier === "provisional" ? undefined : { color: k === "food" || k === "service" || k === "value" ? "rgb(var(--espresso))" : catColor(k) }}>
              {fmtScore(first.value)}
              {first.tier === "provisional" && <span className="text-[20px]" title="Provisional — incomplete data">*</span>}
            </span>
          </Link>
          <ol className="flex-1 px-5 py-2">
            {rest.map((e) => (
              <li key={e.cafe.id}>
                <Link href={`/cafe/${e.cafe.id}`} className="flex items-baseline gap-3 py-1.5 hover:text-terracotta-ink">
                  <span className="numeral w-6 text-[24px] text-muted">{e.rank}</span>
                  <span className="min-w-0 flex-1 truncate text-[15px] font-semibold">{e.cafe.name}</span>
                  <span className={`numeral text-[24px] ${e.tier === "provisional" ? "text-clay" : ""}`}>
                    {fmtScore(e.value)}
                    {e.tier === "provisional" && <span className="text-[14px]">*</span>}
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </>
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
  const recent = useMemo(() => [...cafes].sort((a, b) => b.createdAt - a.createdAt).slice(0, 4), [cafes]);
  const label = sortKey === "overall" ? "Overall" : CATEGORY_META[sortKey].label;
  const today = new Date().toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
  const podium = !q && board.definitive.length >= 3;
  const top = leaderboard.definitive[0];

  return (
    <div>
      {/* ---------- Masthead ---------- */}
      <section className="mx-auto max-w-page px-4 pb-10 pt-8 sm:px-6 sm:pt-12">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b-2 border-espresso pb-2">
          <p className="kicker">The Leaderboard</p>
          <p className="label num">{today}</p>
        </div>
        <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] lg:items-end">
          <div>
            <h1 className="font-serif text-[64px] leading-[0.88] tracking-[-0.025em] sm:text-display-lg lg:text-display-xl">
              The best corners in town, <em className="text-terracotta">ranked.</em>
            </h1>
            <p className="mt-5 max-w-xl text-[17px] leading-relaxed text-roast">
              Every cafe scored on six equal measures — <b className="font-semibold text-cat-coffee">coffee</b>, <b className="font-semibold text-[rgb(150_104_14)]">food</b>,{" "}
              <b className="font-semibold text-terracotta-ink">atmosphere</b>, <b className="font-semibold text-[rgb(78_108_62)]">service</b>,{" "}
              <b className="font-semibold text-[rgb(140_92_40)]">value</b> and <b className="font-semibold text-forest">workability</b>.
            </p>
          </div>
          <aside className="grain bg-espresso p-6 text-cream" aria-label="The journal at a glance">
            <p className="text-[11px] font-bold uppercase tracking-label text-ochre">This week in the journal</p>
            <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-5">
              <div><dt className="text-[12px] text-cream/70">Cafes logged</dt><dd className="numeral text-[56px]">{cafes.length}</dd></div>
              <div><dt className="text-[12px] text-cream/70">Fully rated</dt><dd className="numeral text-[56px] text-ochre">{leaderboard.definitive.length}</dd></div>
              <div className="col-span-2 border-t border-cream/20 pt-4">
                <dt className="text-[12px] text-cream/70">Top of the table</dt>
                <dd className="flex items-baseline justify-between gap-3">
                  {top ? (
                    <>
                      <Link href={`/cafe/${top.cafe.id}`} className="truncate font-serif text-[30px] leading-none hover:text-ochre">{top.cafe.name}</Link>
                      <span className="numeral text-[40px] text-ochre">{fmtScore(top.value)}</span>
                    </>
                  ) : (
                    <span className="font-serif text-[24px] italic text-cream/70">Still being decided</span>
                  )}
                </dd>
              </div>
            </dl>
          </aside>
        </div>
        <div className="mt-8 grid gap-3 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
          <label className="relative block">
            <span className="sr-only">Search the rankings</span>
            <Icon name="search" size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-terracotta" />
            <input
              className="input !rounded-full !border-2 !border-espresso !py-3 !pl-11 text-[15px]"
              placeholder="Search cafes, neighborhoods, characteristics"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              data-testid="rankings-search"
            />
          </label>
          <p className="text-[13.5px] text-roast">
            <Icon name="pin" size={15} className="-mt-0.5 mr-1 inline text-terracotta" />
            Distances from <b className="font-semibold text-espresso">{location.label}</b> · {radiusMi} mi ·{" "}
            <Link href="/nearby" className="link">Open the map</Link>
          </p>
        </div>
      </section>

      {loading ? (
        <div className="mx-auto max-w-page px-4 py-8 sm:px-6"><LoadingRows /></div>
      ) : cafes.length === 0 ? (
        <div className="mx-auto max-w-page px-4 pb-16 sm:px-6">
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
        <>
          {/* ---------- Leaderboard ---------- */}
          <section aria-labelledby="board-title" className="mx-auto max-w-page px-4 pb-16 sm:px-6">
            <div className="heavy-rule flex flex-wrap items-end justify-between gap-4 pt-5">
              <h2 id="board-title" className="section-title">
                {label} <em className="text-terracotta">leaderboard</em>
              </h2>
              <div className="max-w-sm text-[12.5px] text-muted">
                <p>Definitive ranks need all six categories and every workability detail rated.</p>
                <p className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1" aria-hidden="true">
                  {PRIMARY_CATEGORIES.map((k) => (
                    <span key={k} className="inline-flex items-center gap-1 font-semibold text-roast"><CategoryDot k={k} size={8} />{CATEGORY_META[k].label}</span>
                  ))}
                </p>
              </div>
            </div>
            <div role="tablist" aria-label="Sort leaderboard by" className="-mx-1 mb-6 mt-5 flex gap-2 overflow-x-auto px-1 pb-1">
              {SORTS.map((k) => {
                const on = sortKey === k;
                const bg = k === "overall" ? "rgb(var(--espresso))" : catColor(k);
                const darkText = k !== "overall" && !CATEGORY_ON_DARK_TEXT[k];
                return (
                  <button
                    key={k}
                    role="tab"
                    aria-selected={on}
                    onClick={() => setSortKey(k)}
                    className={`inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full border-2 px-4 py-1.5 text-[13.5px] font-semibold transition-colors ${
                      on ? (darkText ? "text-espresso" : "text-cream") : "border-espresso/15 bg-paper text-roast hover:border-espresso"
                    }`}
                    style={on ? { background: bg, borderColor: bg } : undefined}
                  >
                    {k !== "overall" && !on && <CategoryDot k={k} />}
                    {k === "overall" ? "Overall" : CATEGORY_META[k].label}
                  </button>
                );
              })}
            </div>

            {board.definitive.length === 0 && board.provisional.length === 0 ? (
              <p className="bg-crema py-12 text-center text-[15px] text-roast">
                {q ? `No ranked cafes match “${q}”.` : `No cafes have a ${label.toLowerCase()} score yet.`}
              </p>
            ) : (
              <>
                {board.definitive.length > 0 ? (
                  <ol aria-label={`${label} leaderboard — fully rated`} data-testid="board-definitive" className="space-y-0">
                    {podium ? (
                      <>
                        <FeatureEntry entry={board.definitive[0]} sortKey={sortKey} />
                        <li className="list-none">
                          <ol className="mb-6 mt-5 grid gap-5 md:grid-cols-2">
                            <RunnerUpEntry entry={board.definitive[1]} sortKey={sortKey} tone="forest" />
                            <RunnerUpEntry entry={board.definitive[2]} sortKey={sortKey} tone="ochre" />
                          </ol>
                        </li>
                        {board.definitive.slice(3).map((e) => <LeaderboardRow key={e.cafe.id} entry={e} sortKey={sortKey} />)}
                      </>
                    ) : (
                      board.definitive.map((e) => <LeaderboardRow key={e.cafe.id} entry={e} sortKey={sortKey} />)
                    )}
                  </ol>
                ) : (
                  <p className="bg-crema px-5 py-6 text-[15px] text-roast">
                    No cafe is fully rated yet — a definitive rank needs all six categories, including every workability detail.
                  </p>
                )}

                {board.provisional.length > 0 && (
                  <div className="mt-10 border-2 border-dashed border-clay/60 bg-ochre-wash/60 px-4 pb-2 pt-5 sm:px-6">
                    <div className="flex flex-wrap items-baseline justify-between gap-3">
                      <h3 className="font-serif text-[36px] leading-none">Provisional <em>standings</em></h3>
                      <span className="rounded-full bg-ochre px-3 py-1 text-[11px] font-bold uppercase tracking-label text-espresso">Incomplete data</span>
                    </div>
                    <p className="mb-2 mt-1 text-[13.5px] text-roast">
                      {sortKey === "overall"
                        ? `Rated in at least ${MIN_CATEGORIES_PROVISIONAL} of 6 categories, but not all. Ranked separately until complete.`
                        : "Workability scores based on fewer than all six details. Ranked separately until complete."}
                    </p>
                    <ol aria-label={`${label} leaderboard — provisional`} data-testid="board-provisional">
                      {board.provisional.map((e) => <LeaderboardRow key={e.cafe.id} entry={e} sortKey={sortKey} />)}
                    </ol>
                  </div>
                )}
              </>
            )}

            {board.unranked.length > 0 && (
              <p className="mt-6 text-[13.5px] text-muted" data-testid="unranked-note">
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

          {/* ---------- Shortlists band ---------- */}
          <section className="grain border-y-2 border-espresso bg-tan" aria-labelledby="shortlists-title">
            <div className="mx-auto max-w-page px-4 py-14 sm:px-6">
              <div className="mb-8 grid gap-3 md:grid-cols-[1fr_minmax(0,28rem)] md:items-end">
                <h2 id="shortlists-title" className="font-serif text-[56px] leading-[0.9] sm:text-display-md">
                  The <em className="text-terracotta-ink">shortlists</em>
                </h2>
                <p className="text-[15px] text-roast">Category champions for every kind of visit — the cup, the laptop, the long afternoon.</p>
              </div>
              <div className="grid gap-5 md:grid-cols-3">
                <Shortlist k="coffee" kicker="For the cup" title="Top-rated coffee" entries={coffee} />
                <Shortlist k="workability" kicker="Bring a laptop" title="Best workability" entries={work} />
                <Shortlist k="atmosphere" kicker="Stay a while" title="Best atmosphere" entries={atmos} />
              </div>
            </div>
          </section>

          {/* ---------- Recently added band ---------- */}
          <section className="grain bg-forest text-cream" aria-labelledby="recent-title">
            <div className="mx-auto max-w-page px-4 py-14 sm:px-6">
              <div className="mb-8 flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="text-[11.5px] font-bold uppercase tracking-label text-ochre">New in the journal</p>
                  <h2 id="recent-title" className="font-serif text-[56px] leading-[0.9] !text-cream sm:text-display-md">
                    Recently <em>added</em>
                  </h2>
                </div>
                <Link href="/discover" className="btn btn-sm border-cream/60 text-cream hover:bg-cream hover:text-forest">Browse all cafes →</Link>
              </div>
              <ul className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                {recent.map((c, i) => (
                  <li key={c.id} className={i % 2 === 1 ? "lg:mt-8" : ""}>
                    <Link href={`/cafe/${c.id}`} className="group block">
                      <div className="relative overflow-hidden">
                        <CafeImage cafe={c} width={420} avoid="--forest" className="aspect-[4/5] w-full transition-transform duration-500 group-hover:scale-[1.03]" />
                        <span className="num absolute left-0 top-0 bg-ochre px-2 py-1 text-[11px] font-bold uppercase tracking-label text-espresso">
                          {new Date(c.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                        </span>
                      </div>
                      <p className="mt-3 font-serif text-[26px] leading-none group-hover:text-ochre">{c.name}</p>
                      <p className="mt-1 text-[12.5px] text-cream/70">{placeLine(c)}</p>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
