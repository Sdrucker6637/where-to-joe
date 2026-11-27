import { initializeApp, getApps, type FirebaseOptions } from "firebase/app";
import {
  getFirestore,
  collection,
  doc,
  onSnapshot,
  query,
  where,
  setDoc,
  updateDoc,
  deleteDoc,
  writeBatch,
  getDocs,
  limit,
  type Firestore,
} from "firebase/firestore";
import { normalizeCafe } from "../cafeFactory";
import type { Cafe, CafePhoto, Visit } from "../types";
import { COLLECTIONS, type CafePatch, type DataStore } from "./store";

export function firebaseConfigFromEnv(): FirebaseOptions | null {
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
  if (!projectId || !apiKey) return null;
  return {
    apiKey,
    projectId,
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || `${projectId}.firebaseapp.com`,
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
    messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  };
}

const MAX_CAFES = 1000;

/** Firestore rejects `undefined` anywhere in a document. */
function clean<T>(v: T): T {
  return JSON.parse(JSON.stringify(v)) as T;
}

export class FirestoreStore implements DataStore {
  readonly mode = "firestore" as const;
  private db: Firestore;

  constructor(config: FirebaseOptions) {
    const app = getApps().find((a) => a.name === "where-to-joe") || initializeApp(config, "where-to-joe");
    this.db = getFirestore(app);
  }

  subscribeCafes(onData: (c: Cafe[]) => void, onError: (e: Error) => void) {
    return onSnapshot(
      query(collection(this.db, COLLECTIONS.cafes), limit(MAX_CAFES)),
      (snap) => onData(snap.docs.map((d) => normalizeCafe({ ...(d.data() as Cafe), id: d.id }))),
      (e) => onError(e),
    );
  }

  async createCafe(cafe: Cafe) {
    await setDoc(doc(this.db, COLLECTIONS.cafes, cafe.id), clean(cafe));
  }

  async updateCafe(id: string, patch: CafePatch) {
    await updateDoc(doc(this.db, COLLECTIONS.cafes, id), clean({ ...patch, updatedAt: Date.now() }));
  }

  async deleteCafe(id: string) {
    const batch = writeBatch(this.db);
    for (const col of [COLLECTIONS.visits, COLLECTIONS.photos]) {
      const snap = await getDocs(query(collection(this.db, col), where("cafeId", "==", id)));
      snap.docs.forEach((d) => batch.delete(d.ref));
    }
    batch.delete(doc(this.db, COLLECTIONS.cafes, id));
    await batch.commit();
  }

  subscribeVisits(cafeId: string, onData: (v: Visit[]) => void, onError: (e: Error) => void) {
    return onSnapshot(
      query(collection(this.db, COLLECTIONS.visits), where("cafeId", "==", cafeId)),
      (snap) => onData(snap.docs.map((d) => ({ ...(d.data() as Visit), id: d.id }))),
      (e) => onError(e),
    );
  }

  async saveVisit(v: Visit) {
    await setDoc(doc(this.db, COLLECTIONS.visits, v.id), clean(v));
  }

  async deleteVisit(id: string) {
    await deleteDoc(doc(this.db, COLLECTIONS.visits, id));
  }

  subscribePhotos(cafeId: string, onData: (p: CafePhoto[]) => void, onError: (e: Error) => void) {
    return onSnapshot(
      query(collection(this.db, COLLECTIONS.photos), where("cafeId", "==", cafeId)),
      (snap) => onData(snap.docs.map((d) => ({ ...(d.data() as CafePhoto), id: d.id }))),
      (e) => onError(e),
    );
  }

  async addPhoto(p: CafePhoto) {
    await setDoc(doc(this.db, COLLECTIONS.photos, p.id), clean(p));
  }

  async deletePhoto(id: string) {
    await deleteDoc(doc(this.db, COLLECTIONS.photos, id));
  }
}
