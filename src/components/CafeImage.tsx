"use client";

import { useState } from "react";
import { photoSrc } from "@/lib/api";
import type { Cafe } from "@/lib/types";

/** Initials for the monogram: skip a leading article or "cafe". */
function initials(name: string) {
  return name
    .replace(/^(the|café|cafe)\s+/i, "")
    .split(/[\s&]+/)
    .filter((w) => /[A-Za-z]/.test(w))
    .slice(0, 2)
    .map((w) => w.match(/[A-Za-z]/)?.[0]?.toUpperCase() || "")
    .join("");
}

/**
 * Cafe photography: the first Google Places photo (proxied server-side so the
 * API key never reaches the browser). Without a photo, a quiet monogram on the
 * sage field stands in. It never pretends to depict the cafe, and it never
 * borrows a category colour.
 */
export default function CafeImage({
  cafe,
  photoName,
  width = 480,
  className = "",
  rounded = false,
}: {
  cafe: Pick<Cafe, "name" | "google">;
  photoName?: string | null;
  width?: number;
  className?: string;
  rounded?: boolean;
  /** Deprecated: fallback plates no longer use colour. Accepted and ignored. */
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
  const size = width >= 700 ? "text-[72px]" : width >= 400 ? "text-[44px]" : width >= 200 ? "text-[26px]" : "text-[17px]";
  return (
    <div
      className={`relative flex items-center justify-center overflow-hidden bg-sage-wash ${r} ${className}`}
      role="img"
      aria-label={`${cafe.name} (no photo yet)`}
    >
      <span className="absolute inset-[6%] border border-sage-deep/35" aria-hidden="true" />
      <span className={`relative font-serif leading-none text-olive/80 ${size}`} aria-hidden="true">
        {initials(cafe.name)}
      </span>
    </div>
  );
}
