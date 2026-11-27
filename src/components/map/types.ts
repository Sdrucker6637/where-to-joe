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
    "pointer-events-auto flex items-center justify-center rounded-full border font-sans text-[11.5px] font-semibold leading-none transition-transform num focus:outline-none focus-visible:ring-2 focus-visible:ring-espresso focus-visible:ring-offset-1";
  const unscored = p.kind === "journal" && !p.label;
  const size = p.kind === "journal" && !unscored ? "h-7 min-w-[2.1rem] px-1.5" : unscored ? "h-4 w-4" : "h-3.5 w-3.5";
  let tone: string;
  if (selected) tone = "z-30 scale-125 border-espresso bg-espresso text-ivory shadow-[0_2px_8px_rgb(41_45_40/0.35)]";
  else if (unscored) tone = `${hovered ? "z-20 scale-125" : "z-10"} border-2 border-sage bg-sage-wash`;
  else if (p.kind === "journal")
    tone = `${hovered ? "z-20 scale-110 bg-sage-ink" : "z-10 bg-sage"} border-paper text-paper shadow-[0_1px_3px_rgb(41_45_40/0.3)] ${p.provisional ? "!bg-paper !text-clay !border-clay" : ""}`;
  else tone = `${hovered ? "z-20 scale-125 bg-sage" : "bg-paper"} border-sage-ink`;
  return `${base} ${size} ${tone}`;
}
