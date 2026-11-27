# Where to Joe?

*Find your next favorite corner.*

A cafe rating and discovery journal with the look of a specialty-coffee publication and a real rating engine underneath. You can rank cafes on six equally weighted categories, find them on a map around any starting point, compare them side by side, and keep a shared wishlist and visit journal.

Built with Next.js 14 (App Router), TypeScript, Tailwind, Firebase Firestore, Google Places API (New) and the Google Maps JavaScript API. Deploys on Vercel.

---

## Features

| Area | What it does |
|---|---|
| **Rankings** (home) | Overall leaderboard with photo, neighborhood, distance, workability and the cafe's two strongest categories. You can sort by Overall or any one category. Fully rated and provisional cafes are ranked in **separate tiers**. Side columns show top coffee, best workability, best atmosphere and recently added. The page also has a search box and shows the current starting location. |
| **Discover** | One search box for the whole cafe collection: name, neighborhood, address, city or characteristic. Filter by price, overall score, workability, working traits (Wi-Fi, outlets, calm, seating, tables, linger-friendly), tags, "fully rated only" and "saved only"; sort five ways. Press Enter (or *Search Google*) to look up the same query on Google Places, inline below the journal results. |
| **Nearby** | Open it and see cafes around the selected starting location, no setup. Shows six random picks (journal cafes and unrated Google cafes) with photo, rating and distance; **Shuffle** draws a new set and doesn't repeat a cafe until everything in range has been shown. *See all* lists every cafe in range by distance. The map always shows exactly the listed cafes; hovering or selecting syncs list and markers. Google-only cafes open their own page (`/place/[id]`) with *Add & rate*. On mobile there is a List/Map toggle. |
| **Starting location** | Default is 10 Hudson Yards. You can search an address, landmark, business, neighborhood or city, or use your current location. You can save, switch and remove named locations. Radius options are 0.5, 1, 2, 5 and 10 mi (default 1). The location and radius are kept between visits. |
| **Cafe detail** | Photo and gallery (with Google attribution), leaderboard position, overall score with its status, six category bars, and all six workability details with notes. Also price, hours, website, phone, distance and estimated walking time. The Google rating is shown in its own box. You can log visits (date, notes, observations, reasons to return, photos) and remove the cafe. |
| **Rating sheet** | 0–10 slider plus a number box for each score, with an explicit *Not rated* state. You can add workability notes, edit tags, price and location fields. A live score preview updates as you type. Saves write only the fields you changed. |
| **Compare** | Two to four cafes. Shows overall, the six categories, the six workability details, price and distance as bars. The better value in each row is highlighted in sage, and each cafe shows how many categories it leads. Missing values show as *Not rated* and never count as a win. The selection can be shared with `/compare?ids=a,b`. |
| **Saved** | Shared wishlist. Sort by overall, workability, coffee, date saved or name. You can save from any card, the map preview, the detail page or Google search ("Save for later"). |

## What counts as a cafe

A business is included because it **functions as a cafe**, not because it sells coffee. The rules live in `src/lib/classify.ts` and are shared by the server (Places nearby/search) and the client (journal cafes), so Rankings, Discover, Nearby, Saved and search all agree. There is no list of blocked brands.

- Google's single best-fit **`primaryType`** decides first: `cafe`, `coffee_shop`, `tea_house`, … are cafes; `fast_food_restaurant` / `hamburger_restaurant` are not.
- Gas stations, convenience stores, grocery/supermarkets, department/discount stores and pharmacies are never cafes, whatever secondary types they carry (e.g. Wawa, 7-Eleven).
- Bakeries, brunch spots and dessert shops count when Google also lists cafe service (e.g. Paris Baguette).
- Other businesses (restaurants, bookshops, bars) count only when Google lists a cafe *and* the business is named as one.
- Nearby also asks Google to leave out fuel, convenience, grocery and fast-food businesses up front, and merges *nearest* and *most popular* rankings for a deeper pool.
- **Manual corrections:** a cafe page has *Not a cafe? Exclude it* (or *It is a cafe — include it* on an excluded record); a Google-only cafe page has *Not a cafe? Hide it everywhere*; search results that aren't counted as cafes can still be added with *It's a cafe — add & rate*. Corrections are stored on the cafe record (`classOverride`) and always win. Discover lists excluded journal entries for review.

## Scoring rules

All scoring lives in `src/lib/scoring.ts`, and the tests in `src/lib/__tests__/` check it.

