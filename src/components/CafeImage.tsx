"use client";

import { useState } from "react";
import { photoSrc } from "@/lib/api";
import type { Cafe } from "@/lib/types";

/**
 * Cafe photography: the first Google Places photo (proxied server-side so
 * the API key never reaches the browser), falling back to a quiet
 * typographic plate when there is no photo or it fails to load.
 */
export default function CafeImage({
  cafe,
  photoName,
  width = 480,
  className = "",
  rounded = true,
}: {
  cafe: Pick<Cafe, "name" | "google">;
  photoName?: string | null;
  width?: number;
  className?: string;
  rounded?: boolean;
}) {
  const name = photoName === undefined ? cafe.google?.photos?.[0]?.name : photoName;
  const [failed, setFailed] = useState(false);
  const r = rounded ? "rounded" : "";
  if (name && !failed) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={photoSrc(name, width)}
        alt={`${cafe.name}`}
        loading="lazy"
        onError={() => setFailed(true)}
        className={`bg-stone object-cover ${r} ${className}`}
      />
    );
  }
  const initials = cafe.name
    .replace(/^the\s+/i, "")
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || "")
    .join("");
  return (
    <div
      className={`relative flex items-center justify-center overflow-hidden bg-crema text-sage-ink ${r} ${className}`}
      role="img"
      aria-label={`${cafe.name} (no photo)`}
    >
      <svg className="absolute inset-0 h-full w-full opacity-[0.35]" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <circle cx="72" cy="30" r="26" fill="none" stroke="rgb(var(--sage))" strokeWidth="0.8" />
        <circle cx="72" cy="30" r="19" fill="none" stroke="rgb(var(--sage))" strokeWidth="0.4" />
      </svg>
      <span className={`relative font-serif italic ${width >= 700 ? "text-7xl" : width >= 400 ? "text-4xl" : "text-2xl"}`}>{initials}</span>
    </div>
  );
}
