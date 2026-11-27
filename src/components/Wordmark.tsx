import Link from "next/link";
import { BRAND } from "@/lib/brand";

/** The ring mark: a single cup ring left on paper, with a sage drop. */
export function RingMark({ size = 28, className = "" }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" className={className}>
      <circle cx="16" cy="16" r="11.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeDasharray="62 10" transform="rotate(-62 16 16)" />
      <circle cx="16" cy="16" r="8" fill="none" stroke="currentColor" strokeOpacity="0.28" strokeWidth="1" />
      <circle cx="25.2" cy="8.6" r="2.3" fill="rgb(var(--sage))" />
    </svg>
  );
}

export default function Wordmark({ compact = false }: { compact?: boolean }) {
  return (
    <Link href="/" className="group inline-flex shrink-0 items-center gap-2 text-espresso" aria-label={`${BRAND.name} — home`}>
      <RingMark size={compact ? 24 : 30} />
      <span className={`whitespace-nowrap font-serif leading-none tracking-tight ${compact ? "text-[21px]" : "text-[26px]"}`}>
        Where to <em className="font-medium italic">Joe</em>
        <span className="text-sage-ink">?</span>
      </span>
    </Link>
  );
}