- **Six primary categories**, each scored 0–10: Coffee, Food, Atmosphere, Service, Value, Workability.
- **Overall** = the arithmetic mean of the *rated* primary categories. There are no weights, and intermediate values are not rounded. Scores are displayed to one decimal place.
- **Workability** = the mean of its *rated* details: seating, power outlets, Wi-Fi, noise (higher = better for working), table space and time friendliness.
- **Missing is never zero.** An unrated category or detail is left out of the mean. A score of 0 is a real rating.
- **Completeness policy:**
  - Workability counts as a rated primary category once **4 of its 6** details are rated. It is *complete* only when all 6 are rated.
  - **Definitive**: all 6 categories are rated **and** workability is complete. Only these cafes appear in the main overall leaderboard.
  - **Provisional**: at least 4 of 6 categories are rated. These cafes are ranked in a separate, clearly marked tier and shown with a dotted clay underline and a "Provisional" tag.
  - **Insufficient**: fewer than 4 categories are rated. No overall score is published; the cafe is listed as "awaiting ratings".
- Ties share a rank (1, 2, 2, 4).
- Working traits (e.g. "Strong Wi-Fi") come **only from manual ratings ≥ 7**. Nothing is inferred from reviews.

## Architecture

```
src/
  app/                    Next.js routes
    page.tsx              Rankings (home)
    discover/ nearby/ compare/ saved/ add/
    cafe/[id]/            Detail;  cafe/[id]/rate/  Rating sheet
    api/places/{search,nearby,details,photo}/  Server-side Google Places
    api/geocode/          Starting-location lookup
  components/             UI (Shell, LocationPicker, Score, CafeCard, map/…)
  lib/
    brand.ts              Name, tagline, default location (central config)
    types.ts              Cafe data model
    scoring.ts ranking.ts filters.ts compare.ts geo.ts   Pure domain logic
    cafes-context.tsx     Cafe data + actions (realtime subscription)
    location-context.tsx  Starting location, radius, saved locations
    compare-context.tsx   Compare selection
    data/                 DataStore interface → FirestoreStore | LocalStore
    server/               Places client, two-level cache, Firestore REST
  middleware.ts           Per-IP rate limits on /api/*
```

### What came from bar-rating

I reviewed `Sdrucker6637/bar-rating` and reused these patterns in adapted, independent form. Nothing in that repo was changed.

- Places API (New) calls kept on the **server** with field masks, and real Google failures returned as errors (502) instead of empty results.
- A **shared Firestore REST cache** that never stores empty results, plus the FNV-1a cache keys.
- The **per-IP rate-limit middleware** (`rateLimit.ts`, copied as-is).
- The shared, no-login data model and the open-but-scoped `firestore.rules` approach.
- Haversine distance and walking-time estimates.

What is different, and why:

- **One document per cafe** (`wtj_cafes/{id}`) instead of one shared array document. Edits are **dotted-path field updates** (`ratings.coffee`, `workability.wifi.note`), so two people editing different fields can't overwrite each other, and there's no 1 MiB ceiling on the whole journal.
- The **modular Firebase v10 SDK**, configured from env vars instead of a hard-coded config.
- **Google Maps** with HTML overlay markers instead of Leaflet.
- A completely **new visual system**.

### Data model (Firestore)

All collections are prefixed `wtj_`, so they can never collide with the bar app's data, even in the same Firebase project.

| Collection | Doc | Key fields |
|---|---|---|
| `wtj_cafes` | `p_<placeId>` (Google) or `c<random>` (manual) | `name, placeId, address, neighborhood, city, lat, lng, priceLevel (0–4\|null)`, `ratings {coffee, food, atmosphere, service, value}` (number\|null), `workability {seating, outlets, wifi, noise, tableSpace, timeFriendliness: {score, note}}`, `tags[]`, `saved, savedAt`, `google {rating, userRatingCount, mapsUri, website, phone, openingHours[], businessStatus, editorialSummary, types[], photos[], fetchedAt}`, `createdAt, updatedAt, ratedAt` |
| `wtj_visits` | `v<random>` | `cafeId, date (yyyy-mm-dd), notes, observations, reasonsToReturn, createdAt` |
| `wtj_photos` | `ph<random>` | `cafeId, visitId, dataUrl` (JPEG compressed in the browser to ≤ ~700 KB), `caption, createdAt` |
| `wtj_placesCache` | hashed key | `at, key, json` — server cache of Google responses |

- Overall and workability scores are **computed, not stored**, so they can never drift from the rules.
- Google facts sit in their own `google` object, separate from the site's ratings. Details are fetched once when a cafe is added and refreshed at most weekly when someone views it.
- The **starting location, saved locations, radius and compare selection** are stored in each browser's localStorage, not in the shared database. A home or office address is personal, and the rest of the app has no login.

