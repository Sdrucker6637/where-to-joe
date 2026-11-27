import Link from "next/link";
import { BRAND } from "@/lib/brand";

/**
 * The mark: a thumb-index tab, the cut tab on a guide's page edge, carrying
 * the name's question mark. Olive tab, paper glyph.
 */
export function TabMark({ size = 28, className = "" }: { size?: number; className?: string }) {
  return (
    <svg width={size * 0.82} height={size} viewBox="0 0 23 28" aria-hidden="true" className={className}>
      <path d="M0 0h15a8 8 0 0 1 8 8v12a8 8 0 0 1-8 8H0z" fill="rgb(var(--olive))" />
      <text x="11" y="21" textAnchor="middle" fontSize="19" fill="rgb(var(--paper))" style={{ fontFamily: "var(--font-serif)" }}>?</text>
    </svg>
  );
}

/** Kept for existing imports (empty states). */
export const RingMark = TabMark;

export default function Wordmark({ compact = false, inverse = false }: { compact?: boolean; inverse?: boolean }) {
  return (
    <Link href="/" className={`group inline-flex shrink-0 items-center gap-2 ${inverse ? "text-paper" : "text-espresso"}`} aria-label={`${BRAND.name} — home`}>
      <TabMark size={compact ? 24 : 34} />
      <span className={`whitespace-nowrap font-serif leading-none tracking-[-0.01em] ${compact ? "text-[19px] sm:text-[24px]" : "text-[32px]"}`}>
        Where to Joe<span className={inverse ? "text-caramel" : "text-terracotta-ink"}>?</span>
      </span>
    </Link>
  );
}
