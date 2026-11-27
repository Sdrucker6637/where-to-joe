import Link from "next/link";
import { BRAND } from "@/lib/brand";

/** The ring mark: a cup ring on paper, an espresso center and an ochre drop. */
export function RingMark({ size = 28, className = "" }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" className={className}>
      <circle cx="16" cy="16" r="11" fill="none" stroke="rgb(var(--terracotta))" strokeWidth="2.4" strokeDasharray="58 11" transform="rotate(-62 16 16)" />
      <circle cx="16" cy="16" r="6.5" fill="currentColor" />
      <circle cx="25.2" cy="8.4" r="2.6" fill="rgb(var(--ochre))" />
    </svg>
  );
}

export default function Wordmark({ compact = false, inverse = false }: { compact?: boolean; inverse?: boolean }) {
  return (
    <Link href="/" className={`group inline-flex shrink-0 items-center gap-2 ${inverse ? "text-cream" : "text-espresso"}`} aria-label={`${BRAND.name} — home`}>
      <RingMark size={compact ? 26 : 34} />
      <span className={`whitespace-nowrap font-serif leading-none ${compact ? "text-[27px]" : "text-[34px]"}`}>
        Where to <em className="italic">Joe</em>
        <span className="text-terracotta">?</span>
      </span>
    </Link>
  );
}