### Cost controls for Google APIs

- Every Places call goes through the server; the API key never reaches the browser. Photos are proxied by redirecting to the short-lived `googleusercontent` URL.
- Three caching layers: a per-session client memo with in-flight de-duplication; an in-memory server LRU, also with in-flight de-duplication; and a shared Firestore cache (24 h for search/nearby, 3 days for details). On top of that, `Cache-Control: s-maxage` lets Vercel's CDN answer repeat requests.
- Nearby cache keys round the center to ~100 m.
- Starting-location lookups use a lighter field mask.
- Walking time is **estimated** (distance × 1.25 ÷ 1.34 m/s) instead of calling a paid routing API.
- Rate limits per IP: 30/min for Places, 20/min for geocode, 120/min for photos.

### Local mode

If the `NEXT_PUBLIC_FIREBASE_*` variables are not set, the app uses `LocalStore`, which has the same interface as Firestore but saves to localStorage. A banner says data is stored in this browser only, and an empty journal offers a clearly labeled **fictional** sample. That sample is never written to Firestore. If `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` is not set, Nearby shows a schematic map with no tiles; markers, selection and the radius ring still work. If the Places key is missing, Google-backed features show an explicit "not configured" message instead of empty results.

## Environment variables

Copy `.env.example` to `.env.local` and set the variables in Vercel → Project Settings → Environment Variables.

| Variable | Where it's used | Required |
|---|---|---|
| `GOOGLE_PLACES_API_KEY` | Server only. Places API (New): search, nearby, details, photos, location lookup | Yes, for Google features |
| `FIREBASE_PROJECT_ID` | Server. Shared Places cache (defaults to `NEXT_PUBLIC_FIREBASE_PROJECT_ID`) | Optional |
| `NEXT_PUBLIC_FIREBASE_API_KEY` | Browser. Firestore web SDK | Yes, for a shared journal |
| `NEXT_PUBLIC_FIREBASE_PROJECT_ID` | Browser | Yes, for a shared journal |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`, `NEXT_PUBLIC_FIREBASE_APP_ID` | Browser | Recommended |
| `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` | Browser. Maps JavaScript API; **restrict by HTTP referrer** | Yes, for the real map |

Firebase web keys and the Maps key are public by design; access is controlled by Firestore rules and Google Cloud key restrictions. Restrict the Places key to the **Places API (New)** only.

## Development

```bash
npm install
npm run dev            # http://localhost:3000
npm run typecheck
npm test               # unit tests (vitest)
npm run build && npx next start -p 3100 &
BASE_URL=http://localhost:3100 npm run test:e2e   # Playwright interaction tests
npm run test:rules     # Firestore security rules in the emulator (needs Java + firebase-tools)
```

## Deployment (Vercel)

1. **Firebase.** I recommend a new Firebase project for this app, such as `where-to-joe`. Enable Firestore in production mode, then run `firebase deploy --only firestore:rules` from this repo. If you would rather reuse the bar-rating project, its own `firestore.rules` denies every unknown collection, so you would need to merge in the `wtj_*` blocks from this repo's rules. That counts as a change to the bar app's deployment, so decide it on purpose.
2. **Google Cloud.** Enable *Places API (New)* and *Maps JavaScript API*. Create two keys: one server key restricted to the Places API, and one browser key restricted to the Maps JavaScript API and your domains.
3. **Vercel.** Import `sdrucker6637/where-to-joe` (the Next.js framework is detected automatically), add the environment variables above, and deploy. No build settings need changing.

## Known limitations

- **No authentication, by design.** As in bar-rating, anyone with the link can rate, edit and delete. The Firestore rules check the shape and size of writes but can't stop vandalism. The `wtj_placesCache` collection can also be written without auth, which is the same trade-off bar-rating makes. Adding per-user ownership would mean introducing Firebase Auth and changing the data model, so that should be discussed before doing it.
- **Ratings are one shared value per cafe**, not an average of several reviewers. Visit notes are shared too.
- Nearby search returns at most **20 Google results** per search (an API limit). At larger radii, results lean toward the most popular cafes.
- **Walking time is an estimate**, not a routed time.
- Photos are compressed in the browser and stored as Firestore documents (≤ ~700 KB each). That works for a personal journal; at larger scale, Firebase Storage would be the better choice.
- Manually added cafes have no coordinates, so they don't appear on the map or in distance sorting until they are added through Google.
- Gemini enrichment was deliberately left out. The only descriptive text is Google's own editorial summary, with attribution, and no attributes are inferred.
- The real Google APIs were **not** exercised in CI because no keys were available. They are covered by mocked network responses in the e2e tests.
