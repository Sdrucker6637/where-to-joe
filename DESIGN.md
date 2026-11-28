---
name: Where to Joe? — The Coffee Paper
description: An independent cafe guide set like a coffee publication; the circle's own scores are the front page.
colors:
  paper: "#F4EEE0"
  paper-raised: "#FAF6EC"
  sage: "#A7B693"
  sage-wash: "#DDE4CF"
  sage-deep: "#66805A"
  olive: "#3E4A26"
  olive-ink: "#2F3A1C"
  espresso: "#2A1F17"
  roast: "#594636"
  muted: "#6B6150"
  caramel: "#C2955A"
  caramel-ink: "#7D5822"
  caramel-wash: "#F2E4CA"
  terracotta: "#B25E3E"
  terracotta-ink: "#8F4529"
  cat-coffee: "#6B4430"
  cat-food: "#C9A04B"
  cat-atmosphere: "#B25E3E"
  cat-service: "#5E8B87"
  cat-value: "#8C7A3A"
  cat-workability: "#3F5B46"
typography:
  display:
    fontFamily: "Bodoni Moda, Didot, Georgia, serif"
    fontSize: "84px"
    fontWeight: 500
    lineHeight: 0.92
    letterSpacing: "-0.03em"
  headline:
    fontFamily: "Bodoni Moda, Didot, Georgia, serif"
    fontSize: "44px"
    fontWeight: 500
    lineHeight: 1
    letterSpacing: "-0.02em"
  voice:
    fontFamily: "Bodoni Moda Italic, Didot, Georgia, serif"
    fontSize: "26px"
    fontWeight: 400
    lineHeight: 1.1
  numeral:
    fontFamily: "Big Shoulders Display, Arial Narrow, sans-serif"
    fontSize: "52px"
    fontWeight: 800
    lineHeight: 0.9
  dept:
    fontFamily: "Big Shoulders Display, Arial Narrow, sans-serif"
    fontSize: "15px"
    fontWeight: 700
    letterSpacing: "0.06em"
  body:
    fontFamily: "Familjen Grotesk, Helvetica Neue, Arial, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.5
rounded:
  none: "0px"
  full: "9999px"
components:
  button-primary:
    backgroundColor: "{colors.olive}"
    textColor: "{colors.paper}"
    rounded: "{rounded.none}"
    padding: "0 16px"
    height: "40px"
  button-primary-hover:
    backgroundColor: "{colors.olive-ink}"
  overall-stamp:
    textColor: "{colors.espresso}"
    rounded: "{rounded.full}"
    size: "74px"
  chip:
    textColor: "{colors.roast}"
    rounded: "{rounded.full}"
    padding: "0 12px"
---

# Design System: Where to Joe? — The Coffee Paper

## Overview

**Creative North Star: "The Coffee Paper"**

Where to Joe? is set like an independent coffee publication that a few friends print for themselves. Every page is a spread: a printed masthead with a running line, numbered departments instead of an app bar, and a front page where the circle's No. 1 cafe is the cover story. Typography carries the identity: Bodoni Moda's hairline contrast and dramatic italic for names and the circle's voice, Big Shoulders' tall condensed figures for every rank and score, and Familjen Grotesk for the working text. Colour is used like ink on newsprint: cream paper, sage fields and highlighter strokes, an olive spine, espresso type.

When there is no photograph, nothing pretends to be one: the score becomes the picture, set at poster scale over a sparse halftone.

**Key Characteristics:**
- Printed masthead with a double rule; numbered departments (01–05) as navigation.
- Two-digit editorial rank numerals; ties print as "=02".
- The overall score as an ink stamp (ring); dashed caramel when provisional.
- Six custom category glyphs, always in their category ink.
- Italic Bodoni as the circle's voice: field notes, asides, active states.
- Sparse riso halftone in sage for the paper's big moments only.

## Colors

Cream paper, generous sage, an olive spine, espresso ink; caramel and terracotta are rare marks.

### Primary
- **Olive Spine** (olive): primary actions, the phone department bar, the footer band, top-three rank numerals, definitive stamps.

