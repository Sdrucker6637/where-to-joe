"use client";

import Link from "next/link";
import type { RankedCafe } from "@/lib/ranking";
import { fmtScore } from "@/lib/scoring";
import CafeImage from "./CafeImage";
import { placeLine } from "./LeaderboardRow";

/** Compact editorial list for homepage side columns ("Best workability"…). */
export default function MiniList({ title, kicker, entries, emptyText, href }: { title: string; kicker: string; entries: RankedCafe[]; emptyText: string; href?: string }) {
  return (
    <section aria-label={title}>
      <p className="label">{kicker}</p>
      <h2 className="mb-3 font-serif text-2xl">{title}</h2>
      {entries.length === 0 ? (
        <p className="text-sm text-muted">{emptyText}</p>
      ) : (
        <ol className="divide-y divide-line border-y border-line">
          {entries.map((e) => (
            <li key={e.cafe.id}>
              <Link href={`/cafe/${e.cafe.id}`} className="flex items-center gap-3 py-2.5 hover:bg-paper">
                <span className="num w-5 text-center font-serif text-lg text-muted">{e.rank}</span>
                <CafeImage cafe={e.cafe} width={120} className="h-10 w-12 shrink-0" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[14px] font-medium">{e.cafe.name}</span>
                  <span className="block truncate text-[12px] text-muted">{placeLine(e.cafe)}</span>
                </span>
                <span className={`num font-serif text-lg ${e.tier === "provisional" ? "text-clay" : ""}`} title={e.tier === "provisional" ? "Provisional — incomplete data" : undefined}>
                  {fmtScore(e.value)}
                  {e.tier === "provisional" && <span className="text-[12px]">*</span>}
                </span>
              </Link>
            </li>
          ))}
        </ol>
      )}
      {href && entries.length > 0 && (
        <Link href={href} className="link mt-2 inline-block text-[13px]">See full ranking</Link>
      )}
    </section>
  );
}
