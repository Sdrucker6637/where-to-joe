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
  { elementType: "geometry", stylers: [{ color: "#f6ecdb" }] },
  { elementType: "labels.text.fill", stylers: [{ color: "#7a6050" }] },
  { elementType: "labels.text.stroke", stylers: [{ color: "#fbf4e8" }] },
  { featureType: "poi", stylers: [{ visibility: "off" }] },
  { featureType: "poi.park", stylers: [{ visibility: "on" }] },
  { featureType: "poi.park", elementType: "geometry", stylers: [{ color: "#d9e3cf" }] },
  { featureType: "poi.park", elementType: "labels", stylers: [{ visibility: "off" }] },
  { featureType: "road", elementType: "geometry", stylers: [{ color: "#fffbf4" }] },
  { featureType: "road", elementType: "geometry.stroke", stylers: [{ color: "#ead9bd" }] },
  { featureType: "road.highway", elementType: "geometry", stylers: [{ color: "#f2dfc0" }] },
  { featureType: "road", elementType: "labels.icon", stylers: [{ visibility: "off" }] },
  { featureType: "transit", stylers: [{ visibility: "off" }] },
  { featureType: "water", elementType: "geometry", stylers: [{ color: "#c9d8d0" }] },
  { featureType: "water", elementType: "labels.text.fill", stylers: [{ color: "#24513d" }] },
  { featureType: "administrative.neighborhood", elementType: "labels.text.fill", stylers: [{ color: "#a03d1a" }] },
];
