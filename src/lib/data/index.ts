import { FirestoreStore, firebaseConfigFromEnv } from "./firestoreStore";
import { LocalStore } from "./localStore";
import type { DataStore } from "./store";

let instance: DataStore | null = null;

export function getStore(): DataStore {
  if (instance) return instance;
  const config = firebaseConfigFromEnv();
  instance = config ? new FirestoreStore(config) : new LocalStore();
  return instance;
}

export type { DataStore } from "./store";
