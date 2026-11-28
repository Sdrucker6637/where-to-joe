"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { geocode, ApiError } from "@/lib/api";
import { RADIUS_OPTIONS_MI } from "@/lib/geo";
import { DEFAULT_LOCATION, useLocation } from "@/lib/location-context";
import type { PlaceResult } from "@/lib/types";
import Icon from "./Icon";

export function RadiusControl({ compact = false }: { compact?: boolean }) {
  const { radiusMi, setRadius } = useLocation();
  return (
    <div role="radiogroup" aria-label="Search radius" className="inline-flex divide-x divide-espresso/20 border border-espresso/40">
      {RADIUS_OPTIONS_MI.map((r) => (
        <button
          key={r}
          type="button"
          role="radio"
          aria-checked={radiusMi === r}
          onClick={() => setRadius(r)}
          className={`figure min-h-[2.25rem] px-2.5 text-[17px] transition-colors ${
            radiusMi === r ? "bg-olive text-paper" : "text-roast hover:bg-sage-wash"
          } ${compact ? "px-2" : ""}`}
        >
          {compact ? r : `${r} mi`}
          {compact && <span className="sr-only"> miles</span>}
        </button>
      ))}
      {compact && <span className="dept self-center px-2 text-[13px] text-muted" aria-hidden="true">mi</span>}
    </div>
  );
}

