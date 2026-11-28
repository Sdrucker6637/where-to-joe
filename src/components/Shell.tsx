"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { BRAND } from "@/lib/brand";
import { useCafes } from "@/lib/cafes-context";
import { useCompare } from "@/lib/compare-context";
import Icon from "./Icon";
import LocationPicker from "./LocationPicker";
import Wordmark from "./Wordmark";
import CompareTray from "./CompareTray";
import { useMedia } from "@/lib/useMedia";

/** The paper's departments, numbered like a contents page. */
const NAV: { href: string; label: string; n: string }[] = [
  { href: "/", label: "Rankings", n: "01" },
  { href: "/discover", label: "Discover", n: "02" },
  { href: "/nearby", label: "Nearby", n: "03" },
  { href: "/compare", label: "Compare", n: "04" },
  { href: "/saved", label: "Saved", n: "05" },
];

function isActive(path: string, href: string) {
  return href === "/" ? path === "/" || path.startsWith("/cafe") || path.startsWith("/place") : path.startsWith(href);
}

const NOTICE_KEY = "wtj.localNoticeDismissed";

export default function Shell({ children }: { children: ReactNode }) {
  const path = usePathname() || "/";
  const { mode, error, cafes } = useCafes();
  const { ids } = useCompare();
  const fullBleed = path.startsWith("/nearby");
  const [noticeHidden, setNoticeHidden] = useState(true);
  // One location picker in the DOM: in the running line on wide screens, beside the nameplate on phones.
  const wide = useMedia("(min-width: 768px)");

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

      {/* ---------- Masthead: a printed nameplate, not an app bar ---------- */}
      <header className="sticky top-0 z-40 bg-paper/95 backdrop-blur-[2px] supports-[backdrop-filter]:bg-paper/90">
        <div className="mx-auto max-w-page px-4 sm:px-6">
          {/* Running line */}
          <div className="hidden items-baseline justify-between gap-6 border-b border-espresso/25 py-2 text-[13px] text-roast md:flex">
            <p>
              <span className="voice text-[15px] text-espresso">An independent cafe guide</span>, kept by a few friends who argue about coffee
              {cafes.length > 0 && <> · <span className="num">{cafes.length}</span> cafes rated so far</>}
            </p>
            {wide && <LocationPicker />}
          </div>
          {/* Nameplate + departments */}
          <div className="flex items-baseline gap-3 pb-1 pt-3 md:py-3">
            <Wordmark compact />
            <nav aria-label="Primary" className="ml-auto hidden items-baseline gap-5 md:flex lg:gap-7">
              {NAV.map((n) => {
                const on = isActive(path, n.href);
                return (
                  <Link key={n.href} href={n.href} aria-current={on ? "page" : undefined} className="group flex min-h-[2.75rem] items-baseline gap-1.5 pt-3">
                    <span className={`figure text-[13px] ${on ? "text-terracotta-ink" : "text-muted"}`}>{n.n}</span>
                    <span
                      className={
                        on
                          ? "font-serif text-[22px] italic leading-none text-espresso [background-image:linear-gradient(rgb(var(--sage)),rgb(var(--sage)))] [background-position:0_80%] [background-repeat:no-repeat] [background-size:100%_0.42em]"
                          : "dept text-[19px] text-espresso/80 group-hover:text-espresso"
                      }
                    >
                      {n.label}
                    </span>
                    {n.href === "/compare" && ids.length > 0 && (
                      <span className="figure ml-0.5 rounded-full bg-olive px-1.5 py-0.5 text-[12px] text-paper" aria-label={`${ids.length} selected`}>{ids.length}</span>
                    )}
                  </Link>
                );
              })}
              <Link href="/add" className="btn-primary btn-sm ml-1 self-center">
                <Icon name="plus" size={15} /> Add a cafe
              </Link>
            </nav>
          </div>
          {/* Phones: the location gets its own line under the nameplate, flush left. */}
          {!wide && (
            <div className="pb-1.5 md:hidden">
              <LocationPicker />
            </div>
          )}
        </div>
        {/* The double rule under every masthead */}
        <div className="mx-auto max-w-page px-4 sm:px-6" aria-hidden="true">
          <div className="h-[3px] bg-espresso" />
          <div className="mt-[3px] h-px bg-espresso" />
        </div>
      </header>

      {error && (
        <div className="bg-terracotta-wash text-[14px] text-danger" role="alert">
          <p className="mx-auto max-w-page px-4 py-2 sm:px-6">{error}</p>
        </div>
      )}
      {!error && mode === "local" && !noticeHidden && (
        <div className="mx-auto w-full max-w-page px-4 sm:px-6">
          <div className="flex items-center gap-3 border-b border-dashed border-caramel-ink/50 py-1.5 text-[14px] text-roast">
            <p className="min-w-0 flex-1">
              <span className="dept mr-2 text-[13px] text-caramel-ink">This browser only</span>This copy of the guide isn&apos;t shared yet, so ratings are saved on this device.
            </p>
            <button type="button" onClick={hideNotice} className="inline-flex h-9 w-9 shrink-0 items-center justify-center text-muted hover:text-espresso" aria-label="Dismiss local mode notice">
              <Icon name="close" size={14} />
            </button>
          </div>
        </div>
      )}

      <main id="main" className={fullBleed ? "flex min-h-0 flex-1 flex-col pb-[calc(3.75rem+env(safe-area-inset-bottom))] md:pb-0" : "flex-1 pb-24 md:pb-0"}>
        {children}
      </main>

      {!fullBleed && (
        <footer className="relative overflow-hidden bg-olive text-paper">
          <div className="halftone halftone-fade pointer-events-none absolute -right-10 -top-10 h-72 w-96 opacity-40" aria-hidden="true" />
          <div className="relative mx-auto grid max-w-page gap-10 px-4 pb-28 pt-12 sm:px-6 md:grid-cols-[1.5fr_1fr_1fr] md:pb-14 md:pt-16">
            <div>
              <Wordmark inverse asLink={false} size="text-[44px] sm:text-[56px]" />
              <p className="mt-4 max-w-sm text-[16px] text-paper/85">
                <span className="voice text-[18px] text-paper">{BRAND.tagline}</span> An independent guide kept by a few friends who argue about cafes.
              </p>
            </div>
            <div>
              <p className="dept mb-3 text-[15px] text-sage-wash">Departments</p>
              <ul className="space-y-1.5 text-[16px]">
                {NAV.map((n) => (
                  <li key={n.href}>
                    <Link href={n.href} className="hover:text-caramel"><span className="figure mr-2 text-[14px] text-sage-wash">{n.n}</span>{n.label}</Link>
                  </li>
                ))}
                <li><Link href="/add" className="hover:text-caramel"><span className="figure mr-2 text-[14px] text-sage-wash">+</span>Add a cafe</Link></li>
              </ul>
            </div>
            <div className="text-[16px] text-paper/85">
              <p className="dept mb-3 text-[15px] text-sage-wash">How the scores work</p>
              <p>Six equal measures. Workability is the mean of six hand-rated details. A missing score never counts as zero.</p>
              <p className="voice mt-3 text-[17px] text-paper">Anyone with the link can rate and edit.</p>
            </div>
          </div>
        </footer>
      )}

      {!path.startsWith("/compare") && <CompareTray />}

      {/* Phones: the departments, numbered, on the olive spine */}
      <nav aria-label="Primary" className="fixed inset-x-0 bottom-0 z-40 bg-olive md:hidden" style={{ paddingBottom: "env(safe-area-inset-bottom)" }}>
        <ul className="grid grid-cols-5">
          {NAV.map((n) => {
            const on = isActive(path, n.href);
            return (
              <li key={n.href}>
                <Link
                  href={n.href}
                  aria-current={on ? "page" : undefined}
                  className={`flex min-h-[3.6rem] flex-col items-center justify-center gap-1 ${on ? "bg-paper text-espresso" : "text-paper"}`}
                >
                  <span className={`figure text-[13px] ${on ? "text-terracotta-ink" : "text-sage-wash"}`}>{n.n}</span>
                  <span className={on ? "font-serif text-[15px] italic leading-none" : "dept text-[14px]"}>{n.label}</span>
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
