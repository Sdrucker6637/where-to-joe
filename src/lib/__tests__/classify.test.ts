import { describe, expect, it } from "vitest";
import { classify, classifyCafe } from "../classify";
import { newCafe } from "../cafeFactory";

// Type lists modeled on what Google Places (New) returns for these businesses.
const P = {
  wawa: { name: "Wawa", primaryType: "convenience_store", types: ["convenience_store", "gas_station", "cafe", "coffee_shop", "food_store", "store", "point_of_interest", "establishment"] },
  wawaGas: { name: "Wawa", primaryType: "gas_station", types: ["gas_station", "convenience_store", "store", "point_of_interest"] },
  sevenEleven: { name: "7-Eleven", primaryType: "convenience_store", types: ["convenience_store", "cafe", "store", "food_store"] },
  mcdonalds: { name: "McDonald's", primaryType: "fast_food_restaurant", types: ["fast_food_restaurant", "hamburger_restaurant", "breakfast_restaurant", "cafe", "coffee_shop", "restaurant", "food"] },
  wendys: { name: "Wendy's", primaryType: "hamburger_restaurant", types: ["hamburger_restaurant", "fast_food_restaurant", "restaurant", "food"] },
  burgerKing: { name: "Burger King", primaryType: "fast_food_restaurant", types: ["fast_food_restaurant", "hamburger_restaurant", "restaurant"] },
  wholeFoods: { name: "Whole Foods Market", primaryType: "grocery_store", types: ["grocery_store", "supermarket", "cafe", "food_store", "store"] },
  target: { name: "Target", primaryType: "department_store", types: ["department_store", "discount_store", "coffee_shop", "store"] },
  diner: { name: "Midtown Diner", primaryType: "diner", types: ["diner", "breakfast_restaurant", "cafe", "restaurant", "food"] },
  starbucks: { name: "Starbucks", primaryType: "coffee_shop", types: ["coffee_shop", "cafe", "breakfast_restaurant", "store", "restaurant", "food_store", "food"] },
  parisBaguette: { name: "Paris Baguette", primaryType: "bakery", types: ["bakery", "cafe", "coffee_shop", "dessert_shop", "store", "food_store", "food"] },
  indie: { name: "Abraço", primaryType: "coffee_shop", types: ["coffee_shop", "cafe", "food", "point_of_interest"] },
  espressoBar: { name: "Bar Pisellino", primaryType: "cafe", types: ["cafe", "bar", "restaurant", "food"] },
  bakeryOnly: { name: "Grandma's Bread Factory", primaryType: "bakery", types: ["bakery", "store", "food_store"] },
  bookstoreCafe: { name: "Book Culture Cafe", primaryType: "book_store", types: ["book_store", "cafe", "store"] },
  bookstore: { name: "Strand Books", primaryType: "book_store", types: ["book_store", "cafe", "store"] },
  restaurant: { name: "Carbone", primaryType: "italian_restaurant", types: ["italian_restaurant", "restaurant", "cafe", "food"] },
};

describe("cafe classification", () => {
  it.each(["wawa", "wawaGas", "sevenEleven", "mcdonalds", "wendys", "burgerKing", "wholeFoods", "target", "diner", "bakeryOnly", "bookstore", "restaurant"] as const)(
    "excludes %s",
    (k) => expect(classify(P[k]).isCafe).toBe(false),
  );

  it.each(["starbucks", "parisBaguette", "indie", "espressoBar", "bookstoreCafe"] as const)("includes %s", (k) => expect(classify(P[k]).isCafe).toBe(true));

  it("never relies on the brand name: a Wawa typed as a coffee shop would count, a cafe typed as a gas station would not", () => {
    expect(classify({ name: "Wawa", primaryType: "coffee_shop", types: ["coffee_shop", "cafe"] }).isCafe).toBe(true);
    expect(classify({ name: "Blue Bottle Coffee", primaryType: "gas_station", types: ["gas_station", "cafe"] }).isCafe).toBe(false);
  });

  it("explains why something was excluded", () => {
    expect(classify(P.wawa).reason).toMatch(/convenience store|gas station/);
    expect(classify(P.mcdonalds).reason).toMatch(/fast food restaurant/);
  });

  it("falls back to the type list for records saved without a primary type", () => {
    const { primaryType: _a, ...mcd } = P.mcdonalds;
    const { primaryType: _b, ...sb } = P.starbucks;
    const { primaryType: _c, ...pb } = P.parisBaguette;
    expect(classify(mcd).isCafe).toBe(false);
    expect(classify(sb).isCafe).toBe(true);
    expect(classify(pb).isCafe).toBe(true);
  });

  it("includes hand-entered cafes that have no Google data", () => {
    expect(classifyCafe(newCafe({ name: "Corner nook" })).isCafe).toBe(true);
  });

  it("a manual override always wins", () => {
    expect(classify({ ...P.mcdonalds, override: "cafe" })).toMatchObject({ isCafe: true, source: "override" });
    expect(classify({ ...P.starbucks, override: "not_cafe" })).toMatchObject({ isCafe: false, source: "override" });
    const legit = newCafe({ name: "Odd Bird", classOverride: "cafe", google: { rating: null, userRatingCount: null, mapsUri: "", website: "", phone: "", openingHours: [], businessStatus: "", editorialSummary: "", types: ["bar"], primaryType: "bar", photos: [], fetchedAt: 0 } });
    expect(classifyCafe(legit).isCafe).toBe(true);
    expect(classifyCafe({ ...legit, classOverride: null }).isCafe).toBe(false);
  });
});
