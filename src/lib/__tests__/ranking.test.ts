import { describe, expect, it } from "vitest";
import { newCafe } from "../cafeFactory";
import { winners } from "../compare";
import { applyFilters, emptyFilters } from "../filters";
import { haversineMeters, estimateWalkMinutes, fmtDistance } from "../geo";
import { buildLeaderboard, scoreAll, standingOf } from "../ranking";
import { applyPatch } from "../data/store";
import type { Cafe } from "../types";

const cafe = (name: string, r: Partial<Cafe["ratings"]>, extra: Partial<Cafe> = {}) =>
  newCafe({ name, ratings: { coffee: null, food: null, atmosphere: null, service: null, value: null, workability: null, ...r }, ...extra });

const A = cafe("Alpha", { coffee: 8, food: 8, atmosphere: 8, service: 8, value: 8, workability: 8 }); // 8.0 definitive
const B = cafe("Bravo", { coffee: 9, food: 9, atmosphere: 9, service: 9 }); // 9.0 provisional (4)
const C = cafe("Charlie", { coffee: 7, food: 7, atmosphere: 7, service: 7, value: 7, workability: 7 }); // 7.0 definitive
const D = cafe("Delta", { coffee: 10 }); // insufficient
const E = cafe("Echo", { coffee: 8, food: 8, atmosphere: 8, service: 8, value: 8, workability: 8 }); // tie with Alpha

describe("leaderboard", () => {
  const board = buildLeaderboard(scoreAll([A, B, C, D, E]));
  it("never ranks provisional cafes among definitive ones", () => {
    expect(board.definitive.map((r) => r.cafe.name)).toEqual(["Alpha", "Echo", "Charlie"]);
    expect(board.provisional.map((r) => r.cafe.name)).toEqual(["Bravo"]);
    expect(board.unranked.map((s) => s.cafe.name)).toEqual(["Delta"]);
  });
  it("uses competition ranking for ties", () => {
    expect(board.definitive.map((r) => r.rank)).toEqual([1, 1, 3]);
  });
  it("reports standings", () => {
    expect(standingOf(C.id, board)).toEqual({ rank: 3, of: 3, tier: "definitive" });
    expect(standingOf(B.id, board)?.tier).toBe("provisional");
    expect(standingOf(D.id, board)).toBeNull();
  });
  it("ranks by a single category", () => {
    const coffee = buildLeaderboard(scoreAll([A, B, C, D]), "coffee");
    expect(coffee.definitive.map((r) => r.cafe.name)).toEqual(["Delta", "Bravo", "Alpha", "Charlie"]);
  });
  it("ranks workability as one score, with unrated cafes left off", () => {
    const f = cafe("Foxtrot", { workability: 9 });
    const wb = buildLeaderboard(scoreAll([A, B, f]), "workability");
    expect(wb.definitive.map((r) => r.cafe.name)).toEqual(["Foxtrot", "Alpha"]);
    expect(wb.unranked.map((s) => s.cafe.name)).toEqual(["Bravo"]);
  });
});

describe("compare winners", () => {
  it("ignores missing values and never treats them as zero", () => {
    expect(winners([7, null, 9])).toEqual([2]);
    expect(winners([null, 3])).toEqual([]);
    expect(winners([5, 5])).toEqual([]);
    expect(winners([2, 1, 1], "lower")).toEqual([1, 2]);
  });
});

describe("filters", () => {
  const list = scoreAll([
    { ...A, neighborhood: "Chelsea", tags: ["pour-over"], priceLevel: 2, saved: true },
    { ...C, neighborhood: "West Village", priceLevel: 1 },
    B,
  ]);
  it("searches neighborhood and tags", () => {
    expect(applyFilters(list, { ...emptyFilters(), text: "chelsea" }).map((s) => s.cafe.name)).toEqual(["Alpha"]);
    expect(applyFilters(list, { ...emptyFilters(), text: "pour over" }).map((s) => s.cafe.name)).toEqual(["Alpha"]);
  });
  it("filters by price, completeness and saved", () => {
    expect(applyFilters(list, { ...emptyFilters(), prices: [1] }).map((s) => s.cafe.name)).toEqual(["Charlie"]);
    expect(applyFilters(list, { ...emptyFilters(), completeOnly: true }).map((s) => s.cafe.name)).toEqual(["Alpha", "Charlie"]);
    expect(applyFilters(list, { ...emptyFilters(), savedOnly: true }).map((s) => s.cafe.name)).toEqual(["Alpha"]);
  });
});

describe("geo", () => {
  it("computes distance and walking estimates", () => {
    const hy = { lat: 40.75294, lng: -74.00208 };
    const esb = { lat: 40.748817, lng: -73.985428 };
    const m = haversineMeters(hy, esb);
    expect(m).toBeGreaterThan(1400);
    expect(m).toBeLessThan(1500);
    expect(estimateWalkMinutes(m)).toBeGreaterThan(20);
    expect(fmtDistance(m)).toBe("0.9 mi");
  });
});

describe("store patching", () => {
  it("applies dotted-path patches without touching sibling fields", () => {
    const out = applyPatch(A, { "ratings.coffee": 5, workNote: "fast Wi-Fi" });
    expect(out.ratings.coffee).toBe(5);
    expect(out.ratings.food).toBe(8);
    expect(out.ratings.workability).toBe(8);
    expect(out.workNote).toBe("fast Wi-Fi");
    expect(A.ratings.coffee).toBe(8);
  });
});
