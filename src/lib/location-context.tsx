"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { BRAND } from "./brand";
import { DEFAULT_RADIUS_MI, RADIUS_OPTIONS_MI, milesToMeters, type RadiusMiles } from "./geo";
import { loadJson, saveJson } from "./persist";
import type { StartLocation } from "./types";

/**
 * The user's selected starting point and search radius. Kept in this
 * browser's storage (not the shared database): a person's home or office
 * address is personal, and the rest of the app is shared/no-login.
 */
const KEY = "wtj:location:v1";

export const DEFAULT_LOCATION: StartLocation = {
  id: "default",
  label: BRAND.defaultLocation.label,
  address: BRAND.defaultLocation.address,
  lat: BRAND.defaultLocation.lat,
  lng: BRAND.defaultLocation.lng,
  source: "default",
};

interface Persisted {
  current: StartLocation;
  radiusMi: RadiusMiles;
  saved: StartLocation[];
}

type DeviceStatus = "idle" | "locating" | "denied" | "unavailable" | "error";

interface LocationValue {
  location: StartLocation;
  radiusMi: RadiusMiles;
  radiusMeters: number;
  saved: StartLocation[];
  hydrated: boolean;
  deviceStatus: DeviceStatus;
  setLocation: (l: StartLocation) => void;
  setRadius: (r: RadiusMiles) => void;
  saveCurrent: (label?: string) => void;
  removeSaved: (id: string) => void;
  useDeviceLocation: () => void;
  isSaved: (l: StartLocation) => boolean;
}

const Ctx = createContext<LocationValue | null>(null);
const sameSpot = (a: StartLocation, b: StartLocation) => Math.abs(a.lat - b.lat) < 1e-5 && Math.abs(a.lng - b.lng) < 1e-5;

export function LocationProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<Persisted>({ current: DEFAULT_LOCATION, radiusMi: DEFAULT_RADIUS_MI, saved: [] });
  const [hydrated, setHydrated] = useState(false);
  const [deviceStatus, setDeviceStatus] = useState<DeviceStatus>("idle");

  useEffect(() => {
    const p = loadJson<Partial<Persisted>>(KEY, {});
    setState({
      current: p.current && Number.isFinite(p.current.lat) ? p.current : DEFAULT_LOCATION,
      radiusMi: RADIUS_OPTIONS_MI.includes(p.radiusMi as RadiusMiles) ? (p.radiusMi as RadiusMiles) : DEFAULT_RADIUS_MI,
      saved: Array.isArray(p.saved) ? p.saved : [],
    });
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (hydrated) saveJson(KEY, state);
  }, [state, hydrated]);

  const setLocation = useCallback((l: StartLocation) => setState((s) => ({ ...s, current: l })), []);
  const setRadius = useCallback((r: RadiusMiles) => setState((s) => ({ ...s, radiusMi: r })), []);

  const saveCurrent = useCallback((label?: string) => {
    setState((s) => {
      if (s.saved.some((x) => sameSpot(x, s.current))) return s;
      const entry: StartLocation = {
        ...s.current,
        id: `loc${Date.now().toString(36)}`,
        label: (label || s.current.label).slice(0, 60),
        source: "saved",
      };
      return { ...s, saved: [entry, ...s.saved].slice(0, 12) };
    });
  }, []);

  const removeSaved = useCallback((id: string) => setState((s) => ({ ...s, saved: s.saved.filter((x) => x.id !== id) })), []);

  const useDeviceLocation = useCallback(() => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setDeviceStatus("unavailable");
      return;
    }
    setDeviceStatus("locating");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setDeviceStatus("idle");
        setLocation({
          id: "device",
          label: "Current location",
          address: `${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)}`,
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          source: "device",
        });
      },
      (err) => setDeviceStatus(err.code === err.PERMISSION_DENIED ? "denied" : "error"),
      { enableHighAccuracy: false, timeout: 12000, maximumAge: 60000 },
    );
  }, [setLocation]);

  const isSaved = useCallback((l: StartLocation) => state.saved.some((x) => sameSpot(x, l)), [state.saved]);

  const value = useMemo<LocationValue>(
    () => ({
      location: state.current,
      radiusMi: state.radiusMi,
      radiusMeters: milesToMeters(state.radiusMi),
      saved: state.saved,
      hydrated,
      deviceStatus,
      setLocation,
      setRadius,
      saveCurrent,
      removeSaved,
      useDeviceLocation,
      isSaved,
    }),
    [state, hydrated, deviceStatus, setLocation, setRadius, saveCurrent, removeSaved, useDeviceLocation, isSaved],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useLocation() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useLocation must be used inside LocationProvider");
  return v;
}
