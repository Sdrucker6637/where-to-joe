import type { Config } from "tailwindcss";

/**
 * Where to Joe? design tokens. Values live as CSS variables in
 * src/app/globals.css (single source of truth); Tailwind just names them.
 *
 *   ivory     page background (warm paper)
 *   paper     raised surface — cards, panels
 *   stone     secondary surface — wells, chips, image placeholders
 *   line      restrained neutral borders
 *   espresso  primary type
 *   roast     secondary type (AA on ivory)
 *   muted     tertiary type / metadata (AA on ivory at ≥14px)
 *   sage      primary accent for fills, markers, bars
 *   sage-ink  sage darkened for text & focus (AA on ivory)
 *   crema     soft accent wash
 *   clay      provisional / warning — used sparingly
 */
const v = (name: string) => `rgb(var(--${name}) / <alpha-value>)`;

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ivory: v("ivory"),
        paper: v("paper"),
        stone: v("stone"),
        line: v("line"),
        espresso: v("espresso"),
        roast: v("roast"),
        muted: v("muted"),
        sage: v("sage"),
        "sage-ink": v("sage-ink"),
        "sage-wash": v("sage-wash"),
        crema: v("crema"),
        clay: v("clay"),
        "clay-wash": v("clay-wash"),
        danger: v("danger"),
      },
      fontFamily: {
        serif: ["var(--font-serif)", "Georgia", "serif"],
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
      },
      borderRadius: {
        DEFAULT: "3px",
        sm: "2px",
        md: "4px",
        lg: "6px",
      },
      maxWidth: {
        page: "1200px",
      },
      letterSpacing: {
        label: "0.08em",
      },
    },
  },
  plugins: [],
};

export default config;
