import type { Config } from "tailwindcss";

/**
 * Where to Joe? design tokens — values live as CSS variables in
 * src/app/globals.css; Tailwind only names them.
 *
 * Surfaces   cream (page) · paper (raised) · stone (soft tan well) · tan · caramel · crema (caramel wash)
 * Ink        espresso (primary) · roast (secondary) · muted (metadata)
 * Accents    terracotta (brand / primary action) · ochre (highlight) · forest (complement) · sage
 * Semantics  clay = provisional (ochre-ink) · danger
 * Category   cat-coffee · cat-food · cat-atmosphere · cat-service · cat-value · cat-workability
 *
 * Legacy names kept so existing markup keeps working: ivory → cream,
 * sage-ink → forest, sage-wash → forest wash.
 */
const v = (name: string) => `rgb(var(--${name}) / <alpha-value>)`;
const names = [
  "cream", "ivory", "paper", "stone", "tan", "caramel", "crema", "line",
  "espresso", "roast", "muted",
  "terracotta", "terracotta-ink", "terracotta-wash",
  "ochre", "ochre-wash", "forest", "forest-wash", "sage", "sage-ink", "sage-wash",
  "clay", "clay-wash", "danger",
  "cat-coffee", "cat-food", "cat-atmosphere", "cat-service", "cat-value", "cat-workability",
];

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: Object.fromEntries(names.map((n) => [n, v(n)])),
      fontFamily: {
        serif: ["var(--font-serif)", "Georgia", "serif"],
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
      },
      fontSize: {
        // Display scale for editorial headlines
        "display-sm": ["2.75rem", { lineHeight: "0.98", letterSpacing: "-0.015em" }],
        "display-md": ["4rem", { lineHeight: "0.94", letterSpacing: "-0.02em" }],
        "display-lg": ["5.75rem", { lineHeight: "0.9", letterSpacing: "-0.025em" }],
        "display-xl": ["7.5rem", { lineHeight: "0.86", letterSpacing: "-0.03em" }],
      },
      borderRadius: { DEFAULT: "3px", sm: "2px", md: "4px", lg: "6px" },
      maxWidth: { page: "1240px" },
      letterSpacing: { label: "0.12em" },
    },
  },
  plugins: [],
};

export default config;
