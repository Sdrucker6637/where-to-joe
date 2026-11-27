import { fmtScore, isRated, type RatingStatus } from "@/lib/scoring";

/** The headline score numeral. Provisional scores get a clay underline and
 *  label so they can never be mistaken for an established score. */
export function ScoreNumeral({
  value,
  status,
  size = "md",
}: {
  value: number | null;
  status?: RatingStatus;
  size?: "sm" | "md" | "lg" | "xl";
}) {
  const sizes = { sm: "text-lg", md: "text-2xl", lg: "text-4xl", xl: "text-6xl" };
  const provisional = status === "provisional";
  return (
    <span
      className={`num font-serif font-medium leading-none ${sizes[size]} ${isRated(value) ? "text-espresso" : "text-muted"} ${
        provisional ? "underline decoration-clay/60 decoration-dotted decoration-2 underline-offset-[5px]" : ""
      }`}
      title={provisional ? "Provisional — not all categories are rated yet" : undefined}
    >
      {fmtScore(value)}
    </span>
  );
}

export function StatusTag({ status, rated, total, workRated }: { status: RatingStatus; rated: number; total: number; workRated?: number }) {
  if (status === "definitive")
    return (
      <span className="label inline-flex items-center gap-1 !text-sage-ink" title="All six categories and all workability details rated">
        <span className="inline-block h-1.5 w-1.5 rounded-full bg-sage" /> Fully rated
      </span>
    );
  if (status === "provisional") {
    // All six categories present but workability incomplete → say so, rather than a misleading "6/6".
    const workOnly = rated === total && workRated !== undefined;
    return (
      <span
        className="label inline-flex items-center gap-1 !text-clay"
        title={workOnly ? `All categories rated; ${workRated} of 6 workability details` : `${rated} of ${total} categories rated`}
      >
        <span className="inline-block h-1.5 w-1.5 rounded-full border border-clay" /> Provisional · {workOnly ? `work ${workRated}/6` : `${rated}/${total}`}
      </span>
    );
  }
  return (
    <span className="label" title="At least four categories are needed for a published score">
      Awaiting ratings · {rated}/{total}
    </span>
  );
}

/** Horizontal 0–10 bar. Missing values render as a hatched empty track
 *  labelled "Not rated" — never as a zero-length bar. */
export function ScoreBar({
  label,
  value,
  note,
  emphasis = false,
  partial,
}: {
  label: string;
  value: number | null;
  note?: string;
  emphasis?: boolean;
  partial?: string;
}) {
  const rated = isRated(value);
  return (
    <div className="grid grid-cols-[minmax(0,7.5rem)_1fr_3rem] items-center gap-3 py-1.5">
      <span className={`truncate text-[13px] ${emphasis ? "font-semibold text-espresso" : "text-roast"}`}>{label}</span>
      <div
        className="relative h-1.5 overflow-hidden rounded-full bg-stone"
        role="img"
        aria-label={rated ? `${label}: ${fmtScore(value)} out of 10` : `${label}: not rated`}
        style={
          rated
            ? undefined
            : { backgroundImage: "repeating-linear-gradient(135deg, rgb(var(--line)) 0 4px, transparent 4px 8px)" }
        }
      >
        {rated && <div className={`absolute inset-y-0 left-0 rounded-full ${emphasis ? "bg-sage-ink" : "bg-sage"}`} style={{ width: `${(value / 10) * 100}%` }} />}
      </div>
      <span className={`num text-right text-[13px] ${rated ? "font-semibold text-espresso" : "text-muted"}`}>
        {rated ? fmtScore(value) : "—"}
      </span>
      {(note || partial) && (
        <p className="col-span-3 -mt-0.5 text-[12.5px] leading-snug text-muted">
          {partial && <span className="text-clay">{partial}</span>}
          {partial && note ? " · " : ""}
          {note}
        </p>
      )}
    </div>
  );
}
