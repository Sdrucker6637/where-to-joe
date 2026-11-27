import { normalizeCafe } from "../cafeFactory";
import type { Cafe, CafePhoto, Visit } from "../types";
import { applyPatch, type CafePatch, type DataStore } from "./store";

/**
 * Browser-only fallback used when Firebase isn't configured (local
 * development, previews without secrets). Same interface as Firestore so
 * every screen behaves identically; data lives in this browser only.
 */
const KEY = "wtj:local-db:v1";

interface LocalDb {
  cafes: Cafe[];
  visits: Visit[];
  photos: CafePhoto[];
}

type Listener = () => void;

export class LocalStore implements DataStore {
  readonly mode = "local" as const;
  private listeners = new Set<Listener>();

  constructor() {
    if (typeof window !== "undefined") {
      window.addEventListener("storage", (e) => {
        if (e.key === KEY) this.emit();
      });
    }
  }

  private read(): LocalDb {
    try {
      const raw = window.localStorage.getItem(KEY);
      if (!raw) return { cafes: [], visits: [], photos: [] };
      const parsed = JSON.parse(raw) as Partial<LocalDb>;
      return {
        cafes: (parsed.cafes || []).map((c) => normalizeCafe(c)),
        visits: parsed.visits || [],
        photos: parsed.photos || [],
      };
    } catch {
      return { cafes: [], visits: [], photos: [] };
    }
  }

  private write(db: LocalDb) {
    try {
      window.localStorage.setItem(KEY, JSON.stringify(db));
    } catch (e) {
      throw new Error(
        e instanceof DOMException && e.name === "QuotaExceededError"
          ? "This browser's local storage is full — remove some photos and try again."
          : "Could not save to this browser's storage.",
      );
    }
    // Defer so callers observe the same async timing as Firestore.
    queueMicrotask(() => this.emit());
  }

  private emit() {
    this.listeners.forEach((l) => l());
  }

  private watch<T>(select: (db: LocalDb) => T, onData: (v: T) => void) {
    const l = () => onData(select(this.read()));
    this.listeners.add(l);
    queueMicrotask(l);
    return () => {
      this.listeners.delete(l);
    };
  }

  subscribeCafes(onData: (c: Cafe[]) => void) {
    return this.watch((db) => db.cafes, onData);
  }

  async createCafe(cafe: Cafe) {
    const db = this.read();
    if (db.cafes.some((c) => c.id === cafe.id)) throw new Error("Cafe already exists");
    db.cafes.push(cafe);
    this.write(db);
  }

  async updateCafe(id: string, patch: CafePatch) {
    const db = this.read();
    const i = db.cafes.findIndex((c) => c.id === id);
    if (i < 0) throw new Error("This cafe no longer exists.");
    db.cafes[i] = applyPatch(db.cafes[i], { ...patch, updatedAt: Date.now() });
    this.write(db);
  }

  async deleteCafe(id: string) {
    const db = this.read();
    this.write({
      cafes: db.cafes.filter((c) => c.id !== id),
      visits: db.visits.filter((v) => v.cafeId !== id),
      photos: db.photos.filter((p) => p.cafeId !== id),
    });
  }

  subscribeVisits(cafeId: string, onData: (v: Visit[]) => void) {
    return this.watch((db) => db.visits.filter((v) => v.cafeId === cafeId), onData);
  }

  async saveVisit(v: Visit) {
    const db = this.read();
    db.visits = [...db.visits.filter((x) => x.id !== v.id), v];
    this.write(db);
  }

  async deleteVisit(id: string) {
    const db = this.read();
    db.visits = db.visits.filter((v) => v.id !== id);
    db.photos = db.photos.map((p) => (p.visitId === id ? { ...p, visitId: null } : p));
    this.write(db);
  }

  subscribePhotos(cafeId: string, onData: (p: CafePhoto[]) => void) {
    return this.watch((db) => db.photos.filter((p) => p.cafeId === cafeId), onData);
  }

  async addPhoto(p: CafePhoto) {
    const db = this.read();
    db.photos.push(p);
    this.write(db);
  }

  async deletePhoto(id: string) {
    const db = this.read();
    db.photos = db.photos.filter((p) => p.id !== id);
    this.write(db);
  }

  /** Replaces all local data (used only by the explicit demo-data loader). */
  async replaceAll(next: LocalDb) {
    this.write(next);
  }
}
