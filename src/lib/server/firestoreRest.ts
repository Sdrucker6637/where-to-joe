// Minimal Firestore REST helpers for the server-side Places cache — the same
// approach the bar app uses (no service account, no extra dependency).
// Caching is an optimization only: every failure here is logged and treated
// as a miss, never surfaced to the user and never treated as "no results".

type FsValue =
  | { nullValue: null }
  | { stringValue: string }
  | { booleanValue: boolean }
  | { integerValue: string }
  | { doubleValue: number }
  | { arrayValue: { values?: FsValue[] } }
  | { mapValue: { fields?: Record<string, FsValue> } };

export function toFs(value: unknown): FsValue {
  if (value === null || value === undefined) return { nullValue: null };
  if (typeof value === "string") return { stringValue: value };
  if (typeof value === "boolean") return { booleanValue: value };
  if (typeof value === "number")
    return Number.isInteger(value) ? { integerValue: String(value) } : { doubleValue: value };
  if (Array.isArray(value)) return { arrayValue: { values: value.map(toFs) } };
  if (typeof value === "object") {
    const fields: Record<string, FsValue> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) fields[k] = toFs(v);
    return { mapValue: { fields } };
  }
  return { nullValue: null };
}

export function fromFs(v: FsValue | undefined | null): unknown {
  if (!v) return null;
  if ("nullValue" in v) return null;
  if ("stringValue" in v) return v.stringValue;
  if ("booleanValue" in v) return v.booleanValue;
  if ("integerValue" in v) return parseInt(v.integerValue, 10);
  if ("doubleValue" in v) return v.doubleValue;
  if ("arrayValue" in v) return (v.arrayValue.values || []).map(fromFs);
  if ("mapValue" in v) {
    const out: Record<string, unknown> = {};
    for (const [k, f] of Object.entries(v.mapValue.fields || {})) out[k] = fromFs(f);
    return out;
  }
  return null;
}

function docUrl(projectId: string, collection: string, id: string) {
  return `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/${collection}/${encodeURIComponent(id)}`;
}

export async function fsGet(projectId: string, collection: string, id: string) {
  try {
    const r = await fetch(docUrl(projectId, collection, id), { cache: "no-store" });
    if (r.status === 404) return null;
    if (!r.ok) {
      console.error("[cache] read failed", r.status, (await r.text()).slice(0, 200));
      return null;
    }
    const d = (await r.json()) as { fields?: Record<string, FsValue> };
    return fromFs({ mapValue: { fields: d.fields || {} } }) as Record<string, unknown>;
  } catch (e) {
    console.error("[cache] read error", e);
    return null;
  }
}

export async function fsSet(projectId: string, collection: string, id: string, data: Record<string, unknown>) {
  try {
    const fields: Record<string, FsValue> = {};
    for (const [k, v] of Object.entries(data)) fields[k] = toFs(v);
    const r = await fetch(docUrl(projectId, collection, id), {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fields }),
    });
    if (!r.ok) console.error("[cache] write failed", r.status, (await r.text()).slice(0, 200));
  } catch (e) {
    console.error("[cache] write error", e);
  }
}

/** FNV-1a — short, stable document ids for cache keys. */
export function hashKey(s: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = (h * 0x01000193) >>> 0;
  }
  return h.toString(16);
}
