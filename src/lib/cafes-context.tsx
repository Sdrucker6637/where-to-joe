"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { getStore } from "./data";
import type { CafePatch } from "./data/store";
import { newCafe } from "./cafeFactory";
import { buildLeaderboard, scoreAll, type Leaderboard, type ScoredCafe } from "./ranking";
import { placeDetails } from "./api";
import { classifyCafe, type Verdict } from "./classify";
import type { Cafe, ClassOverride, PlaceResult } from "./types";

interface CafesValue {
  mode: "firestore" | "local";
  /** Journal cafes that qualify as cafes. Every listing (Rankings, Discover,
   *  Nearby, Wishlist) reads from these, so classification is applied once. */
  cafes: Cafe[];
  scored: ScoredCafe[];
  /** Journal records that don't qualify (automatically or by hand). Still
   *  reachable by id so a classification can be reviewed and corrected. */
  excluded: { cafe: Cafe; verdict: Verdict }[];
  verdictOf: (cafe: Cafe) => Verdict;
  leaderboard: Leaderboard;
  loading: boolean;
  error: string | null;
  byId: (id: string) => ScoredCafe | undefined;
  byPlaceId: (placeId: string) => Cafe | undefined;
  addFromPlace: (p: PlaceResult, opts?: { saved?: boolean; classOverride?: ClassOverride }) => Promise<Cafe>;
  setClassOverride: (id: string, v: ClassOverride) => Promise<void>;
  addManual: (fields: Pick<Cafe, "name" | "address" | "neighborhood" | "city">) => Promise<Cafe>;
  update: (id: string, patch: CafePatch) => Promise<void>;
  setSaved: (id: string, saved: boolean) => Promise<void>;
  remove: (id: string) => Promise<void>;
  refreshGoogle: (cafe: Cafe, opts?: { force?: boolean }) => Promise<void>;
}

const Ctx = createContext<CafesValue | null>(null);

const GOOGLE_REFRESH_MS = 7 * 24 * 60 * 60 * 1000;
const refreshing = new Set<string>();

