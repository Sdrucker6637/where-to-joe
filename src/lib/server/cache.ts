import { COLLECTIONS } from "../data/store";
import { fsGet, fsSet, hashKey } from "./firestoreRest";

/**
 * Two-level cache with request de-duplication for paid Google calls:
 *   1. in-memory LRU (per warm serverless instance)
 *   2. shared Firestore document (across instances/users), when
 *      FIREBASE_PROJECT_ID is set
 * Concurrent identical requests share one in-flight promise. Empty results
 * and failures are never cached — the cache must never become proof that a
 * place doesn't exist.
 */
const MEM_MAX = 300;
const mem = new Map<string, { at: number; value: unknown }>();
const inflight = new Map<string, Promise<unknown>>();

function projectId() {
  return process.env.FIREBASE_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "";
}

function memGet<T>(key: string, ttl: number): T | undefined {
  const hit = mem.get(key);
  if (!hit) return undefined;
  if (Date.now() - hit.at > ttl) {
    mem.delete(key);
    return undefined;
  }
  mem.delete(key);
  mem.set(key, hit); // refresh LRU order
  return hit.value as T;
}

function memSet(key: string, value: unknown) {
  mem.set(key, { at: Date.now(), value });
  while (mem.size > MEM_MAX) mem.delete(mem.keys().next().value as string);
}

function isEmpty(v: unknown) {
  return v === null || v === undefined || (Array.isArray(v) && v.length === 0);
}

export async function cached<T>(
  key: string,
  ttlMs: number,
  produce: () => Promise<T>,
  opts: { shared?: boolean } = {},
): Promise<T> {
  const m = memGet<T>(key, ttlMs);
  if (m !== undefined) return m;
  const existing = inflight.get(key);
  if (existing) return existing as Promise<T>;

  const p = (async () => {
    const pid = projectId();
    const docId = `${key.replace(/[^a-z0-9]+/gi, "-").slice(0, 60)}-${hashKey(key)}`;
    if (opts.shared !== false && pid) {
      const doc = await fsGet(pid, COLLECTIONS.placesCache, docId);
      if (doc && typeof doc.at === "number" && Date.now() - doc.at < ttlMs && typeof doc.json === "string") {
        try {
          const value = JSON.parse(doc.json) as T;
          if (!isEmpty(value)) {
            memSet(key, value);
            return value;
          }
        } catch {
          /* corrupt entry → treat as miss */
        }
      }
    }
    const value = await produce();
    if (!isEmpty(value)) {
      memSet(key, value);
      if (opts.shared !== false && pid) {
        // Stored as a JSON string: compact, schema-free, and keeps nested
        // Places payloads under Firestore's field limits.
        await fsSet(pid, COLLECTIONS.placesCache, docId, { at: Date.now(), key, json: JSON.stringify(value) });
      }
    }
    return value;
  })();

  inflight.set(key, p);
  try {
    return await p;
  } finally {
    inflight.delete(key);
  }
}
