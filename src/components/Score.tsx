import { CATEGORY_META, catColor } from "@/lib/categories";
import { fmtScore, isRated, type RatingStatus } from "@/lib/scoring";
import { PRIMARY_CATEGORIES, type PrimaryCategory } from "@/lib/types";
import CategoryGlyph from "./Glyph";
import Icon from "./Icon";

/** Three-letter column heads, as a pocket guide abbreviates them. */
export const ABBR: Record<PrimaryCategory, string> = {
  coffee: "Cof",
  food: "Food",
  atmosphere: "Atm",
  service: "Serv",
  value: "Val",
  workability: "Work",
};

const SIZES = { sm: "text-[22px]", md: "text-[32px]", lg: "text-[48px]", xl: "text-[88px]" } as const;

/** A bare score figure. Provisional scores carry a dotted caramel underline so
 *  they can never be mistaken for an established score. */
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
  const color = !isRated(value) ? (tone === "light" ? "text-paper/70" : "text-muted") : tone === "light" ? "text-paper" : tone === "accent" ? "text-olive" : "text-espresso";
  return (
    <span
      className={`figure inline-block ${SIZES[size]} ${color} ${provisional ? "underline decoration-caramel decoration-dotted decoration-[3px] underline-offset-[5px]" : ""}`}
      title={provisional ? "Provisional — not all categories are rated yet" : undefined}
    >
      {fmtScore(value)}
    </span>
  );
}

/**
 * The overall mark: an ink stamp. A ring with the condensed figure inside —
 * solid olive when the score is final, dashed caramel while provisional,
 * a dotted empty ring when there's nothing to publish yet.
 */
export function OverallMark({ value, status, size = "md", label = "Overall", testId }: { value: number | null; status: RatingStatus; size?: "sm" | "md" | "lg"; label?: string; testId?: string }) {
  const ring =
    status === "definitive"
      ? "border-olive text-espresso"
      : status === "provisional"
        ? "border-dashed border-caramel-ink text-espresso"
        : "border-dotted border-muted/70 text-muted";
  const dims = size === "lg" ? "h-[7.5rem] w-[7.5rem] border-[3px]" : size === "sm" ? "h-[3.4rem] w-[3.4rem] border-2" : "h-[4.6rem] w-[4.6rem] border-2";
  const fig = size === "lg" ? "text-[58px]" : size === "sm" ? "text-[25px]" : "text-[34px]";
  const sub = status === "definitive" ? label : status === "provisional" ? "Prov." : "Unrated";
  return (
    <span
      className={`inline-flex shrink-0 flex-col items-center justify-center rounded-full ${ring} ${dims} ${size === "lg" ? "-rotate-3" : ""}`}
      title={status === "provisional" ? "Provisional — not all categories are rated yet" : undefined}
    >
      <span className={`figure ${fig}`} data-testid={testId}>{fmtScore(value)}</span>
      <span className={`dept mt-0.5 ${size === "sm" ? "text-[9.5px]" : "text-[11px]"} ${status === "provisional" ? "text-caramel-ink" : "text-muted"}`} aria-hidden={size === "sm" ? true : undefined}>
        {sub}
      </span>
    </span>
  );
}

/** Larger seal for the detail page header (kept for API compatibility). */
export function ScoreBlock({ value, status, label = "Overall", size = "md" }: { value: number | null; status: RatingStatus; label?: string; size?: "md" | "lg" }) {
  return <OverallMark value={value} status={status} label={label} size={size === "lg" ? "lg" : "md"} />;
}

export function StatusTag({ status, rated, total, workRated }: { status: RatingStatus; rated: number; total: number; workRated?: number }) {
  const base = "dept inline-flex items-center gap-1 px-1.5 py-1 text-[12px] leading-none";
  if (status === "definitive")
    return (
      <span className={`${base} bg-sage-wash text-olive`} title="All six categories and all workability details rated">
        <Icon name="check" size={12} /> Fully rated
      </span>
    );
  if (status === "provisional") {
    const workOnly = rated === total && workRated !== undefined;
    return (
      <span
        className={`${base} border border-dashed border-caramel-ink bg-caramel-wash text-caramel-ink`}
        title={workOnly ? `All categories rated; ${workRated} of 6 workability details` : `${rated} of ${total} categories rated`}
      >
        Provisional · {workOnly ? `work ${workRated}/6` : `${rated} of ${total}`}
      </span>
    );
  }
  return (
    <span className={`${base} border border-line text-muted`} title="At least four categories are needed for a published score">
      Awaiting ratings · {rated} of {total}
    </span>
  );
}

