"use client";

import { useState } from "react";
import { useCafes } from "@/lib/cafes-context";
import { useCompare } from "@/lib/compare-context";
import type { Cafe } from "@/lib/types";
import Icon from "./Icon";

export function SaveButton({ cafe, variant = "icon" }: { cafe: Cafe; variant?: "icon" | "full" }) {
  const { setSaved } = useCafes();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(false);
  const label = cafe.saved ? `Remove ${cafe.name} from saved` : `Save ${cafe.name}`;
  async function toggle(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    setBusy(true);
    setErr(false);
    try {
      await setSaved(cafe.id, !cafe.saved);
    } catch (x) {
      console.error(x);
      setErr(true);
    } finally {
      setBusy(false);
    }
  }
  if (variant === "full")
    return (
      <button onClick={toggle} disabled={busy} aria-pressed={cafe.saved} className={cafe.saved ? "btn-secondary btn-sm !border-sage-ink !bg-sage-wash" : "btn-secondary btn-sm"}>
        <Icon name="bookmark" filled={cafe.saved} className={cafe.saved ? "text-sage-ink" : ""} />
        {err ? "Couldn't save — retry" : cafe.saved ? "Saved" : "Save"}
      </button>
    );
  return (
    <button
      onClick={toggle}
      disabled={busy}
      aria-pressed={cafe.saved}
      aria-label={label}
      title={err ? "Couldn't update — try again" : label}
      className={`rounded p-1.5 transition-colors hover:bg-stone ${cafe.saved ? "text-sage-ink" : "text-muted hover:text-espresso"} ${err ? "text-danger" : ""}`}
    >
      <Icon name="bookmark" size={17} filled={cafe.saved} />
    </button>
  );
}

export function CompareToggle({ cafe, variant = "icon" }: { cafe: Cafe; variant?: "icon" | "full" }) {
  const { has, toggle, full } = useCompare();
  const on = has(cafe.id);
  const disabled = !on && full;
  const label = on ? `Remove ${cafe.name} from compare` : disabled ? "Compare is full (4 cafes)" : `Add ${cafe.name} to compare`;
  const onClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    toggle(cafe.id);
  };
  if (variant === "full")
    return (
      <button onClick={onClick} disabled={disabled} aria-pressed={on} className={on ? "btn-secondary btn-sm !border-sage-ink !bg-sage-wash" : "btn-secondary btn-sm"} title={label}>
        <Icon name={on ? "check" : "compare"} /> {on ? "Comparing" : "Compare"}
      </button>
    );
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      aria-pressed={on}
      aria-label={label}
      title={label}
      className={`rounded p-1.5 transition-colors hover:bg-stone disabled:opacity-40 ${on ? "text-sage-ink" : "text-muted hover:text-espresso"}`}
    >
      <Icon name={on ? "check" : "compare"} size={17} />
    </button>
  );
}
