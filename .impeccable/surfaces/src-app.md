---
version: 1
slug: "src-app"
primary_target: "src/app"
related_targets: ["src/components"]
---

# Surface brief: Where to Joe? app (all routes)

Scope: whole web app (Rankings, Discover, Nearby + map, cafe detail, rating sheet, Compare, Saved, Google place page, Add, location picker). Mode: Operate.
Audience/job: the owner and a small circle, mostly on a phone outdoors, choosing a cafe now; at a desk rating, comparing, browsing.
Constraints: all functionality, data, scoring and test ids preserved. Owner chose: rankings stay first on home (tight on phones); photo-less cafes get a quiet monogram; fix all five critique priorities (phone-first path, type system, color meaning, page monotony, mobile Discover filters).

## Direction contract

THESIS: The circle's own pocket guide. Ratings are set the way an insider's pocket guide sets them: dense ranked entries with a score column per category and a bold overall, short field notes in the journal's voice. Refuses the magazine-cover template (kicker + rule + italic-accent masthead, pill controls, identical cards, beige bands).

OWN-WORLD: Warm ivory paper ground; sage is the guide's cloth cover (header shell, section fields, selection); deep olive is the spine (active nav, primary actions, footer, mobile tab bar); espresso type. Caramel and muted terracotta only as small marks (rank tabs, provisional stamp, the "?"). Six category hues reserved for category data only. Young Serif for names and headlines, Archivo (width axis) for UI, condensed tabular for score columns. Square 2px corners, flat tonal depth, no offset shadows, no pills for controls.

STORY: Open, see the ranked guide; scan six columns and a bold overall; tap an entry and immediately see how far, how long a walk, open hours and directions; or switch to Nearby and shuffle.

FIRST VIEWPORT: Sage cover header (wordmark, nav, starting-location button). Under it one line: "Rankings" title, count, search. Then the thumb-index category tabs and the first guide entries: rank tab, name, neighborhood · walk, six score columns, overall. On a phone the first entry is visible without scrolling.

FORM: Pocket guide (candidate 1 of 7, Impeccable's pick; assigned was 4, Guest Check, declined by owner). seed:e58ac3b3d0a0d37b
Signature move: the guide line (six abbreviated score columns plus overall) used everywhere a cafe appears, and thumb-index tabs as category sort.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
