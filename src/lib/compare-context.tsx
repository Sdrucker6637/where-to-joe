"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { loadJson, saveJson } from "./persist";

export const MAX_COMPARE = 4;
const KEY = "wtj:compare:v1";

interface CompareValue {
  ids: string[];
  has: (id: string) => boolean;
  toggle: (id: string) => void;
  remove: (id: string) => void;
  clear: () => void;
  full: boolean;
  hydrated: boolean;
}

const Ctx = createContext<CompareValue | null>(null);

export function CompareProvider({ children }: { children: ReactNode }) {
  const [ids, setIds] = useState<string[]>([]);
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => {
    const stored = loadJson<string[]>(KEY, []);
    // A shared /compare?ids=a,b link takes precedence over the stored selection.
    const fromUrl =
      window.location.pathname.startsWith("/compare") &&
      new URLSearchParams(window.location.search).get("ids")?.split(",").filter(Boolean);
    const v = fromUrl && fromUrl.length ? fromUrl : stored;
    setIds(Array.isArray(v) ? Array.from(new Set(v)).slice(0, MAX_COMPARE) : []);
    setHydrated(true);
  }, []);
  useEffect(() => {
    if (hydrated) saveJson(KEY, ids);
  }, [ids, hydrated]);

  const toggle = useCallback(
    (id: string) =>
      setIds((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : cur.length >= MAX_COMPARE ? cur : [...cur, id])),
    [],
  );
  const remove = useCallback((id: string) => setIds((cur) => cur.filter((x) => x !== id)), []);
  const clear = useCallback(() => setIds([]), []);
  const value = useMemo(
    () => ({ ids, has: (id: string) => ids.includes(id), toggle, remove, clear, full: ids.length >= MAX_COMPARE, hydrated }),
    [ids, toggle, remove, clear, hydrated],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCompare() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useCompare must be used inside CompareProvider");
  return v;
}
