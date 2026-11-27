"use client";

import { useEffect, useId, useState } from "react";
import { fmtScore, isRated, parseScoreInput } from "@/lib/scoring";
import type { Score } from "@/lib/types";

/** 0–10 score entry: slider for feel, number box for precision, and an
 *  explicit "Not rated" state that is distinct from zero. */
export default function ScoreInput({ label, hint, value, onChange, testId, color = "rgb(var(--olive))" }: { label: string; hint?: string; value: Score; onChange: (v: Score) => void; testId?: string; color?: string }) {
  const id = useId();
  const [text, setText] = useState(isRated(value) ? String(value) : "");
  useEffect(() => {
    setText(isRated(value) ? String(value) : "");
  }, [value]);
  const rated = isRated(value);
  return (
    <div className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 py-3" data-testid={testId}>
      <div className="min-w-0">
        <label htmlFor={`${id}-n`} className="flex items-center gap-2 font-serif text-[21px] leading-tight">
          <span className="inline-block h-2.5 w-2.5 shrink-0 rounded-[2px]" style={{ background: color }} aria-hidden="true" />
          {label}
        </label>
        {hint && <p className="mt-0.5 text-[14px] text-muted">{hint}</p>}
      </div>
      <div className="flex items-center gap-2">
        <input
          id={`${id}-n`}
          type="number"
          inputMode="decimal"
          min={0}
          max={10}
          step={0.1}
          className="input num !w-[4.75rem] text-right !text-[18px] font-bold"
          value={text}
          placeholder="—"
          onChange={(e) => setText(e.target.value)}
          onBlur={() => {
            const v = parseScoreInput(text);
            onChange(v);
            setText(isRated(v) ? String(v) : "");
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") (e.target as HTMLInputElement).blur();
          }}
          aria-describedby={`${id}-s`}
        />
        <button
          type="button"
          onClick={() => onChange(null)}
          disabled={!rated}
          className="min-h-[2.5rem] px-1 text-[14px] text-muted underline underline-offset-2 hover:text-espresso disabled:no-underline disabled:opacity-40"
        >
          Clear
        </button>
      </div>
      <div className="col-span-2 flex items-center gap-3">
        <input
          type="range"
          min={0}
          max={10}
          step={0.5}
          value={rated ? value : 5}
          onChange={(e) => onChange(Number(e.target.value))}
          className={`range w-full cursor-pointer ${rated ? "" : "opacity-40"}`}
          style={{ ["--fill" as string]: color, ["--pct" as string]: `${rated ? value * 10 : 0}%` }}
          aria-label={`${label} slider`}
        />
        <span id={`${id}-s`} className={`num w-16 shrink-0 text-right text-[14px] ${rated ? "text-muted" : "font-semibold text-caramel-ink"}`}>
          {rated ? <><span className="sr-only">{fmtScore(value)} </span>of 10</> : "Not rated"}
        </span>
      </div>
    </div>
  );
}
