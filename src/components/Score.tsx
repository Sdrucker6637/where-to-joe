import { CATEGORY_META, catColor } from "@/lib/categories";
import { fmtScore, isRated, type RatingStatus } from "@/lib/scoring";
import { PRIMARY_CATEGORIES, type PrimaryCategory } from "@/lib/types";

const SIZES = { sm: "text-[26px]", md: "text-[38px]", lg: "text-[58px]", xl: "text-[96px]" } as const;

/** Headline score numeral — condensed and heavy, like a scoreboard.
 *  Provisional scores carry an ochre dotted underline so they can never be
 *  mistaken for an established score. */
export function ScoreNumeral({
  value,
  status,
  size = "md",
  tone = "ink",
}: {
  value: number | null;
  status?: RatingStatus;
  size?: keyof typeof SIZES;
  tone?: "ink" | "light" | "accent";
}) {
  const provisional = status === "provisional";
  const color = !isRated(value) ? (tone === "light" ? "text-cream/60" : "text-muted") : tone === "light" ? "text-cream" : tone === "accent" ? "text-terracotta-ink" : "text-espresso";
  return (
    <span
      className={`numeral inline-block ${SIZES[size]} ${color} ${provisional ? "underline decoration-ochre decoration-dotted decoration-[3px] underline-offset-[6px]" : ""}`}
      title={provisional ? "Provisional — not all categories are rated yet" : undefined}
    >
      {fmtScore(value)}
    </span>
  );
}

/** A solid score block: the "seal" used on featured cards and the detail page. */
export function ScoreBlock({ value, status, label = "Overall", size = "md" }: { value: number | null; status: RatingStatus; label?: string; size?: "md" | "lg" }) {
  const definitive = status === "definitive";
  const bg = definitive ? "bg-espresso text-cream" : status === "provisional" ? "bg-ochre text-espresso" : "bg-stone text-muted";
  return (
    <div className={`inline-flex flex-col items-start ${bg} ${size === "lg" ? "px-5 pb-4 pt-3" : "px-3 pb-2.5 pt-2"}`}>
      <span className={`text-[10px] font-bold uppercase tracking-label ${definitive ? "text-ochre" : ""}`}>{definitive ? label : status === "provisional" ? `${label} · provisional` : "Awaiting ratings"}</span>
      <span className={`numeral ${size === "lg" ? "text-[88px]" : "text-[44px]"}`}>{fmtScore(value)}</span>
    </div>
  );
}

export function StatusTag({ status, rated, total, workRated }: { status: RatingStatus; rated: number; total: number; workRated?: number }) {
  if (status === "definitive")
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-forest px-2 py-0.5 text-[10.5px] font-bold uppercase tracking-[0.08em] text-cream" title="All six categories and all workability details rated">
        ✓ Fully rated
      </span>
    );
  if (status === "provisional") {
    const workOnly = rated === total && workRated !== undefined;
    return (
      <span
        className="inline-flex items-center gap-1 rounded-full border border-dashed border-clay bg-ochre-wash px-2 py-0.5 text-[10.5px] font-bold uppercase tracking-[0.08em] text-clay"
        title={workOnly ? `All categories rated; ${workRated} of 6 workability details` : `${rated} of ${total} categories rated`}
      >
        Provisional · {workOnly ? `work ${workRated}/6` : `${rated}/${total}`}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-full border border-espresso/20 px-2 py-0.5 text-[10.5px] font-bold uppercase tracking-[0.08em] text-muted" title="At least four categories are needed for a published score">
      Awaiting ratings · {rated}/{total}
    </span>
  );
}

const hatch = { backgroundImage: "repeating-linear-gradient(135deg, rgb(var(--line)) 0 4px, transparent 4px 8px)" };

/** Horizontal 0–10 bar in the category's color. Missing values render as a
 *  hatched empty track labelled "Not rated" — never as a zero-length bar. */
