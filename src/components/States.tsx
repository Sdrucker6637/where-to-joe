import Link from "next/link";
import type { ReactNode } from "react";

/**
 * Empty states are statements, not boxes: an italic line set large, what to
 * do next, and the actions. Left-aligned, on the page, under a printed rule.
 */
export function EmptyState({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="border-t-[3px] border-espresso pt-6">
      <h2 className="voice max-w-2xl text-[34px] leading-[1.02] text-espresso sm:text-[46px]">
        {title}
        <span className="not-italic text-terracotta">.</span>
      </h2>
      {children && <div className="mt-3 max-w-lg text-[17px] leading-relaxed text-roast">{children}</div>}
      {action && <div className="mt-6 flex flex-wrap gap-3">{action}</div>}
    </div>
  );
}

export function LoadingRows({ rows = 5 }: { rows?: number }) {
  return (
    <div aria-busy="true" aria-label="Loading">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center gap-5 border-t border-espresso/15 py-5">
          <div className="skeleton h-11 w-12" />
          <div className="flex-1 space-y-2.5">
            <div className="skeleton h-6 w-2/5" />
            <div className="skeleton h-3.5 w-1/4" />
          </div>
          <div className="skeleton h-14 w-14 rounded-full" />
        </div>
      ))}
    </div>
  );
}

export function ErrorNote({ children }: { children: ReactNode }) {
  return (
    <div role="alert" className="flex gap-2 border-y border-danger/40 bg-terracotta-wash/60 px-3 py-2.5 text-[15px] text-danger">
      {children}
    </div>
  );
}

export function NotFoundCafe() {
  return (
    <div className="mx-auto max-w-page px-4 py-16 sm:px-6">
      <EmptyState title="That cafe isn't in the guide" action={<Link className="btn-primary" href="/">Back to the rankings</Link>}>
        It may have been removed by someone in the circle.
      </EmptyState>
    </div>
  );
}
