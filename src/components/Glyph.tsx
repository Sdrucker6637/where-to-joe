import { catColor } from "@/lib/categories";
import type { PrimaryCategory } from "@/lib/types";

/**
 * The paper's six category marks. Drawn, not iconography: each is a simple
 * printed shape that stands for a measure, always in that measure's ink.
 *   coffee ....... a bean, split by its seam
 *   food ......... a half moon (the pastry case)
 *   atmosphere ... an arched window (the room)
 *   service ...... a counter bell
 *   value ........ a coin, turned to a diamond
 *   workability .. a table top on its leg
 */
const SHAPES: Record<PrimaryCategory, JSX.Element> = {
  coffee: (
    <>
      <ellipse cx="12" cy="12" rx="7" ry="9.5" transform="rotate(28 12 12)" />
      <path d="M9.2 4.6c3 3.4-1.3 9.6 5.6 14.8" fill="none" stroke="rgb(var(--paper))" strokeWidth="1.6" strokeLinecap="round" />
    </>
  ),
  food: <path d="M3 13a9 9 0 0 1 18 0z M3 15h18v2H3z" />,
  atmosphere: <path d="M5 21V11a7 7 0 0 1 14 0v10z M11 21V12h2v9z" fillRule="evenodd" />,
  service: <path d="M4 17a8 8 0 0 1 16 0z M11 6.5h2V9h-2z M2.5 18.5h19V21h-19z" />,
  value: <path d="M12 2.5l9.5 9.5L12 21.5 2.5 12z" />,
  workability: <path d="M2.5 7h19v3h-19z M10.5 10h3v11h-3z M7 19h10v2H7z" />,
};

export default function CategoryGlyph({ k, size = 14, className = "", ink }: { k: PrimaryCategory; size?: number; className?: string; ink?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className={`inline-block shrink-0 ${className}`} style={{ fill: ink ?? catColor(k) }}>
      {SHAPES[k]}
    </svg>
  );
}