/** Horizontal 0–10 bar in the category's colour. Missing values render as a
 *  crossed-through empty track labelled "Not rated" — never as a zero bar. */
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
  const fill = color ?? (category ? catColor(category) : "rgb(var(--olive))");
  return (
    <div className="grid grid-cols-[minmax(0,8.5rem)_1fr_3rem] items-center gap-3 py-2">
      <span className={`flex items-center gap-2 truncate text-[15px] ${emphasis ? "font-bold text-espresso" : "font-medium text-roast"}`}>
        {category && <CategoryDot k={category} />}
        {label}
      </span>
      <div className={`relative h-2.5 overflow-hidden rounded-[1px] ${rated ? "bg-track" : "unrated-track"}`} role="img" aria-label={rated ? `${label}: ${fmtScore(value)} out of 10` : `${label}: not rated`}>
        {rated && <div className="absolute inset-y-0 left-0" style={{ width: `${(value / 10) * 100}%`, background: fill }} />}
      </div>
      <span className={`figure text-right ${rated ? "text-[24px] text-espresso" : "text-[16px] font-semibold text-muted"}`}>{rated ? fmtScore(value) : "—"}</span>
      {(note || partial) && (
        <p className="col-span-3 -mt-1 text-[14px] leading-snug text-muted">
          {partial && <span className="font-semibold text-caramel-ink">{partial}</span>}
          {partial && note ? " · " : ""}
          {note}
        </p>
      )}
    </div>
  );
}

/**
 * The guide line — the product's signature. Six abbreviated columns, one per
 * category: the head names it, the figure is the score, and a short rule in the
 * category's colour grows with the score. Unrated is a dash over a crossed track.
 */
export function ScoreStrip({
  categories,
  workIncomplete = false,
  compact = false,
  showValues = true,
  valuesOnly = false,
  heads = true,
}: {
  categories: Record<PrimaryCategory, number | null>;
  workIncomplete?: boolean;
  compact?: boolean;
  showValues?: boolean;
  /** Kept for API compatibility: figures without column heads. */
  valuesOnly?: boolean;
  heads?: boolean;
}) {
  const showHeads = heads && !valuesOnly;
  return (
    <ul className={`grid grid-cols-6 ${compact ? "gap-x-2" : "gap-x-3"}`} aria-label="Category scores">
      {PRIMARY_CATEGORIES.map((k) => {
        const v = categories[k];
        const rated = isRated(v);
        return (
          <li key={k} className="min-w-0" title={`${CATEGORY_META[k].label}: ${rated ? fmtScore(v) : "not rated"}`}>
            {showHeads && (
              <span className="flex items-center gap-1 leading-none" aria-hidden="true">
                <CategoryGlyph k={k} size={12} />
                <span className="dept text-[12px] text-muted">{ABBR[k]}</span>
              </span>
            )}
            {showValues && (
              <span className={`figure mt-1 block ${compact ? "text-[22px]" : "text-[28px]"} ${rated ? "text-espresso" : "text-muted"}`}>
                <span className="sr-only">{CATEGORY_META[k].label} </span>
                {rated ? fmtScore(v) : "—"}
                {k === "workability" && rated && workIncomplete && <span className="text-caramel-ink" title="Not every workability detail is rated">*</span>}
              </span>
            )}
            <span className={`mt-1.5 block h-[3px] rounded-[1px] ${rated ? "bg-track" : "unrated-track"}`} aria-hidden="true">
              {rated && <span className="block h-full rounded-[1px]" style={{ width: `${Math.max(8, v * 10)}%`, background: catColor(k) }} />}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

/** The guide line at pocket size (phone rows): each measure's initial, its
 *  figure, and a short rule in its ink. Never colour alone. */
const INITIAL: Record<PrimaryCategory, string> = { coffee: "C", food: "F", atmosphere: "A", service: "S", value: "V", workability: "W" };
export function MiniLine({ categories }: { categories: Record<PrimaryCategory, number | null> }) {
  return (
    <span className="grid grid-cols-6 gap-2" role="img" aria-label={PRIMARY_CATEGORIES.map((k) => `${CATEGORY_META[k].label} ${isRated(categories[k]) ? fmtScore(categories[k]) : "not rated"}`).join(", ")}>
      {PRIMARY_CATEGORIES.map((k) => {
        const v = categories[k];
        return (
          <span key={k} className="block" aria-hidden="true">
            <span className="flex items-baseline gap-0.5 leading-none">
              <span className="dept text-[11px] text-muted">{INITIAL[k]}</span>
              <span className={`figure text-[16px] ${isRated(v) ? "text-espresso" : "text-muted"}`}>{isRated(v) ? fmtScore(v) : "–"}</span>
            </span>
            <span className={`mt-1 block h-[3px] ${isRated(v) ? "bg-track" : "unrated-track"}`}>
              {isRated(v) && <span className="block h-full" style={{ width: `${Math.max(8, v * 10)}%`, background: catColor(k) }} />}
            </span>
          </span>
        );
      })}
    </span>
  );
}

/** Category marker: the category's printed glyph (see Glyph.tsx). */
export function CategoryDot({ k, size = 12 }: { k: PrimaryCategory; size?: number }) {
  return <CategoryGlyph k={k} size={size + 2} />;
}
