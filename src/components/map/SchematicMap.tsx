"use client";

import { METERS_PER_MILE } from "@/lib/geo";
import { markerClass, type MapCanvasProps } from "./types";

/**
 * Tile-free fallback used when no Maps browser key is configured (or Google
 * Maps fails to load). Projects points around the starting location so
 * every map interaction — markers, selection, radius — still works.
 */
export default function SchematicMap({ center, radiusMeters, points, selectedId, hoveredId, onSelect, notice }: MapCanvasProps & { notice: string }) {
  // Equirectangular projection; the radius circle spans 84% of the shorter side.
  const mPerDegLat = 111320;
  const mPerDegLng = 111320 * Math.cos((center.lat * Math.PI) / 180);
  const span = radiusMeters / 0.42; // meters across the shorter side
  const pos = (lat: number, lng: number) => ({
    x: 50 + (((lng - center.lng) * mPerDegLng) / span) * 100,
    y: 50 - (((lat - center.lat) * mPerDegLat) / span) * 100,
  });
  const rings = [0.5, 1].map((f) => f * 42);
  const gridMiles = radiusMeters / METERS_PER_MILE;

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#f6ecdb]" onClick={() => onSelect(null)} role="region" aria-label="Schematic map of nearby cafes" data-testid="schematic-map">
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="relative aspect-square h-full max-h-full max-w-full" style={{ width: "min(100%, 100vh)" }}>
          <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" aria-hidden="true">
            <defs>
              <pattern id="grid" width="5" height="5" patternUnits="userSpaceOnUse">
                <path d="M5 0H0V5" fill="none" stroke="#ead9bd" strokeWidth="0.25" />
              </pattern>
            </defs>
            <rect width="100" height="100" fill="url(#grid)" />
            <circle cx="50" cy="50" r={rings[1]} fill="rgb(222 164 58 / 0.1)" stroke="#BE4F27" strokeOpacity="0.75" strokeWidth="0.45" />
            <circle cx="50" cy="50" r={rings[0]} fill="none" stroke="#BE4F27" strokeOpacity="0.35" strokeWidth="0.25" strokeDasharray="1 1" />
            <text x="50" y={50 - rings[1] - 1.2} textAnchor="middle" fontSize="2.4" fontWeight="700" fill="#a03d1a">{gridMiles} mi</text>
            <circle cx="50" cy="50" r="1.3" fill="#2A1A12" stroke="#FBF4E8" strokeWidth="0.6" />
          </svg>
          {points.map((p) => {
            const { x, y } = pos(p.lat, p.lng);
            if (x < -5 || x > 105 || y < -5 || y > 105) return null;
            return (
              <button
                key={p.id}
                type="button"
                data-marker-id={p.id}
                aria-pressed={p.id === selectedId}
                aria-label={`${p.name}${p.label ? `, ${p.label}` : ", not yet rated"}`}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelect(p.id);
                }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 ${markerClass(p, p.id === selectedId, p.id === hoveredId)}`}
                style={{ left: `${x}%`, top: `${y}%`, zIndex: p.id === selectedId ? 30 : p.id === hoveredId ? 20 : p.kind === "journal" ? 10 : 5 }}
              >
                {p.kind === "journal" ? p.label : ""}
              </button>
            );
          })}
        </div>
      </div>
      <p className="pointer-events-none absolute left-3 top-3 max-w-[18rem] border border-espresso/20 bg-paper/95 px-2.5 py-1.5 text-[11.5px] leading-snug text-roast">
        {notice}
      </p>
    </div>
  );
}
