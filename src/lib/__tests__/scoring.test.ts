import { describe, expect, it } from "vitest";
import { emptyRatings, emptyWorkability, legacyWorkNote, normalizeCafe } from "../cafeFactory";
import { fmtScore, parseScoreInput, scoreCafe } from "../scoring";
import type { Cafe } from "../types";

const r = (x: Partial<Cafe["ratings"]>): Cafe["ratings"] => ({ ...emptyRatings(), ...x });

describe("overall score", () => {
  it("weights six categories equally with no intermediate rounding", () => {
    const s = scoreCafe({ ratings: r({ coffee: 9.3, food: 8.1, atmosphere: 8.8, service: 8.6, value: 7.4, workability: 8.3 }) });
    expect(s.overall).toBeCloseTo((9.3 + 8.1 + 8.8 + 8.6 + 7.4 + 8.3) / 6, 12);
    expect(s.status).toBe("definitive");
    expect(s.ratedCount).toBe(6);
  });
  it("treats workability as one directly rated score, like any other category", () => {
    const s = scoreCafe({ ratings: r({ coffee: 7, food: 7, atmosphere: 7, service: 7, value: 7, workability: 9 }) });
    expect(s.categories.workability).toBe(9);
    expect(s.overall).toBeCloseTo(44 / 6, 12);
  });
  it("is provisional with 4–5 categories and excludes missing ones from the mean", () => {
    const s = scoreCafe({ ratings: r({ coffee: 8, atmosphere: 6, service: 7, workability: 9 }) });
    expect(s.status).toBe("provisional");
    expect(s.ratedCount).toBe(4);
    expect(s.overall).toBe(7.5);
  });
  it("is provisional when workability alone is missing", () => {
    const s = scoreCafe({ ratings: r({ coffee: 8, food: 8, atmosphere: 8, service: 8, value: 8 }) });
    expect(s.ratedCount).toBe(5);
    expect(s.status).toBe("provisional");
  });
  it("publishes no overall below four categories", () => {
    const s = scoreCafe({ ratings: r({ coffee: 9, food: 9, value: 9 }) });
    expect(s.status).toBe("insufficient");
    expect(s.overall).toBeNull();
  });
  it("counts a zero score as a real rating", () => {
    const s = scoreCafe({ ratings: r({ coffee: 0, food: 10, atmosphere: 10, service: 10, value: 10, workability: 10 }) });
    expect(s.overall).toBeCloseTo(50 / 6, 12);
  });
});

describe("legacy workability records", () => {
  it("starts workability blank, ignoring the old detail scores", () => {
    const w = emptyWorkability();
    w.wifi = { score: 9, note: "Measured 60 Mbps down" };
    w.outlets = { score: 8, note: "" };
    const c = normalizeCafe({ id: "x", name: "Old", ratings: { coffee: 8, food: 8, atmosphere: 8, service: 8, value: 8 } as Cafe["ratings"], workability: w });
    expect(c.ratings.workability).toBeNull();
    expect(scoreCafe(c).status).toBe("provisional");
  });
  it("folds the old detail notes into the single workability note", () => {
    const w = emptyWorkability();
    w.seating = { score: 8, note: "Long oak bench" };
    w.wifi = { score: 9, note: "Measured 60 Mbps down" };
    expect(legacyWorkNote(w)).toBe("Seating: Long oak bench. Wi-Fi: Measured 60 Mbps down");
    expect(normalizeCafe({ id: "x", name: "Old", workability: w }).workNote).toBe("Seating: Long oak bench. Wi-Fi: Measured 60 Mbps down");
  });
  it("keeps a note written under the new system", () => {
    const w = emptyWorkability();
    w.wifi = { score: 9, note: "old" };
    expect(normalizeCafe({ id: "x", name: "New", workability: w, workNote: "Fast Wi-Fi, few plugs" }).workNote).toBe("Fast Wi-Fi, few plugs");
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
