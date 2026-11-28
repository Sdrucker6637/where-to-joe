import Link from "next/link";
import { BRAND } from "@/lib/brand";

/**
 * The nameplate. "Where to" in upright Bodoni, "Joe?" in its italic, the
 * question mark in terracotta ink: the brand is a question, so the question
 * mark is the mark.
 */
export function TabMark({ size = 28, className = "" }: { size?: number; className?: string }) {
  // Monogram for tight spots (empty states, favicon twin): an italic J? in a ring.
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true" className={className}>
      <circle cx="20" cy="20" r="18.5" fill="none" stroke="rgb(var(--olive))" strokeWidth="2" />
      <text x="19" y="28" textAnchor="middle" fontSize="23" fontStyle="italic" fill="rgb(var(--espresso))" style={{ fontFamily: "var(--font-serif)" }}>
        J<tspan fill="rgb(var(--terracotta))">?</tspan>
      </text>
    </svg>
  );
}

/** Kept for existing imports. */
export const RingMark = TabMark;

export default function Wordmark({ compact = false, inverse = false, size, asLink = true }: { compact?: boolean; inverse?: boolean; size?: string; asLink?: boolean }) {
  const fs = size ?? (compact ? "text-[26px] sm:text-[38px]" : "text-[44px]");
  const cls = `group inline-flex shrink-0 items-baseline whitespace-nowrap font-serif leading-none tracking-[-0.02em] ${fs} ${inverse ? "text-paper" : "text-espresso"}`;
  const inner = (
    <>
      <span className="font-semibold">Where to</span>
      <span className="voice ml-[0.16em] !font-bold">
        Joe<span className={inverse ? "text-caramel" : "text-terracotta"}>?</span>
      </span>
    </>
  );
  if (!asLink) return <p className={cls}>{inner}</p>;
  return (
    <Link href="/" className={cls} aria-label={`${BRAND.name} — home`}>
      {inner}
    </Link>
  );
}
