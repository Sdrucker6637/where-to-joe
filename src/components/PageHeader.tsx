import type { ReactNode } from "react";

/**
 * Department opener. A tall folio numeral (the department's number in the
 * contents line) sits beside the title like a magazine section opener. The
 * title can mix roman and italic; no label ever sits above it.
 */
export default function PageHeader({
  title,
  intro,
  folio,
  children,
  aside,
}: {
  /** Accepted for compatibility; headings carry no kicker. */
  kicker?: string;
  title: ReactNode;
  intro?: ReactNode;
  /** The department number, e.g. "02". */
  folio?: string;
  tone?: string;
  children?: ReactNode;
  aside?: ReactNode;
}) {
  return (
    <header className="mx-auto max-w-page px-4 pb-6 pt-6 sm:px-6 sm:pb-10 sm:pt-12">
      <div className={`grid items-end gap-x-6 gap-y-3 ${folio ? "grid-cols-[auto_minmax(0,1fr)]" : ""} ${aside ? "lg:grid-cols-[auto_minmax(0,1.5fr)_minmax(0,1fr)]" : ""}`}>
        {folio && (
          <span className="figure text-[76px] text-sage-deep sm:text-[150px]" style={{ fontWeight: 900 }} aria-hidden="true">
            {folio}
          </span>
        )}
        <div className="min-w-0 pb-1 sm:pb-3">
          <h1 className="font-serif text-[40px] font-medium leading-[0.95] tracking-[-0.025em] sm:text-[68px]">{title}</h1>
          {intro && <p className="mt-2 max-w-2xl text-[16px] leading-relaxed text-roast sm:mt-3 sm:text-[17px]">{intro}</p>}
        </div>
        {aside && <div className="col-span-full lg:col-span-1">{aside}</div>}
      </div>
      {children && <div className="mt-5 sm:mt-7">{children}</div>}
    </header>
  );
}
