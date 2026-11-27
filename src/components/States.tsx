import Link from "next/link";
import type { ReactNode } from "react";
import { RingMark } from "./Wordmark";

export function EmptyState({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center border border-dashed border-line px-6 py-12 text-center">
      <RingMark size={40} className="mb-4 text-muted" />
      <h3 className="font-serif text-xl">{title}</h3>
      {children && <div className="mt-2 max-w-md text-sm text-roast">{children}</div>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function LoadingRows({ rows = 5 }: { rows?: number }) {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Loading">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center gap-4 border-b border-line py-3">
          <div className="skeleton h-5 w-6" />
          <div className="skeleton h-14 w-20 rounded" />
          <div className="flex-1 space-y-2">
            <div className="skeleton h-4 w-1/3" />
            <div className="skeleton h-3 w-1/4" />
          </div>
          <div className="skeleton h-7 w-12" />
        </div>
      ))}
    </div>
  );
}

export function ErrorNote({ children }: { children: ReactNode }) {
  return (
    <div role="alert" className="border-l-2 border-danger bg-clay-wash/60 px-4 py-3 text-sm text-danger">
      {children}
    </div>
  );
}

export function NotFoundCafe() {
  return (
    <div className="mx-auto max-w-page px-4 py-16 sm:px-6">
      <EmptyState title="We couldn't find that cafe" action={<Link className="btn-secondary" href="/">Back to rankings</Link>}>
        It may have been removed from the journal.
      </EmptyState>
    </div>
  );
}
