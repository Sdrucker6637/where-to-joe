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
      <header className="sticky top-0 z-40 border-b border-line bg-ivory/95 backdrop-blur supports-[backdrop-filter]:bg-ivory/85">
        <div className="mx-auto flex h-16 max-w-page items-center gap-3 px-4 sm:gap-6 sm:px-6">
          <Wordmark compact />
          <nav aria-label="Primary" className="hidden flex-1 items-center gap-1 md:flex">
            {NAV.map((n) => (
              <Link
                key={n.href}
                href={n.href}
                aria-current={isActive(path, n.href) ? "page" : undefined}
                className={`relative px-3 py-2 text-[14px] transition-colors ${
                  isActive(path, n.href) ? "font-medium text-espresso" : "text-roast hover:text-espresso"
                }`}
              >
                {n.label}
                {n.href === "/compare" && ids.length > 0 && (
                  <span className="num ml-1 rounded-full bg-sage-wash px-1.5 text-[11px] text-sage-ink">{ids.length}</span>
                )}
                {isActive(path, n.href) && <span className="absolute inset-x-3 -bottom-[13px] h-[2px] bg-espresso" />}
              </Link>
            ))}
          </nav>
          <div className="ml-auto flex min-w-0 items-center gap-2">
            <LocationPicker />
            <Link href="/add" className="btn-primary btn-sm hidden sm:inline-flex">
              <Icon name="plus" size={14} /> Add cafe
            </Link>
          </div>
        </div>
        {(mode === "local" || error) && (
          <div className={`border-t border-line text-[12.5px] ${error ? "bg-clay-wash text-clay" : "bg-stone/50 text-roast"}`}>
            <p className="mx-auto max-w-page px-4 py-1.5 sm:px-6" role={error ? "alert" : undefined}>
              {error
                ? error
                : "Local mode — Firebase isn't configured, so ratings are stored in this browser only."}
            </p>
          </div>
        )}
      </header>

      <main id="main" className={fullBleed ? "flex min-h-0 flex-1 flex-col pb-[calc(3.5rem+env(safe-area-inset-bottom))] md:pb-0" : "flex-1 pb-28 md:pb-16"}>
        {children}
      </main>

      {!fullBleed && (
        <footer className="hidden border-t border-line md:block">
          <div className="mx-auto flex max-w-page items-baseline justify-between px-6 py-8 text-[13px] text-muted">
            <span>
              <span className="font-serif text-base text-espresso">{BRAND.name}</span> — {BRAND.tagline}
            </span>
            <span>A shared journal: anyone with this link can rate and edit.</span>
          </div>
        </footer>
      )}

      {!path.startsWith("/compare") && <CompareTray />}

      <nav
        aria-label="Primary"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-ivory/95 backdrop-blur md:hidden"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        <ul className="grid grid-cols-5">
          {NAV.map((n) => (
            <li key={n.href}>
              <Link
                href={n.href}
                aria-current={isActive(path, n.href) ? "page" : undefined}
                className={`flex flex-col items-center gap-0.5 py-2 text-[11px] ${
                  isActive(path, n.href) ? "text-espresso" : "text-muted"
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
