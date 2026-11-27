"use client";

import { useEffect, useId, useState } from "react";
import { fmtScore, isRated, parseScoreInput } from "@/lib/scoring";
import type { Score } from "@/lib/types";

/** 0–10 score entry: slider for feel, number box for precision, and an
 *  explicit "Not rated" state that is distinct from zero. */
export default function ScoreInput({ label, hint, value, onChange, testId }: { label: string; hint?: string; value: Score; onChange: (v: Score) => void; testId?: string }) {
  const id = useId();
  const [text, setText] = useState(isRated(value) ? String(value) : "");
  useEffect(() => {
    setText(isRated(value) ? String(value) : "");
  }, [value]);
  const rated = isRated(value);
  return (
    <div className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 py-3" data-testid={testId}>
      <div>
        <label htmlFor={`${id}-n`} className="text-[14.5px] font-medium">{label}</label>
        {hint && <p className="text-[12.5px] text-muted">{hint}</p>}
      </div>
      <div className="flex items-center gap-2">
        <input
          id={`${id}-n`}
          type="number"
          inputMode="decimal"
          min={0}
          max={10}
          step={0.1}
          className="input num !w-[4.5rem] text-right"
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
          className="text-[12px] text-muted underline underline-offset-2 hover:text-espresso disabled:no-underline disabled:opacity-40"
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
          className={`h-1.5 w-full cursor-pointer accent-[rgb(var(--sage-ink))] ${rated ? "" : "opacity-35"}`}
          aria-label={`${label} slider`}
        />
        <span id={`${id}-s`} className={`num w-16 text-right text-[13px] ${rated ? "font-semibold" : "text-muted"}`}>
          {rated ? `${fmtScore(value)} / 10` : "Not rated"}
        </span>
      </div>
    </div>
  );
}
