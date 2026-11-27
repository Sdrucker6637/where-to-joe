# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

The owner and a small circle of friends who share one cafe journal. They are insiders: they know the six-category scoring, they rate the cafes themselves, and they argue about the rankings. The most common moment is out and about, on a phone, deciding where to go right now; rating, comparing and browsing happen too, but the phone-in-hand decision is the one to serve first.

## Product Purpose

Where to Joe? is a shared cafe journal with a real rating engine. The circle rates cafes on six equally weighted categories (coffee, food, atmosphere, service, value, workability), and the app ranks them, finds them around any starting point, compares them side by side, and keeps a shared wishlist and visit log. Success is someone in the circle opening it and knowing where to go within a minute, and trusting the ranking because it is their own.

## Positioning

These are the circle's own ratings, not crowd reviews. Scores are hand-entered, missing scores never count as zero, and a cafe only earns a definitive rank once every category and every workability detail is rated; partially rated cafes are ranked separately as provisional. Google data (ratings, hours, photos) is shown but always kept apart from the journal's own scores. Only businesses that function as cafes qualify: no gas stations, convenience stores or fast food.

## Operating Context

- Mostly phones, on the street, choosing nearby: Nearby shows random picks around a chosen starting location with a map, and Shuffle draws a different set.
- At home or a desk: rating a cafe after a visit (0–10 per category, workability broken into six details with notes), logging visits with photos, comparing two to four cafes, browsing the full collection.
- No accounts: anyone with the link can rate and edit; data is shared through Firestore, or kept in the browser in local mode.
- Starting location defaults to 10 Hudson Yards, New York, and can be searched, set from the device, and saved.

## Capabilities and Constraints

- Pages: Rankings (home leaderboard with definitive and provisional tiers, category sorts, shortlists), Discover (search, filters, sort, inline Google search), Nearby (random picks, map), Compare, Saved, cafe detail, rating sheet, Google-place page, Add cafe.
- Next.js 14 App Router, TypeScript, Tailwind, Firebase Firestore, Google Places API (New), Google Maps JS API; deployed on Vercel.
- Scoring rules live in `src/lib/scoring.ts` and are fixed product truth; the classification rules live in `src/lib/classify.ts`.
- Cafe photos come only from Google Places (with attribution) or visit uploads. When a cafe has no photo, the fallback must not imply it depicts that cafe.

## Brand Commitments

- The name **Where to Joe?**, including the question mark, is fixed.
- Everything else (tagline, logo mark, palette, type) is open to redesign.
- Requested direction for the 2026 redesign (binding brief from the owner): warm cream canvas, substantial sage, deeper olive, espresso, selective caramel and terracotta; an expressive editorial serif paired with a characterful sans (not Playfair + Inter); the feel of an independent specialty-coffee publication.

## Evidence on Hand

- Real data lives in the shared Firestore journal; the repo has only a fictional sample journal (`src/lib/sampleData.ts`) for local mode.
- No brand photography, illustration, testimonials or press. Do not fabricate any.

## Product Principles

1. Their ratings, not the internet's: the journal's scores lead; Google data is secondary and labeled.
2. Honest about incompleteness: provisional and unrated states are always visible, never dressed up as final.
3. Decide in a minute: on a phone, the path from opening to choosing a cafe is short.
4. Only real cafes: the collection is curated by what functions as a cafe.

## Accessibility & Inclusion

No product-specific standard was set; hold WCAG 2.2 AA contrast and keyboard access as the floor, with readable sizes on phones outdoors.
