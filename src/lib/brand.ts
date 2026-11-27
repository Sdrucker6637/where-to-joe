/**
 * Centralized brand configuration. Change the product name or tagline here
 * and it propagates to the header wordmark, page metadata, loading and empty
 * states.
 */
export const BRAND = {
  name: "Where to Joe?",
  /** Name without the trailing question mark, for places where the
   *  punctuation is set separately (e.g. the italic "?" in the wordmark). */
  nameStem: "Where to Joe",
  tagline: "Find your next favorite corner.",
  description:
    "Where to Joe? is a cafe rating and discovery journal — rank cafes on coffee, food, atmosphere, service, value and workability, and find the best corner near you.",
  defaultLocation: {
    label: "10 Hudson Yards",
    address: "10 Hudson Yards, New York, NY 10001",
    lat: 40.75294,
    lng: -74.00208,
  },
} as const;

export const pageTitle = (title?: string) =>
  title ? `${title} · ${BRAND.name}` : `${BRAND.name} — ${BRAND.tagline}`;
