"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { BRAND } from "@/lib/brand";
import { useCafes } from "@/lib/cafes-context";
import { useCompare } from "@/lib/compare-context";
import Icon, { type IconName } from "./Icon";
import LocationPicker from "./LocationPicker";
import Wordmark from "./Wordmark";
import CompareTray from "./CompareTray";

const NAV: { href: string; label: string; icon: IconName }[] = [
  { href: "/", label: "Rankings", icon: "star" },
  { href: "/discover", label: "Discover", icon: "search" },
  { href: "/nearby", label: "Nearby", icon: "map" },
  { href: "/compare", label: "Compare", icon: "compare" },
  { href: "/saved", label: "Saved", icon: "bookmark" },
];

function isActive(path: string, href: string) {
  return href === "/" ? path === "/" : path.startsWith(href);
}

export default function Shell({ children }: { children: ReactNode }) {
  const path = usePathname() || "/";
  const { mode, error } = useCafes();
  const { ids } = useCompare();
  const fullBleed = path.startsWith("/nearby");

  return (
    <div className={fullBleed ? "flex h-[100dvh] flex-col" : "flex min-h-screen flex-col"}>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-[60] focus:bg-paper focus:px-3 focus:py-2">
        Skip to content
      </a>
      {!fullBleed && (
        <div className="bg-espresso text-cream">
          <div className="mx-auto flex max-w-page items-center justify-between gap-4 px-4 py-1.5 text-[11.5px] font-semibold uppercase tracking-label sm:px-6">
            <span className="truncate"><span className="text-ochre">●</span>&nbsp; The cafe journal · {BRAND.tagline}</span>
            <span className="hidden text-cream/70 sm:inline">Rated on coffee · food · atmosphere · service · value · workability</span>
          </div>
        </div>
      )}
      <header className="sticky top-0 z-40 border-b-2 border-espresso bg-cream/95 backdrop-blur supports-[backdrop-filter]:bg-cream/90">
        <div className="mx-auto flex h-[68px] max-w-page items-center gap-3 px-4 sm:gap-6 sm:px-6">
          <Wordmark compact />
          <nav aria-label="Primary" className="hidden flex-1 items-center gap-1 md:flex">
            {NAV.map((n) => {
              const on = isActive(path, n.href);
              return (
                <Link
                  key={n.href}
                  href={n.href}
                  aria-current={on ? "page" : undefined}
                  className={`rounded-full px-3.5 py-1.5 text-[14px] font-semibold transition-colors ${
                    on ? "bg-espresso text-cream" : "text-roast hover:bg-stone hover:text-espresso"
                  }`}
                >
                  {n.label}
                  {n.href === "/compare" && ids.length > 0 && (
                    <span className={`num ml-1.5 rounded-full px-1.5 text-[11px] ${on ? "bg-ochre text-espresso" : "bg-terracotta text-paper"}`}>{ids.length}</span>
                  )}
                </Link>
              );
            })}
          </nav>
          <div className="ml-auto flex min-w-0 items-center gap-2">
            <LocationPicker />
            <Link href="/add" className="btn-primary btn-sm hidden sm:inline-flex">
              <Icon name="plus" size={14} /> Add cafe
            </Link>
          </div>
        </div>
        {(mode === "local" || error) && (
          <div className={`border-t border-espresso/15 text-[12.5px] ${error ? "bg-terracotta-wash text-danger" : "bg-ochre-wash text-roast"}`}>
            <p className="mx-auto max-w-page px-4 py-1.5 sm:px-6" role={error ? "alert" : undefined}>
              {error ? error : (<><b className="font-bold text-espresso">Local mode</b> — Firebase isn&apos;t configured, so ratings are stored in this browser only.</>)}
            </p>
          </div>
        )}
      </header>

      <main id="main" className={fullBleed ? "flex min-h-0 flex-1 flex-col pb-[calc(3.5rem+env(safe-area-inset-bottom))] md:pb-0" : "flex-1 pb-28 md:pb-16"}>
        {children}
      </main>

      {!fullBleed && (
        <footer className="grain hidden bg-espresso text-cream md:block">
          <div className="mx-auto grid max-w-page grid-cols-[1.4fr_1fr_1fr] gap-10 px-6 pb-10 pt-14">
            <div>
              <p className="font-serif text-[64px] leading-[0.9]">
                Where to <em>Joe</em><span className="text-terracotta">?</span>
              </p>
              <p className="mt-3 font-serif text-2xl italic text-ochre">{BRAND.tagline}</p>
            </div>
            <div className="text-[14px]">
              <p className="label mb-3 !text-cream/60">The journal</p>
              <ul className="space-y-1.5">
                {NAV.map((n) => <li key={n.href}><Link href={n.href} className="hover:text-ochre">{n.label}</Link></li>)}
              </ul>
            </div>
            <div className="text-[14px] text-cream/80">
              <p className="label mb-3 !text-cream/60">How it works</p>
              <p>Six equally weighted categories. Workability is the mean of six hand-rated details. Missing scores never count as zero.</p>
              <p className="mt-3 text-cream/60">A shared journal: anyone with this link can rate and edit.</p>
            </div>
          </div>
        </footer>
      )}

      {!path.startsWith("/compare") && <CompareTray />}

      <nav
        aria-label="Primary"
        className="fixed inset-x-0 bottom-0 z-40 border-t-2 border-espresso bg-cream/95 backdrop-blur md:hidden"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        <ul className="grid grid-cols-5">
          {NAV.map((n) => (
            <li key={n.href}>
              <Link
                href={n.href}
                aria-current={isActive(path, n.href) ? "page" : undefined}
                className={`flex flex-col items-center gap-0.5 py-2 text-[11px] font-semibold ${
                  isActive(path, n.href) ? "text-terracotta-ink" : "text-muted"
                }`}
              >
                <Icon name={n.icon} size={18} filled={false} />
                {n.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
