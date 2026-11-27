"use client";

import { useState } from "react";
import { photoSrc } from "@/lib/api";
import type { Cafe } from "@/lib/types";

/** Colorways for photo-less cafes — chosen deterministically from the name. */
const PLATES = [
  { bg: "--terracotta", ink: "--cream", ring: "--ochre" },
  { bg: "--forest", ink: "--cream", ring: "--caramel" },
  { bg: "--ochre", ink: "--espresso", ring: "--terracotta" },
  { bg: "--cat-coffee", ink: "--crema", ring: "--ochre" },
  { bg: "--caramel", ink: "--espresso", ring: "--paper" },
  { bg: "--sage", ink: "--paper", ring: "--forest" },
];

function hash(s: string) {
  // FNV-1a: spreads similar names across colorways.
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h;
}

/**
 * Cafe photography: the first Google Places photo (proxied server-side so
 * the API key never reaches the browser). Without a photo, a bold
 * typographic plate in one of the brand colorways stands in.
 */
export default function CafeImage({
  cafe,
  photoName,
  width = 480,
  className = "",
  rounded = false,
  avoid,
}: {
  cafe: Pick<Cafe, "name" | "google">;
  photoName?: string | null;
  width?: number;
  className?: string;
  rounded?: boolean;
  /** CSS variable of a surrounding color the fallback plate must not match. */
  avoid?: string;
}) {
  const name = photoName === undefined ? cafe.google?.photos?.[0]?.name : photoName;
  const [failed, setFailed] = useState(false);
  const r = rounded ? "rounded" : "";
  if (name && !failed) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={photoSrc(name, width)} alt={cafe.name} loading="lazy" onError={() => setFailed(true)} className={`bg-stone object-cover ${r} ${className}`} />
    );
  }
  const h = hash(cafe.name);
  let plate = PLATES[h % PLATES.length];
  const clash = (bg: string) => bg === avoid || (avoid === "--forest" && bg === "--cat-coffee") || (avoid === "--cat-coffee" && bg === "--forest");
  for (let i = 1; avoid && clash(plate.bg) && i < PLATES.length; i++) plate = PLATES[(h + i) % PLATES.length];
  const initials = cafe.name
    .replace(/^(the|café|cafe)\s+/i, "")
    .split(/[\s&]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || "")
    .join("");
  const size = width >= 700 ? "text-[150px]" : width >= 400 ? "text-[84px]" : width >= 200 ? "text-[48px]" : "text-[26px]";
  const cx = 30 + (h % 45);
  const cy = 25 + ((h >> 4) % 50);
  return (
    <div className={`relative flex items-end justify-end overflow-hidden ${r} ${className}`} style={{ background: `rgb(var(${plate.bg}))` }} role="img" aria-label={`${cafe.name} (no photo)`}>
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <circle cx={cx} cy={cy} r="34" fill="none" stroke={`rgb(var(${plate.ring}))`} strokeOpacity="0.55" strokeWidth="2.4" strokeDasharray="190 24" transform={`rotate(${h % 360} ${cx} ${cy})`} />
        <circle cx={cx} cy={cy} r="24" fill="none" stroke={`rgb(var(${plate.ring}))`} strokeOpacity="0.3" strokeWidth="0.8" />
        <circle cx={(cx + 38) % 100} cy={(cy + 50) % 100} r="5" fill={`rgb(var(${plate.ring}))`} fillOpacity="0.8" />
      </svg>
      <span className={`relative px-[7%] pb-[3%] font-serif italic leading-[0.85] ${size}`} style={{ color: `rgb(var(${plate.ink}))` }}>
        {initials}
      </span>
    </div>
  );
}
