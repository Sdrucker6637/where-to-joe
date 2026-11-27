import Link from "next/link";
import type { ReactNode } from "react";
import { TabMark } from "./Wordmark";

export function EmptyState({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-start border border-line bg-paper-raised px-6 py-10 sm:items-center sm:px-10 sm:text-center">
      <TabMark size={36} className="mb-4" />
      <h2 className="font-serif text-[28px] leading-tight">{title}</h2>
      {children && <div className="mt-2 max-w-md text-[16px] text-roast">{children}</div>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function LoadingRows({ rows = 5 }: { rows?: number }) {
  return (
    <div aria-busy="true" aria-label="Loading">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center gap-4 border-b border-line py-4">
          <div className="skeleton h-10 w-8 rounded-r-md" />
          <div className="skeleton h-14 w-16" />
          <div className="flex-1 space-y-2">
            <div className="skeleton h-5 w-1/3" />
            <div className="skeleton h-3.5 w-1/4" />
          </div>
          <div className="skeleton h-12 w-14" />
        </div>
      ))}
    </div>
  );
}

export function ErrorNote({ children }: { children: ReactNode }) {
  return (
    <div role="alert" className="flex gap-2 border border-danger/40 bg-terracotta-wash px-4 py-3 text-[15px] text-danger">
      {children}
    </div>
  );
}

export function NotFoundCafe() {
  return (
    <div className="mx-auto max-w-page px-4 py-16 sm:px-6">
      <EmptyState title="That cafe isn't in the guide" action={<Link className="btn-secondary" href="/">Back to rankings</Link>}>
        It may have been removed from the journal.
      </EmptyState>
    </div>
  );
}
