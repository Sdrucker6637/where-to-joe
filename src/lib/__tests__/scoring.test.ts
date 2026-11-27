import { describe, expect, it } from "vitest";
import { emptyRatings, emptyWorkability } from "../cafeFactory";
import { fmtScore, parseScoreInput, scoreCafe, workabilityResult } from "../scoring";
import type { WorkabilityRatings } from "../types";

const work = (scores: (number | null)[]): WorkabilityRatings => {
  const w = emptyWorkability();
  (["seating", "outlets", "wifi", "noise", "tableSpace", "timeFriendliness"] as const).forEach((k, i) => (w[k].score = scores[i] ?? null));
  return w;
};

describe("workability", () => {
  it("is the arithmetic mean of six subcategories", () => {
    const r = workabilityResult(work([8, 9, 8.5, 7.5, 8, 9]));
    expect(r.score).toBeCloseTo(50 / 6, 12);
    expect(r.complete).toBe(true);
    expect(r.ratedCount).toBe(6);
  });
  it("treats missing subcategories as missing, not zero", () => {
    const r = workabilityResult(work([8, null, 6, null, null, null]));
    expect(r.score).toBe(7);
    expect(r.complete).toBe(false);
    expect(r.countsAsCategory).toBe(false);
  });
  it("counts as a category from four rated details", () => {
    expect(workabilityResult(work([8, 8, 8, 8, null, null])).countsAsCategory).toBe(true);
    expect(workabilityResult(work([8, 8, 8, null, null, null])).countsAsCategory).toBe(false);
  });
  it("returns null with no ratings", () => {
    expect(workabilityResult(emptyWorkability()).score).toBeNull();
  });
});

describe("overall score", () => {
  it("weights six categories equally with no intermediate rounding", () => {
    const s = scoreCafe({
      ratings: { coffee: 9.3, food: 8.1, atmosphere: 8.8, service: 8.6, value: 7.4 },
      workability: work([8, 9, 8.5, 7.5, 8, 9]),
    });
    const w = 50 / 6;
    expect(s.overall).toBeCloseTo((9.3 + 8.1 + 8.8 + 8.6 + 7.4 + w) / 6, 12);
    expect(s.status).toBe("definitive");
    expect(s.ratedCount).toBe(6);
  });
  it("does not round workability before averaging", () => {
    // workability = 7.3333…; rounding it to 7.3 first would give a different overall
    const s = scoreCafe({ ratings: { coffee: 7, food: 7, atmosphere: 7, service: 7, value: 7 }, workability: work([7, 7, 7, 7, 8, 8]) });
    expect(s.overall).toBeCloseTo((35 + 44 / 6) / 6, 12);
    expect(s.overall).not.toBeCloseTo((35 + 7.3) / 6, 6);
  });
  it("is provisional with 4–5 categories and excludes missing ones from the mean", () => {
    const s = scoreCafe({ ratings: { ...emptyRatings(), coffee: 8, atmosphere: 6, service: 7 }, workability: work([9, 9, 9, 9, 9, 9]) });
    expect(s.status).toBe("provisional");
    expect(s.ratedCount).toBe(4);
    expect(s.overall).toBe(7.5);
  });
  it("is provisional when all six categories are rated but workability is partial", () => {
    const s = scoreCafe({ ratings: { coffee: 8, food: 8, atmosphere: 8, service: 8, value: 8 }, workability: work([8, 8, 8, 8, null, null]) });
    expect(s.ratedCount).toBe(6);
    expect(s.status).toBe("provisional");
  });
  it("publishes no overall below four categories", () => {
    const s = scoreCafe({ ratings: { ...emptyRatings(), coffee: 9, food: 9, value: 9 }, workability: emptyWorkability() });
    expect(s.status).toBe("insufficient");
    expect(s.overall).toBeNull();
  });
  it("counts a zero score as a real rating", () => {
    const s = scoreCafe({ ratings: { coffee: 0, food: 10, atmosphere: 10, service: 10, value: 10 }, workability: work([10, 10, 10, 10, 10, 10]) });
    expect(s.overall).toBeCloseTo(50 / 6, 12);
  });
});

describe("formatting & parsing", () => {
  it("displays one decimal place", () => {
    expect(fmtScore(8.25)).toBe("8.3");
    expect(fmtScore(7)).toBe("7.0");
    expect(fmtScore(null)).toBe("—");
  });
  it("parses input safely", () => {
    expect(parseScoreInput("")).toBeNull();
    expect(parseScoreInput("abc")).toBeNull();
    expect(parseScoreInput("11")).toBe(10);
    expect(parseScoreInput("-2")).toBe(0);
    expect(parseScoreInput("7.25")).toBe(7.3);
  });
});
