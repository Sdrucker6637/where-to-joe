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
    "pointer-events-auto flex items-center justify-center rounded-sm border-2 font-sans text-[13px] font-bold leading-none transition-transform num focus:outline-none focus-visible:ring-2 focus-visible:ring-terracotta focus-visible:ring-offset-1";
  const unscored = p.kind === "journal" && !p.label;
  const size = p.kind === "journal" && !unscored ? "h-7 min-w-[2.5rem] px-1.5" : unscored ? "h-4 w-4" : "h-4 w-4 rounded-full";
  let tone: string;
  if (selected) tone = "z-30 scale-125 border-paper bg-espresso text-sage shadow-float";
  else if (unscored) tone = `${hovered ? "z-20 scale-125" : "z-10"} border-olive bg-sage-wash`;
  else if (p.kind === "journal")
    tone = p.provisional
      ? `${hovered ? "z-20 scale-110" : "z-10"} border-dashed border-caramel-ink bg-caramel-wash text-espresso`
      : `${hovered ? "z-20 scale-110 bg-olive-ink" : "z-10 bg-olive"} border-paper text-paper shadow-[0_2px_6px_rgb(42_31_23/0.3)]`;
  else tone = `${hovered ? "z-20 scale-125 bg-sage" : "bg-paper"} border-sage-deep`;
  return `${base} ${size} ${tone}`;
}