export function ScoreBar({
  label,
  value,
  note,
  emphasis = false,
  partial,
  category,
  color,
}: {
  label: string;
  value: number | null;
  note?: string;
  emphasis?: boolean;
  partial?: string;
  category?: PrimaryCategory;
  color?: string;
}) {
  const rated = isRated(value);
  const fill = color ?? (category ? catColor(category) : "rgb(var(--forest))");
  return (
    <div className="grid grid-cols-[minmax(0,8rem)_1fr_3.5rem] items-center gap-3 py-2">
      <span className={`flex items-center gap-2 truncate text-[14px] ${emphasis ? "font-bold text-espresso" : "font-medium text-roast"}`}>
        {category && <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: fill }} aria-hidden="true" />}
        {label}
      </span>
      <div className="relative h-3 overflow-hidden bg-stone" role="img" aria-label={rated ? `${label}: ${fmtScore(value)} out of 10` : `${label}: not rated`} style={rated ? undefined : hatch}>
        {rated && <div className="absolute inset-y-0 left-0" style={{ width: `${(value / 10) * 100}%`, background: fill }} />}
      </div>
      <span className={`numeral text-right text-[26px] ${rated ? "text-espresso" : "text-[15px] font-semibold text-muted"}`}>{rated ? fmtScore(value) : "—"}</span>
      {(note || partial) && (
        <p className="col-span-3 -mt-1 text-[13px] leading-snug text-muted">
          {partial && <span className="font-semibold text-clay">{partial}</span>}
          {partial && note ? " · " : ""}
          {note}
        </p>
      )}
    </div>
  );
}

/**
 * Six-category mini chart: one colored column per category, height = score.
 * Lets a reader compare a cafe's profile at a glance in lists.
 */
export function ScoreStrip({
  categories,
  workIncomplete = false,
  compact = false,
  showValues = true,
  valuesOnly = false,
}: {
  categories: Record<PrimaryCategory, number | null>;
  workIncomplete?: boolean;
  compact?: boolean;
  showValues?: boolean;
  /** Narrow layouts: just the number under each bar (colors act as the key). */
  valuesOnly?: boolean;
}) {
  const h = compact ? 28 : 40;
  return (
    <ul className="grid grid-cols-6 gap-1.5" aria-label="Category scores">
      {PRIMARY_CATEGORIES.map((k) => {
        const v = categories[k];
        const rated = isRated(v);
        return (
          <li key={k} className="min-w-0" title={`${CATEGORY_META[k].label}: ${rated ? fmtScore(v) : "not rated"}`}>
            <div className="relative flex items-end bg-stone" style={{ height: h, ...(rated ? {} : hatch) }} aria-hidden="true">
              {rated && <div className="w-full" style={{ height: `${Math.max(6, v * 10)}%`, background: catColor(k) }} />}
            </div>
            {showValues && valuesOnly && (
              <div className={`num mt-1 text-center text-[12.5px] font-bold ${rated ? "text-espresso" : "text-muted"}`}>
                {rated ? fmtScore(v) : "—"}
                {k === "workability" && rated && workIncomplete && <span className="text-clay">*</span>}
              </div>
            )}
            {showValues && !valuesOnly && (
              <div className="mt-1">
                <span className="block truncate text-[9.5px] font-bold uppercase tracking-[0.06em] text-muted">{CATEGORY_META[k].short}</span>
                <span className={`num block text-[14px] font-extrabold leading-tight ${rated ? "text-espresso" : "text-muted"}`}>
                  {rated ? fmtScore(v) : "—"}
                  {k === "workability" && rated && workIncomplete && <span className="text-clay">*</span>}
                </span>
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export function CategoryDot({ k, size = 10 }: { k: PrimaryCategory; size?: number }) {
  return <span className="inline-block shrink-0 rounded-full" style={{ width: size, height: size, background: catColor(k) }} aria-hidden="true" />;
}