export function CafesProvider({ children }: { children: ReactNode }) {
  const store = useMemo(() => getStore(), []);
  const [cafes, setCafes] = useState<Cafe[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(
    () =>
      store.subscribeCafes(
        (list) => {
          setCafes(list);
          setError(null);
        },
        (e) => {
          console.error("[cafes] subscription error", e);
          setError("We couldn't reach the cafe database. Check your connection — changes may not be saved.");
          setCafes((c) => c ?? []);
        },
      ),
    [store],
  );

  const list = useMemo(() => cafes ?? [], [cafes]);
  const verdicts = useMemo(() => new Map(list.map((c) => [c.id, classifyCafe(c)])), [list]);
  const qualifying = useMemo(() => list.filter((c) => verdicts.get(c.id)!.isCafe), [list, verdicts]);
  const excluded = useMemo(
    () => list.filter((c) => !verdicts.get(c.id)!.isCafe).map((cafe) => ({ cafe, verdict: verdicts.get(cafe.id)! })),
    [list, verdicts],
  );
  const allScored = useMemo(() => scoreAll(list), [list]);
  const scored = useMemo(() => allScored.filter((s) => verdicts.get(s.cafe.id)!.isCafe), [allScored, verdicts]);
  const leaderboard = useMemo(() => buildLeaderboard(scored, "overall"), [scored]);
  const index = useMemo(() => new Map(allScored.map((s) => [s.cafe.id, s])), [allScored]);
  const verdictOf = useCallback((c: Cafe) => verdicts.get(c.id) ?? classifyCafe(c), [verdicts]);

  const byId = useCallback((id: string) => index.get(id), [index]);
  const byPlaceId = useCallback((pid: string) => list.find((c) => c.placeId === pid), [list]);

  const refreshGoogle = useCallback(
    async (cafe: Cafe, opts: { force?: boolean } = {}) => {
      if (!cafe.placeId || refreshing.has(cafe.id)) return;
      const fresh = cafe.google && Date.now() - cafe.google.fetchedAt < GOOGLE_REFRESH_MS;
      if (fresh && !opts.force) return;
      refreshing.add(cafe.id);
      try {
        const d = await placeDetails(cafe.placeId);
        const patch: CafePatch = { google: d.google };
        if (d.priceLevel !== null) patch.priceLevel = d.priceLevel;
        if (d.lat !== null && d.lng !== null) Object.assign(patch, { lat: d.lat, lng: d.lng });
        if (!cafe.neighborhood && d.neighborhood) patch.neighborhood = d.neighborhood;
        if (!cafe.city && d.city) patch.city = d.city;
        if (!cafe.address && d.address) patch.address = d.address;
        await store.updateCafe(cafe.id, patch);
      } finally {
        refreshing.delete(cafe.id);
      }
    },
    [store],
  );

  const addFromPlace = useCallback(
    async (p: PlaceResult, opts: { saved?: boolean; classOverride?: ClassOverride } = {}) => {
      const existing = list.find((c) => c.placeId === p.placeId);
      if (existing) {
        const patch: CafePatch = {};
        if (opts.saved && !existing.saved) Object.assign(patch, { saved: true, savedAt: Date.now() });
        if (opts.classOverride !== undefined && existing.classOverride !== opts.classOverride) patch.classOverride = opts.classOverride;
        if (Object.keys(patch).length) await store.updateCafe(existing.id, patch);
        return existing;
      }
      const cafe = newCafe({
        // Deterministic id per Google place prevents duplicate records when
        // two people add the same cafe.
        id: `p_${p.placeId}`,
        name: p.name,
        placeId: p.placeId,
        address: p.address,
        neighborhood: p.neighborhood,
        city: p.city,
        lat: p.lat,
        lng: p.lng,
        priceLevel: p.priceLevel,
        saved: !!opts.saved,
        savedAt: opts.saved ? Date.now() : null,
        classOverride: opts.classOverride ?? null,
        google: {
          rating: p.rating,
          userRatingCount: p.userRatingCount,
          mapsUri: p.mapsUri,
          website: "",
          phone: "",
          openingHours: [],
          businessStatus: p.businessStatus,
          editorialSummary: "",
          types: p.types,
          ...(p.primaryType ? { primaryType: p.primaryType } : {}),
          photos: p.photo ? [p.photo] : [],
          // 0 marks "summary only" so full details are fetched on first view.
          fetchedAt: 0,
        },
      });
      await store.createCafe(cafe);
      refreshGoogle(cafe).catch((e) => console.warn("[cafes] details fetch failed", e));
      return cafe;
    },
    [list, store, refreshGoogle],
  );

  const addManual = useCallback(
    async (fields: Pick<Cafe, "name" | "address" | "neighborhood" | "city">) => {
      const cafe = newCafe(fields);
      await store.createCafe(cafe);
      return cafe;
    },
    [store],
  );

  const update = useCallback((id: string, patch: CafePatch) => store.updateCafe(id, patch), [store]);
  const setSaved = useCallback(
    (id: string, saved: boolean) => store.updateCafe(id, { saved, savedAt: saved ? Date.now() : null }),
    [store],
  );
  const setClassOverride = useCallback((id: string, v: ClassOverride) => store.updateCafe(id, { classOverride: v }), [store]);
  const remove = useCallback((id: string) => store.deleteCafe(id), [store]);

  const value: CafesValue = {
    mode: store.mode,
    cafes: qualifying,
    scored,
    excluded,
    verdictOf,
    leaderboard,
    loading: cafes === null,
    error,
    byId,
    byPlaceId,
    addFromPlace,
    addManual,
    setClassOverride,
    update,
    setSaved,
    remove,
    refreshGoogle,
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCafes() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useCafes must be used inside CafesProvider");
  return v;
}
