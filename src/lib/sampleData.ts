import { newCafe } from "./cafeFactory";
import type { Cafe, WorkSubcategory } from "./types";

/**
 * FICTIONAL sample journal, offered ONLY in local mode (no Firebase) so the
 * interface can be explored and tested without real data. Never written to
 * the shared Firestore database. Names and scores are invented.
 */
type W = Partial<Record<WorkSubcategory, [number, string] | number>>;

/** Sample workability, written as the old per-aspect scores for readability:
 *  becomes one score (their mean, once at least four aspects were scored) and
 *  one note joined from the aspect notes. */
function work(w: W): { score: number | null; note: string } {
  const entries = Object.values(w) as ([number, string] | number)[];
  const scores = entries.map((v) => (Array.isArray(v) ? v[0] : v));
  const note = entries.filter(Array.isArray).map((v) => (v as [number, string])[1]).join(". ");
  const score = scores.length >= 4 ? Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 10) / 10 : null;
  return { score, note };
}

const DAY = 86400000;

export function sampleCafes(now = Date.now()): Cafe[] {
  type SampleRatings = Omit<Cafe["ratings"], "workability">;
  const base = (i: number, { w, ratings, ...c }: Omit<Partial<Cafe>, "ratings"> & { name: string; ratings?: SampleRatings; w?: { score: number | null; note: string } }): Cafe =>
    newCafe({
      id: `demo_${i}`,
      city: "New York",
      createdAt: now - (12 - i) * DAY * 3,
      updatedAt: now,
      ratedAt: now - i * DAY,
      ...c,
      ratings: { coffee: null, food: null, atmosphere: null, service: null, value: null, ...ratings, workability: w?.score ?? null },
      workNote: w?.note ?? "",
    });
  return [
    base(1, {
      name: "Linden & Lamp",
      neighborhood: "Chelsea",
      address: "Sample address — W 22nd St (fictional)",
      lat: 40.7458, lng: -74.0022, priceLevel: 2, tags: ["pour-over", "pastries", "laptop-friendly"], saved: true, savedAt: now - DAY,
      ratings: { coffee: 9.3, food: 8.1, atmosphere: 8.8, service: 8.6, value: 7.4 },
      w: work({ seating: [8, "Long oak bench plus window bar"], outlets: [9, "Outlets every two seats along the bench"], wifi: [8.5, "Measured 60 Mbps down"], noise: [7.5, "Low jazz, gets louder at noon"], tableSpace: 8, timeFriendliness: [9, "No laptop limits posted"] }),
    }),
    base(2, {
      name: "Small Hours Coffee",
      neighborhood: "West Village",
      address: "Sample address — Bleecker St (fictional)",
      lat: 40.7339, lng: -74.0027, priceLevel: 2, tags: ["espresso", "tiny"],
      ratings: { coffee: 9.6, food: 7.0, atmosphere: 9.1, service: 9.0, value: 7.8 },
      w: work({ seating: [5, "Eight seats total"], outlets: [3, "One outlet by the door"], wifi: 6, noise: 6.5, tableSpace: 4, timeFriendliness: [6, "Busy weekends — be considerate"] }),
    }),
    base(3, {
      name: "The Reading Room",
      neighborhood: "Hudson Yards",
      address: "Sample address — W 33rd St (fictional)",
      lat: 40.7536, lng: -73.9989, priceLevel: 3, tags: ["quiet", "laptop-friendly", "matcha"],
      ratings: { coffee: 7.9, food: 7.6, atmosphere: 8.4, service: 8.0, value: 6.5 },
      w: work({ seating: 9, outlets: 9.5, wifi: [9, "Fast and stable all day"], noise: [9, "Library-quiet upstairs"], tableSpace: 9, timeFriendliness: 9.5 }),
    }),
    base(4, {
      name: "Copperpot Bakery & Bar",
      neighborhood: "Flatiron",
      address: "Sample address — W 19th St (fictional)",
      lat: 40.7395, lng: -73.9925, priceLevel: 2, tags: ["pastries", "brunch"], saved: true, savedAt: now - 3 * DAY,
      ratings: { coffee: 8.0, food: 9.4, atmosphere: 8.2, service: 7.7, value: 8.3 },
      w: work({ seating: 6, outlets: 4, wifi: 7, noise: 5, tableSpace: 6, timeFriendliness: 5.5 }),
    }),
    base(5, {
      name: "Meridian Roasters",
      neighborhood: "Hell's Kitchen",
      address: "Sample address — 9th Ave (fictional)",
      lat: 40.7605, lng: -73.9921, priceLevel: 1, tags: ["roastery", "espresso"],
      ratings: { coffee: 9.0, food: 6.2, atmosphere: 7.1, service: 8.4, value: 9.1 },
      w: work({ seating: 7, outlets: 6, wifi: 7.5, noise: 6 }),
    }),
    base(6, {
      name: "Grain & Garden",
      neighborhood: "Chelsea",
      address: "Sample address — 10th Ave (fictional)",
      lat: 40.7489, lng: -74.0047, priceLevel: 2, tags: ["plants", "matcha"],
      ratings: { coffee: 7.4, food: null, atmosphere: 9.2, service: 7.9, value: null },
      w: work({ seating: 8, outlets: 7, wifi: 8, noise: 7, tableSpace: 7.5, timeFriendliness: 8 }),
    }),
    base(7, {
      name: "Pier 57 Kiosk",
      neighborhood: "Chelsea",
      address: "Sample address — Hudson River Park (fictional)",
      lat: 40.7432, lng: -74.0105, priceLevel: 1, tags: ["outdoor", "takeaway"],
      ratings: { coffee: 8.2, food: null, atmosphere: 8.0, service: null, value: null },
    }),
    base(8, {
      name: "Atlas Coffee Library",
      neighborhood: "Midtown",
      address: "Sample address — W 40th St (fictional)",
      lat: 40.7546, lng: -73.9878, priceLevel: 2, tags: ["laptop-friendly", "quiet"], saved: true, savedAt: now - 2 * DAY,
      ratings: { coffee: 8.4, food: 7.2, atmosphere: 7.8, service: 8.1, value: 7.9 },
      w: work({ seating: 8.5, outlets: 8, wifi: 9, noise: 8, tableSpace: 8, timeFriendliness: 8.5 }),
    }),
    base(9, {
      name: "Café Ondine",
      neighborhood: "Greenwich Village",
      address: "Sample address — MacDougal St (fictional)",
      lat: 40.7305, lng: -74.0004, priceLevel: 3, tags: ["french", "pastries"],
      ratings: { coffee: 7.6, food: 8.8, atmosphere: 9.4, service: 8.5, value: 6.8 },
      w: work({ seating: 5, outlets: 2, wifi: 5, noise: 6, tableSpace: 4.5, timeFriendliness: 4 }),
    }),
    base(10, {
      name: "Night Owl Espresso",
      neighborhood: "Koreatown",
      address: "Sample address — W 32nd St (fictional)",
      lat: 40.7478, lng: -73.9866, priceLevel: 1, tags: ["late-night"], saved: true, savedAt: now,
      ratings: { coffee: null, food: null, atmosphere: null, service: null, value: null },
      ratedAt: null,
    }),
  ];
}
