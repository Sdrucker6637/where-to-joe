"use client";

import { useState } from "react";
import GoogleMapCanvas from "./GoogleMapCanvas";
import SchematicMap from "./SchematicMap";
import type { MapCanvasProps } from "./types";

const KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || "";

export default function MapCanvas(props: MapCanvasProps) {
  const [failed, setFailed] = useState<string | null>(null);
  if (KEY && !failed) return <GoogleMapCanvas {...props} apiKey={KEY} onFail={(e) => setFailed(e.message)} />;
  return (
    <SchematicMap
      {...props}
      notice={
        failed
          ? "Google Maps couldn't load — showing a schematic view. Distances are still exact."
          : "Schematic view — set NEXT_PUBLIC_GOOGLE_MAPS_API_KEY for the full Google map."
      }
    />
  );
}

export type { MapPoint } from "./types";
