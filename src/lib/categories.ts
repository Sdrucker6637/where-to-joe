import type { PrimaryCategory, WorkSubcategory } from "./types";

export const CATEGORY_META: Record<
  PrimaryCategory,
  { label: string; short: string; blurb: string }
> = {
  coffee: { label: "Coffee", short: "Coffee", blurb: "Quality, craft and consistency of the cup." },
  food: { label: "Food", short: "Food", blurb: "Pastries, plates and anything worth ordering with it." },
  atmosphere: { label: "Atmosphere", short: "Atmos", blurb: "Light, design, music and how the room feels." },
  service: { label: "Service", short: "Serv", blurb: "Warmth, speed and knowledge behind the counter." },
  value: { label: "Value", short: "Value", blurb: "What you get for what you pay." },
  workability: { label: "Workability", short: "Work", blurb: "How well the cafe works as a place to get things done." },
};

export const WORK_META: Record<
  WorkSubcategory,
  { label: string; hint: string; placeholder: string }
> = {
  seating: {
    label: "Seating",
    hint: "Availability and comfort of seats.",
    placeholder: "e.g. long communal bench, usually a free seat before 10am",
  },
  outlets: {
    label: "Power outlets",
    hint: "How easy it is to find a plug.",
    placeholder: "e.g. outlets under the window counter only",
  },
  wifi: {
    label: "Wi-Fi",
    hint: "Speed and reliability — verify, don't assume.",
    placeholder: "e.g. tested 45 Mbps down, password on receipt",
  },
  noise: {
    label: "Noise",
    hint: "Higher = better for working (calmer, steadier sound).",
    placeholder: "e.g. quiet mornings, loud grinder at lunch",
  },
  tableSpace: {
    label: "Table space",
    hint: "Room for a laptop, notebook and a cup.",
    placeholder: "e.g. small two-tops, one large table in back",
  },
  timeFriendliness: {
    label: "Time friendliness",
    hint: "How comfortable it is to stay for hours.",
    placeholder: "e.g. no laptop limits, staff happy to let you linger",
  },
};

/** Signature color per category (CSS custom property name, see globals.css). */
export const CATEGORY_COLOR: Record<PrimaryCategory, string> = {
  coffee: "--cat-coffee",
  food: "--cat-food",
  atmosphere: "--cat-atmosphere",
  service: "--cat-service",
  value: "--cat-value",
  workability: "--cat-workability",
};
export const catColor = (k: PrimaryCategory, alpha = 1) => `rgb(var(${CATEGORY_COLOR[k]}) / ${alpha})`;
/** Which category fills take light text (large text only; honey takes dark). */
export const CATEGORY_ON_DARK_TEXT: Record<PrimaryCategory, boolean> = {
  coffee: true, food: false, atmosphere: true, service: true, value: true, workability: true,
};

export const PRICE_LABELS = ["Free", "$", "$$", "$$$", "$$$$"];
export const priceLabel = (p: number | null) =>
  p === null || p === undefined ? "—" : PRICE_LABELS[p] ?? "—";
