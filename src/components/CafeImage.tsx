"use client";

import { useState } from "react";
import { photoSrc } from "@/lib/api";
import { CATEGORY_META } from "@/lib/categories";
import { DIRECT_CATEGORIES, type Cafe, type DirectCategory } from "@/lib/types";
import CategoryGlyph from "./Glyph";

type ImageCafe = Pick<Cafe, "name" | "google"> & Partial<Pick<Cafe, "ratings">>;

/** True when the cafe has a real photograph to show. */
export const hasPhoto = (cafe: Pick<Cafe, "google">) => !!cafe.google?.photos?.[0]?.name;

/** The cafe's strongest directly rated measure, if any. */
function strongest(cafe: ImageCafe): { k: DirectCategory; v: number } | null {
  const r = cafe.ratings;
  if (!r) return null;
  let best: { k: DirectCategory; v: number } | null = null;
  for (const k of DIRECT_CATEGORIES) {
    const v = r[k];
    if (typeof v === "number" && (!best || v > best.v)) best = { k, v };
  }
  return best;
}

/**
 * Cafe photography: the first Google Places photo (proxied server-side so the
 * API key never reaches the browser). Without one, a typographic plate stands
 * in: the cafe's strongest measure as its printed glyph and name, over a
 * sparing halftone. It informs; it never pretends to be a picture of the cafe.
 */
export default function CafeImage({
  cafe,
  photoName,
  width = 480,
  className = "",
  rounded = false,
}: {
  cafe: ImageCafe;
  photoName?: string | null;
  width?: number;
  className?: string;
  rounded?: boolean;
  /** Deprecated; accepted and ignored. */
  avoid?: string;
}) {
  const name = photoName === undefined ? cafe.google?.photos?.[0]?.name : photoName;
  const [failed, setFailed] = useState(false);
  const r = rounded ? "rounded" : "";
  if (name && !failed) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={photoSrc(name, width)} alt={cafe.name} loading="lazy" onError={() => setFailed(true)} className={`bg-sage-wash object-cover ${r} ${className}`} />
    );
  }
  const top = strongest(cafe);
  const big = width >= 400;
  const glyph = width >= 700 ? 120 : width >= 400 ? 72 : width >= 200 ? 34 : 22;
  return (
    <div className={`relative flex overflow-hidden bg-sage-wash ${big ? "items-end p-[6%]" : "items-center justify-center"} ${r} ${className}`} role="img" aria-label={`${cafe.name}: no photo yet${top ? `; strongest at ${CATEGORY_META[top.k].label.toLowerCase()}` : ""}`}>
      <div className="halftone halftone-fade absolute inset-0 opacity-50" aria-hidden="true" />
      {top ? (
        <div className={`relative ${big ? "flex w-full items-end justify-between gap-4" : ""}`} aria-hidden="true">
          {big && (
            <p className="voice max-w-[70%] text-[clamp(1.25rem,2.4vw,2rem)] leading-[1.05] text-espresso">
              Strongest at <br />
              <span className="font-semibold">{CATEGORY_META[top.k].label.toLowerCase()}</span>
            </p>
          )}
          <CategoryGlyph k={top.k} size={glyph} />
        </div>
      ) : (
        <p className={`voice relative text-center leading-tight text-roast ${big ? "w-full text-[24px]" : "text-[13px]"}`} aria-hidden="true">
          {big ? "No photo, no ratings yet" : "Unrated"}
        </p>
      )}
    </div>
  );
}
