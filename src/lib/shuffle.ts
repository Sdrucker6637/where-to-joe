/** Fisher–Yates on a copy. */
export function shuffled<T>(list: readonly T[], rand: () => number = Math.random): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * Random nearby discovery: draws `count` items from the pool, preferring ones
 * not shown yet in this cycle. When fewer than `count` unseen items remain,
 * the cycle restarts — the leftovers are shown first, then items that were
 * *not* in the previous draw, so a refresh never just repeats the same set
 * while alternatives exist.
 */
export function drawPicks<T extends { id: string }>(
  pool: readonly T[],
  count: number,
  seen: ReadonlySet<string>,
  previous: ReadonlySet<string> = new Set(),
  rand: () => number = Math.random,
): { picks: T[]; seen: Set<string> } {
  if (pool.length <= count) return { picks: [...pool], seen: new Set(pool.map((p) => p.id)) };
  const fresh = shuffled(pool.filter((p) => !seen.has(p.id)), rand);
  if (fresh.length >= count) {
    const picks = fresh.slice(0, count);
    return { picks, seen: new Set([...seen, ...picks.map((p) => p.id)]) };
  }
  const notPrev = shuffled(pool.filter((p) => seen.has(p.id) && !previous.has(p.id)), rand);
  const prev = shuffled(pool.filter((p) => seen.has(p.id) && previous.has(p.id)), rand);
  const picks = [...fresh, ...notPrev, ...prev].slice(0, count);
  return { picks, seen: new Set(picks.map((p) => p.id)) };
}
