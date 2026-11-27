import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { searchNearby, searchText } from "../server/places";

// Raw Places API (New) payloads, as Google returns them for a mixed area.
const raw = (id: string, name: string, primaryType: string, types: string[]) => ({
  id,
  displayName: { text: name },
  formattedAddress: `${name} address`,
  location: { latitude: 40.75, longitude: -74.0 },
  primaryType,
  types,
  businessStatus: "OPERATIONAL",
});
const PLACES = [
  raw("wawa000000001", "Wawa", "convenience_store", ["convenience_store", "gas_station", "cafe", "coffee_shop"]),
  raw("mcd0000000001", "McDonald's", "fast_food_restaurant", ["fast_food_restaurant", "hamburger_restaurant", "cafe", "coffee_shop"]),
  raw("pb00000000001", "Paris Baguette", "bakery", ["bakery", "cafe", "coffee_shop"]),
  raw("sbux000000001", "Starbucks", "coffee_shop", ["coffee_shop", "cafe", "store"]),
  raw("indie00000001", "Little Collins", "cafe", ["cafe", "coffee_shop"]),
  raw("bread00000001", "Bread Factory", "bakery", ["bakery", "store"]),
];

let bodies: Record<string, unknown>[] = [];
beforeEach(() => {
  process.env.GOOGLE_PLACES_API_KEY = "test";
  delete process.env.FIREBASE_PROJECT_ID;
  delete process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  bodies = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (_url: string, init: { body: string }) => {
      bodies.push(JSON.parse(init.body));
      return new Response(JSON.stringify({ places: PLACES }), { status: 200 });
    }),
  );
});
afterEach(() => vi.unstubAllGlobals());

describe("server-side cafe filtering", () => {
  it("Nearby returns only qualifying cafes", async () => {
    const r = await searchNearby({ lat: 40.75, lng: -74.0, radiusMeters: 1609 });
    expect(r.map((p) => p.name).sort()).toEqual(["Little Collins", "Paris Baguette", "Starbucks"]);
  });

  it("Nearby asks Google to leave out gas stations, convenience stores and fast food, and asks for primaryType", async () => {
    await searchNearby({ lat: 40.7, lng: -73.9, radiusMeters: 800 });
    expect(bodies[0].excludedPrimaryTypes).toEqual(expect.arrayContaining(["gas_station", "convenience_store", "fast_food_restaurant"]));
    const init = (fetch as unknown as { mock: { calls: [string, { headers: Record<string, string> }][] } }).mock.calls[0][1];
    expect(init.headers["X-Goog-FieldMask"]).toContain("places.primaryType");
  });

  it("text search lists cafes first and flags non-cafes instead of presenting them as cafes", async () => {
    const r = await searchText({ query: "coffee", lat: 40.75, lng: -74.0, radiusMeters: 8000, kind: "cafe" });
    const cafes = r.filter((p) => p.isCafe).map((p) => p.name);
    const others = r.filter((p) => !p.isCafe).map((p) => p.name);
    expect(cafes.sort()).toEqual(["Little Collins", "Paris Baguette", "Starbucks"]);
    expect(others.sort()).toEqual(["Bread Factory", "McDonald's", "Wawa"]);
    expect(r.slice(0, 3).every((p) => p.isCafe)).toBe(true);
  });
});
