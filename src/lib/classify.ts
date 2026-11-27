import type { Cafe, ClassOverride, PlaceResult } from "./types";

/**
 * What counts as a cafe in Where to Joe?
 *
 * A business is included because it *functions as a cafe*, not because it
 * happens to sell coffee. Google tags plenty of non-cafes with "cafe" or
 * "coffee_shop" as a secondary type (gas stations, convenience stores,
 * fast-food chains), so the decision leans on Google's single best-fit
 * `primaryType` first and only uses the full type list and the business name
 * as supporting evidence. There is deliberately no list of blocked brands:
 * a chain is judged by how Google categorizes the business, the same as an
 * independent shop.
 *
 * This module is pure and shared by the server (Places search/nearby) and the
 * client (journal cafes in Rankings, Discover, Nearby, Saved), so the same
 * rules apply everywhere. A manual override always wins.
 */

/** Primary types that are cafes outright. */
const CAFE_PRIMARY = new Set([
  "cafe",
  "coffee_shop",
  "coffee_roastery",
  "coffee_stand",
  "espresso_bar",
  "tea_house",
  "cat_cafe",
  "dog_cafe",
]);

/** Secondary types that signal a real cafe service. */
const CAFE_SIGNAL = new Set(["cafe", "coffee_shop", "coffee_roastery", "coffee_stand", "espresso_bar", "tea_house", "cat_cafe", "dog_cafe"]);

/** Businesses that may be cafes when they also carry a cafe signal
 *  (bakery-cafes such as Paris Baguette, brunch cafes, patisseries). */
const CAFE_ADJACENT_PRIMARY = new Set([
  "bakery",
  "pastry_shop",
  "patisserie",
  "cake_shop",
  "dessert_shop",
  "dessert_restaurant",
  "donut_shop",
  "bagel_shop",
  "breakfast_restaurant",
  "brunch_restaurant",
  "cafeteria",
  "juice_shop",
  "tea_store",
  "chocolate_shop",
  "creperie",
]);

/** Never a cafe, whatever else Google tags them with: fuel, convenience,
 *  grocery and general retail. */
const RETAIL_EXCLUDED = new Set([
  "gas_station",
  "convenience_store",
  "grocery_store",
  "supermarket",
  "hypermarket",
  "warehouse_store",
  "department_store",
  "discount_store",
  "pharmacy",
  "drugstore",
  "liquor_store",
  "truck_stop",
]);

/** Fast food: excluded when it is the primary type (or, for records without
 *  a primary type, anywhere in the type list). */
const FAST_FOOD = new Set(["fast_food_restaurant", "hamburger_restaurant"]);

/** Excluded from Google's nearby query up front, so its 20 slots go to cafes. */
export const NEARBY_EXCLUDED_PRIMARY_TYPES = ["gas_station", "convenience_store", "fast_food_restaurant", "hamburger_restaurant", "grocery_store", "supermarket"];

/** Words in a business name that describe a cafe. Used only as supporting
 *  evidence alongside Google's types — never to block a business. */
const CAFE_NAME = /\b(caf[eé]s?|caff[eè]|coffee|espresso|roast(?:er|ers|ery|ing co)|kaffee|kaffe|koffie|latte|cortado|tea ?house|patisserie|boulangerie|bakery[ -]caf[eé])\b/i;

export type Verdict = { isCafe: boolean; reason: string; source: "override" | "auto" };

export interface ClassifyInput {
  name: string;
  types?: string[] | null;
  primaryType?: string | null;
  override?: ClassOverride;
}

const pretty = (t: string) => t.replace(/_/g, " ");

export function classify(input: ClassifyInput): Verdict {
  if (input.override === "cafe") return { isCafe: true, reason: "Marked as a cafe by hand", source: "override" };
  if (input.override === "not_cafe") return { isCafe: false, reason: "Marked as not a cafe by hand", source: "override" };

  const types = input.types || [];
  const primary = input.primaryType || "";
  const all = new Set(primary ? [primary, ...types] : types);
  const auto = (isCafe: boolean, reason: string): Verdict => ({ isCafe, reason, source: "auto" });

  const retail = [...all].find((t) => RETAIL_EXCLUDED.has(t));
  if (retail) return auto(false, `Listed by Google as a ${pretty(retail)}`);

  const hasSignal = types.some((t) => CAFE_SIGNAL.has(t)) || CAFE_SIGNAL.has(primary);
  const cafeName = CAFE_NAME.test(input.name || "");

  if (primary) {
    if (CAFE_PRIMARY.has(primary)) return auto(true, `Google lists it primarily as a ${pretty(primary)}`);
    if (FAST_FOOD.has(primary)) return auto(false, `Listed by Google primarily as a ${pretty(primary)}`);
    if (CAFE_ADJACENT_PRIMARY.has(primary)) {
      if (hasSignal || cafeName) return auto(true, `A ${pretty(primary)} with cafe service`);
      return auto(false, `A ${pretty(primary)} without cafe service`);
    }
    // Restaurants, bars, bookshops, hotels…: only when the cafe is clearly a
    // destination of its own (Google says cafe *and* the business is named as one).
    if (hasSignal && cafeName) return auto(true, `A ${pretty(primary)} with a dedicated cafe`);
    return auto(false, `Coffee is incidental — Google lists it as a ${pretty(primary)}`);
  }

  // No primary type: older journal records or hand-entered cafes.
  const fast = types.find((t) => FAST_FOOD.has(t));
  if (fast) return auto(false, `Listed by Google as a ${pretty(fast)}`);
  if (hasSignal) return auto(true, "Google lists it as a cafe");
  if (types.length === 0) return auto(true, "Added by hand");
  if (types.some((t) => CAFE_ADJACENT_PRIMARY.has(t)) && cafeName) return auto(true, "A bakery or breakfast spot with cafe service");
  return auto(false, "Google doesn't list it as a cafe");
}

export const classifyPlace = (p: Pick<PlaceResult, "name" | "types" | "primaryType">, override?: ClassOverride) =>
  classify({ name: p.name, types: p.types, primaryType: p.primaryType, override });

export const classifyCafe = (c: Pick<Cafe, "name" | "google" | "classOverride">) =>
  classify({ name: c.name, types: c.google?.types, primaryType: c.google?.primaryType, override: c.classOverride ?? null });
