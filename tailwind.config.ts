import type { Config } from "tailwindcss";

/**
 * Where to Joe? design tokens. Values live as CSS variables in
 * src/app/globals.css (see the role map there); Tailwind only names them.
 */
const v = (name: string) => `rgb(var(--${name}) / <alpha-value>)`;
const names = [
  "paper", "paper-raised", "track", "line",
  "sage", "sage-wash", "sage-deep", "olive", "olive-ink",
  "espresso", "roast", "muted",
  "caramel", "caramel-ink", "caramel-wash",
  "terracotta", "terracotta-ink", "terracotta-wash", "danger",
  "cat-coffee", "cat-food", "cat-atmosphere", "cat-service", "cat-value", "cat-workability",
  // legacy aliases (mapped into the new palette in globals.css)
  "cream", "ivory", "stone", "tan", "crema", "ochre", "ochre-wash", "forest", "forest-wash", "sage-ink", "clay", "clay-wash",
];

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: Object.fromEntries(names.map((n) => [n, v(n)])),
      fontFamily: {
        serif: ["var(--font-serif)", "Georgia", "serif"],
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        display: ["var(--font-display)", "Arial Narrow", "sans-serif"],
      },
      fontSize: {
        // Role scale. Serif roles carry names and titles; the sans carries the UI.
        meta: ["0.8125rem", { lineHeight: "1.35" }], // 13px — metadata lines
        small: ["0.875rem", { lineHeight: "1.4" }], // 14px
        title: ["1.375rem", { lineHeight: "1.1" }], // 22px — cafe names in lists
        headline: ["2rem", { lineHeight: "1.05" }], // 32px — section titles
        display: ["clamp(2.5rem, 5vw, 4.25rem)", { lineHeight: "0.98", letterSpacing: "-0.02em" }],
      },
      borderRadius: { DEFAULT: "2px", sm: "2px", md: "6px", lg: "10px" },
      maxWidth: { page: "1200px" },
      boxShadow: {
        float: "0 10px 30px -8px rgb(42 31 23 / 0.28), 0 2px 6px rgb(42 31 23 / 0.10)",
      },
    },
  },
  plugins: [],
};

export default config;