### Secondary
- **Sage Field** (sage / sage-wash): the leaders band, score posters, the "Ranked by" highlighter stroke, active phone tab, filter and Google sections.

### Tertiary
- **Terracotta Ink** (terracotta / terracotta-ink): the "?" in the name, quote marks around field notes, the active department number, winning stars. Never a fill behind text.
- **Caramel** (caramel / caramel-ink / caramel-wash): provisional states only.

### Neutral
- **Newsprint** (paper): the canvas. **Espresso / Roast / Muted**: type tiers.

### Named Rules
**The Category Ink Rule.** The six category hues mark rating data and nothing else: glyphs, score rules, the winning bar in Compare, and the "Ranked by" highlighter when sorting by that category.

**The No Fake Photo Rule.** A missing photograph is never replaced by a placeholder image. Layouts drop the image slot, or the score becomes the picture.

## Typography

**Display / Names:** Bodoni Moda (optical sizes, 400–900, with italic)
**Numerals / Departments:** Big Shoulders Display (100–900)
**Body / UI:** Familjen Grotesk (400–700, with italic)

**Character:** High-contrast editorial serif against a tall civic condensed face; the grotesque stays out of the way.

### Hierarchy
- **Display** (Bodoni 500, 52–84px, 0.92): front-page and empty-state statements, cafe names on detail pages.
- **Headline** (Bodoni 500, 30–68px): department openers and section titles, often roman + italic in one line.
- **Voice** (Bodoni italic 400, 17–30px): field notes, asides, the active nav state.
- **Numeral** (Big Shoulders 800–900, 22–260px): ranks, scores, folios, counts.
- **Dept** (Big Shoulders 700 caps, 12–19px, +0.06em): navigation, column heads, small printed labels. Never above a heading.
- **Body** (Familjen 16px, 1.5): everything functional.

### Named Rules
**The Three Voices Rule.** Names and opinions in Bodoni, numbers in Big Shoulders, instructions in Familjen. A number is never set in Bodoni; an instruction is never set in italic.

## Layout

1200px page; asymmetric two-column spreads (5/7 on the front page, 5/6 on empty states). Lists are open: entries separated by espresso hairlines at 20%, no cards. Section changes are full-bleed colour (sage leaders band, olive footer) rather than boxed panels. Phones: the department bar is fixed at the bottom; the No. 1 poster collapses so the table starts in the first screen.

## Elevation & Depth

Flat, like print. Depth only for things that float over the page (location popover, map preview, compare line), using one soft shadow (`0 10px 30px -8px rgb(42 31 23 / 0.28)`). No hard offset shadows.

## Shapes

Square-shouldered buttons and fields (0 radius); circles only for the score stamp, compare letters, and filter chips. Rules do the structural work: the masthead double rule (3px + 1px), 3px espresso section rules, 20% hairlines between entries.

## Components

### Overall stamp
- A ring with the condensed figure inside and a dept-caps label. Definitive: 2–3px olive ring. Provisional: dashed caramel-ink ring, "Prov.". Unpublished: dotted muted ring. The large size is rotated −3°.

### Guide line
- Six columns: glyph + abbreviation (dept caps), figure, and a 3px rule in the category ink whose length is the score. Unrated: dash over a crossed track. Phones use the pocket version: initial + figure + rule.

### "Ranked by" line
- Sort options as running text; the selected option turns Bodoni italic over a highlighter stroke in sage, or in the category's own ink when sorting by a category.

### Navigation
- Desktop: numbered departments (figure + dept caps); active is Bodoni italic on a sage stroke. Phones: olive bar, number over label; active cell turns paper with an italic label.

### Inputs
- Search fields are printed lines: no box, a 2px espresso rule, italic Bodoni placeholder. Form inputs elsewhere are square boxes with an olive focus ring.

## Do's and Don'ts

### Do:
- **Do** let the number lead: ranks and the No. 1 score at poster scale.
- **Do** use the italic voice for the circle's opinions ("Go for the coffee.").
- **Do** keep category hues for rating data only.

### Don't:
- **Don't** put a label above a heading, or box sections into cards.
- **Don't** show a placeholder image where a photo is missing.
- **Don't** use hard offset shadows, one-sided bars, or stock icons for navigation.
