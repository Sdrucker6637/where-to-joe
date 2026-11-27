"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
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

const NOTICE_KEY = "wtj.localNoticeDismissed";

export default function Shell({ children }: { children: ReactNode }) {
  const path = usePathname() || "/";
  const { mode, error } = useCafes();
  const { ids } = useCompare();
  const fullBleed = path.startsWith("/nearby");
  const [noticeHidden, setNoticeHidden] = useState(true);

  useEffect(() => {
    try {
      setNoticeHidden(sessionStorage.getItem(NOTICE_KEY) === "1");
    } catch {
      setNoticeHidden(false);
    }
  }, []);
  const hideNotice = () => {
    setNoticeHidden(true);
    try {
      sessionStorage.setItem(NOTICE_KEY, "1");
    } catch {
      /* private mode: dismiss for this page view only */
    }
  };

  return (
    <div className={fullBleed ? "flex h-[100dvh] flex-col" : "flex min-h-screen flex-col"}>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-[60] focus:bg-paper focus:px-3 focus:py-2">
        Skip to content
      </a>

      {/* The cover: sage cloth with the spine colour for the current page. */}
      <header className="sticky top-0 z-40 border-b border-sage-deep/50 bg-sage">
        <div className="mx-auto flex h-16 max-w-page items-center gap-2 px-3 sm:gap-6 sm:px-6">
          <Wordmark compact />
          <nav aria-label="Primary" className="hidden h-full flex-1 items-stretch md:flex">
            {NAV.map((n) => {
              const on = isActive(path, n.href);
              return (
                <Link
                  key={n.href}
                  href={n.href}
                  aria-current={on ? "page" : undefined}
                  className={`flex items-center gap-1.5 px-3.5 text-[15px] font-semibold transition-colors ${
                    on ? "bg-olive text-paper" : "text-espresso hover:bg-sage-wash/60"
                  }`}
                >
                  {n.label}
                  {n.href === "/compare" && ids.length > 0 && (
                    <span className={`figure rounded-sm px-1 py-0.5 text-[13px] ${on ? "bg-caramel text-espresso" : "bg-olive text-paper"}`} aria-label={`${ids.length} selected`}>
                      {ids.length}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
          <div className="ml-auto flex min-w-0 items-center gap-2">
            <LocationPicker />
            <Link href="/add" className="btn-primary btn-sm hidden sm:inline-flex">
              <Icon name="plus" size={15} /> Add cafe
            </Link>
          </div>
        </div>
      </header>

      {error && (
        <div className="border-b border-danger/30 bg-terracotta-wash text-[14px] text-danger" role="alert">
          <p className="mx-auto max-w-page px-4 py-2 sm:px-6">{error}</p>
        </div>
      )}
      {!error && mode === "local" && !noticeHidden && (
        <div className="border-b border-caramel/40 bg-caramel-wash text-[14px] text-roast">
          <div className="mx-auto flex max-w-page items-center gap-3 px-4 py-1.5 sm:px-6">
            <p className="min-w-0 flex-1">
              <b className="font-semibold text-espresso">Local mode.</b> Firebase isn&apos;t configured, so ratings live in this browser only.
            </p>
            <button type="button" onClick={hideNotice} className="shrink-0 rounded-sm p-1.5 text-muted hover:bg-caramel/20 hover:text-espresso" aria-label="Dismiss local mode notice">
              <Icon name="close" size={14} />
            </button>
          </div>
        </div>
      )}

      <main id="main" className={fullBleed ? "flex min-h-0 flex-1 flex-col pb-[calc(3.75rem+env(safe-area-inset-bottom))] md:pb-0" : "flex-1 pb-24 md:pb-0"}>
        {children}
      </main>

      {!fullBleed && (
        <footer className="bg-olive text-paper">
          <div className="mx-auto grid max-w-page gap-8 px-4 pb-28 pt-10 sm:px-6 md:grid-cols-[1.3fr_1fr_1fr] md:pb-12 md:pt-14">
            <div>
              <p className="font-serif text-[34px] leading-none">
                Where to Joe<span className="text-caramel">?</span>
              </p>
              <p className="mt-3 max-w-xs text-[15px] text-paper/80">{BRAND.tagline} A pocket guide kept by a few friends who argue about cafes.</p>
            </div>
            <div className="text-[15px]">
              <p className="mb-2 font-semibold text-sage">In this guide</p>
              <ul className="grid grid-cols-2 gap-y-1.5 md:grid-cols-1">
                {NAV.map((n) => <li key={n.href}><Link href={n.href} className="hover:text-caramel">{n.label}</Link></li>)}
                <li><Link href="/add" className="hover:text-caramel">Add a cafe</Link></li>
              </ul>
            </div>
            <div className="text-[15px] text-paper/85">
              <p className="mb-2 font-semibold text-sage">How the scores work</p>
              <p>Six equal categories. Workability is the mean of six hand-rated details. Missing scores never count as zero.</p>
              <p className="mt-2 text-paper/70">Anyone with the link can rate and edit.</p>
            </div>
          </div>
        </footer>
      )}

      {!path.startsWith("/compare") && <CompareTray />}

      <nav
        aria-label="Primary"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-olive-ink bg-olive md:hidden"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        <ul className="grid grid-cols-5">
          {NAV.map((n) => {
            const on = isActive(path, n.href);
            return (
              <li key={n.href}>
                <Link
                  href={n.href}
                  aria-current={on ? "page" : undefined}
                  className={`flex min-h-[3.5rem] flex-col items-center justify-center gap-0.5 text-[12px] font-semibold ${on ? "bg-olive-ink text-sage" : "text-paper/80"}`}
                >
                  <Icon name={n.icon} size={19} filled={false} />
                  {n.label}
                  {n.href === "/compare" && ids.length > 0 && <span className="sr-only">({ids.length} selected)</span>}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