/** Full location chooser: search, device location, saved places, radius. */
export function LocationPanel({ onDone }: { onDone?: () => void }) {
  const loc = useLocation();
  const [q, setQ] = useState("");
  const [results, setResults] = useState<PlaceResult[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [saveLabel, setSaveLabel] = useState("");
  const inputId = useId();
  const prevStatus = useRef(loc.deviceStatus);

  useEffect(() => {
    // Close once a device fix lands.
    if (prevStatus.current === "locating" && loc.deviceStatus === "idle") onDone?.();
    prevStatus.current = loc.deviceStatus;
  }, [loc.deviceStatus, onDone]);

  async function search(e: FormEvent) {
    e.preventDefault();
    if (!q.trim()) return;
    setBusy(true);
    setErr(null);
    try {
      const r = await geocode(q.trim(), loc.location);
      setResults(r.filter((x) => x.lat !== null && x.lng !== null));
    } catch (e) {
      setResults(null);
      setErr(e instanceof ApiError ? e.message : "Location search failed.");
    } finally {
      setBusy(false);
    }
  }

  function choose(p: PlaceResult) {
    loc.setLocation({
      id: `q_${p.placeId}`,
      label: p.name || p.address,
      address: p.address,
      lat: p.lat as number,
      lng: p.lng as number,
      source: "search",
    });
    setResults(null);
    setQ("");
    onDone?.();
  }

  const deviceMsg: Record<string, string> = {
    locating: "Finding you…",
    denied: "Location permission was denied — search for an address instead.",
    unavailable: "This browser can't share its location — search for an address instead.",
    error: "Couldn't get your location. Try again or search for an address.",
  };

  return (
    <div className="space-y-5">
      <div>
        <p className="text-[14px] text-muted">Distances are measured from</p>
        <p className="mt-0.5 font-serif text-[28px] italic leading-[1.05]" data-testid="current-location">{loc.location.label}</p>
        {loc.location.address && loc.location.address !== loc.location.label && (
          <p className="mt-0.5 text-[14px] text-muted">{loc.location.address}</p>
        )}
      </div>

      <form onSubmit={search} className="space-y-2" role="search">
        <label htmlFor={inputId} className="block text-[14px] font-semibold text-espresso">Start somewhere else</label>
        <div className="flex gap-2">
          <input
            id={inputId}
            className="input"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Address, landmark, business, neighborhood or city"
            autoComplete="off"
          />
          <button className="btn-primary shrink-0" disabled={busy || !q.trim()}>
            {busy ? "…" : "Find"}
          </button>
        </div>
        {err && <p role="alert" className="text-[14px] text-danger">{err}</p>}
        {results && results.length === 0 && <p className="text-[14px] text-muted">No matching places. Try adding a city.</p>}
        {results && results.length > 0 && (
          <ul className="divide-y divide-line border border-line bg-paper-raised" aria-label="Location results">
            {results.map((p) => (
              <li key={p.placeId}>
                <button type="button" onClick={() => choose(p)} className="flex w-full items-start gap-2 px-3 py-2.5 text-left hover:bg-sage-wash">
                  <Icon name="pin" className="mt-0.5 shrink-0 text-olive" />
                  <span>
                    <span className="block text-[15px] font-medium">{p.name}</span>
                    <span className="block text-[13px] text-muted">{p.address}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </form>

      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className="btn-secondary btn-sm" onClick={loc.useDeviceLocation} disabled={loc.deviceStatus === "locating"}>
          <Icon name="locate" /> Use my current location
        </button>
        {loc.location.source !== "default" && (
          <button type="button" className="btn-ghost btn-sm" onClick={() => { loc.setLocation(DEFAULT_LOCATION); onDone?.(); }}>
            Reset to {DEFAULT_LOCATION.label}
          </button>
        )}
      </div>
      {deviceMsg[loc.deviceStatus] && (
        <p role="status" className={`text-[14px] ${loc.deviceStatus === "locating" ? "text-muted" : "text-danger"}`}>
          {deviceMsg[loc.deviceStatus]}
        </p>
      )}

      <div>
        <p className="mb-2 text-[14px] font-semibold text-espresso">How far to look</p>
        <RadiusControl />
      </div>

      <div className="border-t border-line pt-4">
        <p className="mb-2 text-[14px] font-semibold text-espresso">Saved starting points</p>
        {loc.saved.length === 0 && <p className="mb-2 text-[14px] text-muted">Save places you start from often: home, the office, a favorite park.</p>}
        <ul className="mb-3 space-y-1">
          {loc.saved.map((s) => {
            const active = Math.abs(s.lat - loc.location.lat) < 1e-5 && Math.abs(s.lng - loc.location.lng) < 1e-5;
            return (
              <li key={s.id} className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => { loc.setLocation(s); onDone?.(); }}
                  className={`min-h-[2.5rem] flex-1 truncate rounded-sm px-2.5 text-left text-[15px] hover:bg-sage-wash ${active ? "bg-olive font-semibold text-paper hover:bg-olive" : ""}`}
                  aria-current={active ? "true" : undefined}
                >
                  {s.label}
                </button>
                <button type="button" className="btn-ghost btn-sm !px-1.5" onClick={() => loc.removeSaved(s.id)} aria-label={`Remove saved location ${s.label}`}>
                  <Icon name="close" size={14} />
                </button>
              </li>
            );
          })}
        </ul>
        {!loc.isSaved(loc.location) && (
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              loc.saveCurrent(saveLabel.trim() || undefined);
              setSaveLabel("");
            }}
          >
            <input
              className="input !py-1.5"
              value={saveLabel}
              onChange={(e) => setSaveLabel(e.target.value)}
              placeholder={`Name (e.g. Office) — ${loc.location.label}`}
              aria-label="Name for saved location"
            />
            <button className="btn-secondary btn-sm shrink-0">Save current</button>
          </form>
        )}
      </div>
    </div>
  );
}

/** Header chip that opens the location panel. */
export default function LocationPicker({ align = "right" }: { align?: "left" | "right" }) {
  const { location, radiusMi } = useLocation();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, [open]);

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="dialog"
        className="group inline-flex min-h-[2.25rem] min-w-0 max-w-full items-baseline gap-1.5 text-[14px] leading-none text-roast md:min-h-0 md:max-w-[22rem]"
        data-testid="location-chip"
      >
        <span className="shrink-0">From</span>
        <span className="truncate font-serif text-[17px] italic leading-tight text-espresso underline decoration-sage-deep decoration-dotted decoration-2 underline-offset-[5px] group-hover:decoration-olive">{location.label}</span>
        <span className="num shrink-0 text-muted">· {radiusMi} mi</span>
        <Icon name="chevronDown" size={13} className="shrink-0 translate-y-[2px]" />
      </button>
      {open && (
        <div
          role="dialog"
          aria-label="Choose starting location"
          className={`fixed inset-x-3 top-[4.5rem] z-50 max-h-[80vh] overflow-y-auto border-t-[3px] border-espresso bg-paper p-5 shadow-float sm:absolute sm:inset-x-auto sm:top-full sm:mt-2 sm:w-[25rem] ${
            align === "right" ? "sm:right-0" : "sm:left-0"
          }`}
        >
          <LocationPanel onDone={() => setOpen(false)} />
        </div>
      )}
    </div>
  );
}
