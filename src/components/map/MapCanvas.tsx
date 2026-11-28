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
          ? "The street map couldn't load, so this is a simplified map. Distances are still exact."
          : "A simplified map: the street map isn't connected in this copy. Distances are exact."
      }
    />
  );
}

export type { MapPoint } from "./types";
