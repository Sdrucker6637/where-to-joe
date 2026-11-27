---
name: Where to Joe? (incumbent, pre-2026 redesign)
description: Snapshot of the visual system as of commit 707ae7e, captured before the redesign as reference and anti-reference.
colors:
  cream: "#FBF4E8"
  paper: "#FFFBF4"
  stone: "#F2E6D0"
  tan: "#EBD9BC"
  crema: "#F5E4C9"
  caramel: "#D4A26A"
  line: "#E2D0B4"
  espresso: "#2A1A12"
  roast: "#5A3E30"
  muted: "#7A6050"
  terracotta: "#BE4F27"
  terracotta-ink: "#A03D1A"
  ochre: "#DEA43A"
  forest: "#24513D"
  sage: "#7C9A6A"
  clay: "#8A600E"
typography:
  display:
    fontFamily: "Instrument Serif, Georgia, serif"
    fontSize: "7.5rem"
    fontWeight: 400
    lineHeight: 0.86
    letterSpacing: "-0.03em"
  headline:
    fontFamily: "Instrument Serif, Georgia, serif"
    fontSize: "2.75rem"
    fontWeight: 400
    lineHeight: 0.98
  body:
    fontFamily: "Bricolage Grotesque, Helvetica Neue, Arial, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Bricolage Grotesque, Helvetica Neue, Arial, sans-serif"
    fontSize: "11px"
    fontWeight: 700
    letterSpacing: "0.12em"
rounded:
  sm: "2px"
  DEFAULT: "3px"
  full: "9999px"
components:
  button-primary:
    backgroundColor: "{colors.terracotta}"
    textColor: "{colors.paper}"
    rounded: "{rounded.full}"
    padding: "8px 16px"
  chip:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.roast}"
    rounded: "{rounded.full}"
    padding: "4px 12px"
---

# Design System: Where to Joe? (incumbent snapshot)

<!-- Captured by /impeccable document before the 2026 redesign. The redesign replaces this file; this version survives in git history (commit 707ae7e) as the "before" reference. -->

## Overview

**Creative North Star: "The Beige Broadsheet"** (descriptive label for the retired system)

A warm-paper editorial system: cream page, heavy 2–3px espresso rules, oversized Instrument Serif headlines with terracotta italics, and condensed 800-weight Bricolage numerals for scores. Category colors (mahogany, ochre, terracotta, sage, caramel, forest) color-code the six ratings. Colored "bands" (tan, forest, ochre washes) with an SVG grain separate homepage sections. Cafes without photos get a colored plate with serif initials and dashed rings.

**Key Characteristics:**
- Terracotta is the brand action color; sage is a minor accent; most surfaces are beige (cream, crema, stone, tan).
- Pill-shaped buttons, chips, radius toggles and search fields everywhere.
- Hard offset "print" shadows (`6px 6px 0 terracotta`) on popovers and previews.
- Uppercase tracked kickers above every section.

## Colors

Warm beige-dominant palette with terracotta as the action color.

### Primary
- **Terracotta** (#BE4F27): primary buttons, italics in headlines, map radius ring, rank badges.

### Secondary
- **Forest** (#24513D): "fully rated" tag, workability category, recently-added band.

### Neutral
- **Cream / Paper / Stone / Tan / Crema** (#FBF4E8 / #FFFBF4 / #F2E6D0 / #EBD9BC / #F5E4C9): page, raised surfaces, wells and bands; five near-identical beiges.
- **Espresso / Roast / Muted** (#2A1A12 / #5A3E30 / #7A6050): text tiers and heavy rules.

## Typography

**Display Font:** Instrument Serif (Georgia fallback)
**Body Font:** Bricolage Grotesque (opsz/wdth/wght variable)

**Character:** High-contrast condensed display serif with terracotta italics over a quirky grotesque; scores set as condensed heavy numerals.

## Layout

1240px max page width; 16/24px gutters. Homepage: masthead + espresso stats box, leaderboard with a feature entry and two runner-ups, three equal shortlist columns, a four-up recently added grid. Discover: 16rem filter sidebar + card list. Nearby: full-bleed 40/60 list and map split.

## Elevation & Depth

Flat surfaces with hard offset shadows (`6px 6px 0`, `8px 8px 0`) on floating panels; no soft shadows.

## Shapes

Mixed: 2–4px radii on cards and inputs, full pills on buttons, chips and toggles; square photo crops with 2px espresso borders.

## Do's and Don'ts

Recorded as anti-reference for the redesign (owner's critique):

### Don't:
- **Don't** let beige carry the whole palette; five beiges read as one.
- **Don't** default to pill buttons and chips for every control.
- **Don't** repeat identical card rows and equal three-column grids for every section.
