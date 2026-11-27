import { describe, expect, it } from "vitest";
import { drawPicks } from "../shuffle";

const pool = Array.from({ length: 20 }, (_, i) => ({ id: `c${i}` }));
const ids = (xs: { id: string }[]) => xs.map((x) => x.id);

describe("random nearby picks", () => {
  it("draws the requested number of distinct cafes", () => {
    const { picks } = drawPicks(pool, 6, new Set());
    expect(picks).toHaveLength(6);
    expect(new Set(ids(picks)).size).toBe(6);
  });

  it("doesn't repeat a cafe until every cafe in range has been shown", () => {
    let seen = new Set<string>();
    const shown: string[] = [];
    for (let i = 0; i < 3; i++) {
      const r = drawPicks(pool, 6, seen);
      shown.push(...ids(r.picks));
      seen = r.seen;
    }
    expect(new Set(shown).size).toBe(18);
  });

  it("when a cycle runs out, shows the leftovers and avoids the previous set", () => {
    const seen = new Set(ids(pool.slice(0, 17))); // 3 unseen left
    const previous = new Set(ids(pool.slice(11, 17)));
    const { picks, seen: next } = drawPicks(pool, 6, seen, previous);
    const got = ids(picks);
    expect(got).toEqual(expect.arrayContaining(["c17", "c18", "c19"]));
    expect(got.some((id) => previous.has(id))).toBe(false);
    expect(next).toEqual(new Set(got));
  });

  it("successive shuffles differ when there are enough cafes", () => {
    const a = drawPicks(pool, 6, new Set());
    const b = drawPicks(pool, 6, a.seen, new Set(ids(a.picks)));
    expect(ids(b.picks).some((id) => ids(a.picks).includes(id))).toBe(false);
  });

  it("returns the whole pool when it's smaller than a draw", () => {
    expect(ids(drawPicks(pool.slice(0, 4), 6, new Set()).picks).sort()).toEqual(["c0", "c1", "c2", "c3"]);
  });
});
