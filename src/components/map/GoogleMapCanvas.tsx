"use client";

import { useEffect, useRef, useState } from "react";
import { loadGoogleMaps, MAP_STYLES } from "./loadGoogleMaps";
import { markerClass, type MapCanvasProps, type MapPoint } from "./types";

type Overlay = google.maps.OverlayView & { el: HTMLButtonElement; point: MapPoint; setPoint: (p: MapPoint) => void };

/** HTML markers via OverlayView: full control over styling and accessible
 *  buttons, without requiring a cloud Map ID. */
function makeOverlay(g: typeof google, point: MapPoint, onClick: (id: string) => void): Overlay {
  class HtmlMarker extends g.maps.OverlayView {
    el: HTMLButtonElement;
    point: MapPoint;
    constructor(p: MapPoint) {
      super();
      this.point = p;
      this.el = document.createElement("button");
      this.el.type = "button";
      this.el.style.position = "absolute";
      this.el.style.transform = "translate(-50%, -50%)";
      this.el.addEventListener("click", (e) => {
        e.stopPropagation();
        onClick(this.point.id);
      });
    }
    setPoint(p: MapPoint) {
      this.point = p;
      this.el.setAttribute("aria-label", `${p.name}${p.label ? `, ${p.label}` : ", not yet rated"}`);
      this.el.dataset.markerId = p.id;
      this.el.textContent = p.kind === "journal" ? p.label : "";
    }
    onAdd() {
      this.setPoint(this.point);
      this.getPanes()?.overlayMouseTarget.appendChild(this.el);
    }
    draw() {
      const pos = this.getProjection()?.fromLatLngToDivPixel(new g.maps.LatLng(this.point.lat, this.point.lng));
      if (pos) {
        this.el.style.left = `${pos.x}px`;
        this.el.style.top = `${pos.y}px`;
      }
    }
    onRemove() {
      this.el.remove();
    }
  }
  return new HtmlMarker(point) as Overlay;
}

export default function GoogleMapCanvas({ center, radiusMeters, points, selectedId, hoveredId, onSelect, apiKey, onFail }: MapCanvasProps & { apiKey: string; onFail: (e: Error) => void }) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<google.maps.Map | null>(null);
  const g = useRef<typeof google | null>(null);
  const circle = useRef<google.maps.Circle | null>(null);
  const origin = useRef<google.maps.Marker | null>(null);
  const overlays = useRef(new Map<string, Overlay>());
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    loadGoogleMaps(apiKey)
      .then((gg) => {
        if (cancelled || !el.current) return;
        g.current = gg;
        map.current = new gg.maps.Map(el.current, {
          center,
          zoom: 15,
          styles: MAP_STYLES,
          disableDefaultUI: true,
          zoomControl: true,
          gestureHandling: "greedy",
          clickableIcons: false,
        });
        map.current.addListener("click", () => onSelectRef.current(null));
        setReady(true);
      })
      .catch((e) => !cancelled && onFail(e));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [apiKey]);

  // Origin + radius ring; refit when the starting point or radius changes.
  useEffect(() => {
    const gg = g.current;
    const m = map.current;
    if (!ready || !gg || !m) return;
    circle.current?.setMap(null);
    origin.current?.setMap(null);
    circle.current = new gg.maps.Circle({
      map: m,
      center,
      radius: radiusMeters,
      strokeColor: "#4F624A",
      strokeOpacity: 0.55,
      strokeWeight: 1,
      fillColor: "#82977D",
      fillOpacity: 0.06,
      clickable: false,
    });
    origin.current = new gg.maps.Marker({
      map: m,
      position: center,
      title: `Starting point: ${center.label}`,
      icon: { path: gg.maps.SymbolPath.CIRCLE, scale: 6, fillColor: "#292D28", fillOpacity: 1, strokeColor: "#F7F6F0", strokeWeight: 3 },
      zIndex: 1000,
    });
    const b = circle.current.getBounds();
    if (b) m.fitBounds(b, 24);
  }, [ready, center.lat, center.lng, center.label, radiusMeters]); // eslint-disable-line react-hooks/exhaustive-deps

  // Sync markers with points.
  useEffect(() => {
    const gg = g.current;
    const m = map.current;
    if (!ready || !gg || !m) return;
    const next = new Set(points.map((p) => p.id));
    for (const [id, o] of overlays.current) {
      if (!next.has(id)) {
        o.setMap(null);
        overlays.current.delete(id);
      }
    }
    for (const p of points) {
      const existing = overlays.current.get(p.id);
      if (existing) {
        existing.setPoint(p);
        existing.draw();
      } else {
        const o = makeOverlay(gg, p, (id) => onSelectRef.current(id));
        o.setMap(m);
        overlays.current.set(p.id, o);
      }
    }
  }, [ready, points]);

  // Styling for selection/hover.
  useEffect(() => {
    for (const [id, o] of overlays.current) {
      o.el.className = markerClass(o.point, id === selectedId, id === hoveredId);
      o.el.style.zIndex = id === selectedId ? "30" : id === hoveredId ? "20" : o.point.kind === "journal" ? "10" : "5";
      o.el.setAttribute("aria-pressed", String(id === selectedId));
    }
  }, [selectedId, hoveredId, points, ready]);

  // Keep the selected cafe in view.
  useEffect(() => {
    const m = map.current;
    const p = points.find((x) => x.id === selectedId);
    if (!ready || !m || !p) return;
    const b = m.getBounds();
    if (b && !b.contains({ lat: p.lat, lng: p.lng })) m.panTo({ lat: p.lat, lng: p.lng });
  }, [selectedId, ready, points]);

  return <div ref={el} className="h-full w-full bg-stone" aria-label="Map of nearby cafes" role="region" data-testid="google-map" />;
}
