import type { ReactNode } from "react";

/**
 * Page heading: the title speaks for itself (no label above it). Pages that
 * open on a working surface use "paper"; pages that open on a summary use the
 * sage field. Compact on phones so the content starts in the first screen.
 */
export default function PageHeader({
  title,
  intro,
  tone = "paper",
  children,
  aside,
}: {
  /** Accepted for compatibility; headings carry no kicker. */
  kicker?: string;
  title: ReactNode;
  intro?: ReactNode;
  tone?: "paper" | "sage" | string;
  children?: ReactNode;
  aside?: ReactNode;
}) {
  const field = tone === "sage" || tone === "forest" ? "bg-sage-wash" : "bg-paper";
  return (
    <header className={`${field} border-b border-line`}>
      <div className="mx-auto max-w-page px-4 pb-5 pt-6 sm:px-6 sm:pb-8 sm:pt-10">
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] lg:items-end">
          <div>
            <h1 className="font-serif text-[34px] leading-[1.02] sm:text-display">{title}</h1>
            {intro && <p className="mt-2 max-w-2xl text-[16px] leading-relaxed text-roast sm:mt-3">{intro}</p>}
          </div>
          {aside}
        </div>
        {children && <div className="mt-4 sm:mt-6">{children}</div>}
      </div>
    </header>
  );
}
