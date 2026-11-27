export interface MapPoint {
  id: string;
  lat: number;
  lng: number;
  name: string;
  /** "journal" = rated/saved in Where to Joe?; "google" = unrated Google result */
  kind: "journal" | "google";
  /** Short marker label, e.g. "8.7" — empty for unrated. */
  label: string;
  provisional?: boolean;
}

export interface MapCanvasProps {
  center: { lat: number; lng: number; label: string };
  radiusMeters: number;
  points: MapPoint[];
  selectedId: string | null;
  hoveredId: string | null;
  onSelect: (id: string | null) => void;
}

export function markerClass(p: MapPoint, selected: boolean, hovered: boolean) {
  const base =
    "pointer-events-auto flex items-center justify-center rounded-full border-2 font-sans text-[12.5px] font-extrabold leading-none transition-transform num focus:outline-none focus-visible:ring-2 focus-visible:ring-espresso focus-visible:ring-offset-1";
  const unscored = p.kind === "journal" && !p.label;
  const size = p.kind === "journal" && !unscored ? "h-8 min-w-[2.4rem] px-1.5" : unscored ? "h-4 w-4" : "h-3.5 w-3.5";
  let tone: string;
  if (selected) tone = "z-30 scale-125 border-cream bg-espresso text-ochre shadow-[3px_3px_0_rgb(var(--terracotta))]";
  else if (unscored) tone = `${hovered ? "z-20 scale-125" : "z-10"} border-terracotta bg-terracotta-wash`;
  else if (p.kind === "journal")
    tone = p.provisional
      ? `${hovered ? "z-20 scale-110" : "z-10"} border-espresso bg-ochre text-espresso shadow-[2px_2px_0_rgb(var(--espresso))]`
      : `${hovered ? "z-20 scale-110 bg-terracotta-ink" : "z-10 bg-terracotta"} border-cream text-paper shadow-[2px_2px_0_rgb(var(--espresso))]`;
  else tone = `${hovered ? "z-20 scale-125 bg-forest" : "bg-paper"} border-forest`;
  return `${base} ${size} ${tone}`;
}
