"use client";

let promise: Promise<typeof google> | null = null;

/** Loads the Maps JavaScript API once. The browser key must be restricted
 *  by HTTP referrer in Google Cloud — it is a public key by design. */
export function loadGoogleMaps(key: string): Promise<typeof google> {
  if (typeof window === "undefined") return Promise.reject(new Error("no window"));
  if (window.google?.maps?.OverlayView) return Promise.resolve(window.google);
  if (promise) return promise;
  promise = new Promise((resolve, reject) => {
    const cb = `__wtjMapsReady${Date.now()}`;
    (window as unknown as Record<string, unknown>)[cb] = () => resolve(window.google);
    const s = document.createElement("script");
    s.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(key)}&v=weekly&callback=${cb}`;
    s.async = true;
    s.onerror = () => {
      promise = null;
      reject(new Error("Google Maps failed to load"));
    };
    document.head.appendChild(s);
  });
  return promise;
}

/** Quiet, ivory-toned basemap so sage markers carry the page. */
export const MAP_STYLES: google.maps.MapTypeStyle[] = [
  { elementType: "geometry", stylers: [{ color: "#efebdc" }] },
  { elementType: "labels.text.fill", stylers: [{ color: "#6b6150" }] },
  { elementType: "labels.text.stroke", stylers: [{ color: "#f6f1e4" }] },
  { featureType: "poi", stylers: [{ visibility: "off" }] },
  { featureType: "poi.park", stylers: [{ visibility: "on" }] },
  { featureType: "poi.park", elementType: "geometry", stylers: [{ color: "#d6dfc6" }] },
  { featureType: "poi.park", elementType: "labels", stylers: [{ visibility: "off" }] },
  { featureType: "road", elementType: "geometry", stylers: [{ color: "#fbf8f0" }] },
  { featureType: "road", elementType: "geometry.stroke", stylers: [{ color: "#ddd8c4" }] },
  { featureType: "road.highway", elementType: "geometry", stylers: [{ color: "#e6e0cf" }] },
  { featureType: "road", elementType: "labels.icon", stylers: [{ visibility: "off" }] },
  { featureType: "transit", stylers: [{ visibility: "off" }] },
  { featureType: "water", elementType: "geometry", stylers: [{ color: "#c7d6cf" }] },
  { featureType: "water", elementType: "labels.text.fill", stylers: [{ color: "#435029" }] },
  { featureType: "administrative.neighborhood", elementType: "labels.text.fill", stylers: [{ color: "#594636" }] },
];
