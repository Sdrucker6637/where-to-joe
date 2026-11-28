// End-to-end interaction tests for Where to Joe?.
// Usage: npm run build && npx next start -p 3100 & ; BASE_URL=http://localhost:3100 npm run test:e2e
// Runs against local mode (no Firebase). Google endpoints are mocked at the
// network layer so tests are deterministic and never bill a real API key.
import { createRequire } from "module";
const require = createRequire(import.meta.url);
const { chromium, devices } = require("playwright");

const BASE = process.env.BASE_URL || "http://localhost:3100";
const SHOTS = process.env.SHOTS_DIR || "";
let passed = 0;
const failures = [];

async function test(name, fn) {
  try {
    await fn();
    passed++;
    console.log(`  ✓ ${name}`);
  } catch (e) {
    failures.push(name);
    console.log(`      at ${page.url()}`);
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/fail-${failures.length}.png` }).catch(() => {});
    console.log(`  ✗ ${name}\n      ${String(e.message || e).split("\n")[0]}`);
  }
}
function expect(cond, msg) {
  if (!cond) throw new Error(msg);
}
const eq = (a, b, msg) => expect(a === b, `${msg}: expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);

const ESB = { placeId: "ChIJaXQRs6lZwokRY6EFpJnhNNE", name: "Empire State Building", address: "20 W 34th St., New York, NY 10001, USA", neighborhood: "Midtown", city: "New York", lat: 40.748817, lng: -73.985428, priceLevel: null, rating: 4.7, userRatingCount: 1000, types: ["tourist_attraction"], mapsUri: "", photo: null, businessStatus: "OPERATIONAL" };
const G1 = { ...ESB, placeId: "ChIJgoogleCafeOne000001", name: "Corner Bean (Google)", lat: 40.7512, lng: -74.0001, rating: 4.4, types: ["cafe"], address: "1 Test Ave, New York" };
const G2 = { ...ESB, placeId: "ChIJgoogleCafeTwo000002", name: "Hudson Cup (Google)", lat: 40.7549, lng: -74.0041, rating: 4.1, types: ["coffee_shop"], address: "2 Test Ave, New York" };
const G3 = { ...ESB, placeId: "ChIJgoogleBakeryCafe003", name: "Paris Baguette", lat: 40.7525, lng: -73.9990, rating: 4.3, types: ["bakery", "cafe", "coffee_shop"], primaryType: "bakery", address: "3 Test Ave, New York" };
// Non-cafes Google tags with "cafe"/"coffee_shop". The server drops these; they
// are included in the mocked response to prove the client never shows them either.
const WAWA = { ...ESB, placeId: "ChIJwawaConvenience0004", name: "Wawa", lat: 40.7515, lng: -74.0010, rating: 4.2, types: ["convenience_store", "gas_station", "cafe", "coffee_shop"], primaryType: "convenience_store", address: "4 Test Ave" };
const MCD = { ...ESB, placeId: "ChIJmcdonaldsFastFood05", name: "McDonald's", lat: 40.7520, lng: -74.0030, rating: 3.6, types: ["fast_food_restaurant", "hamburger_restaurant", "cafe", "coffee_shop"], primaryType: "fast_food_restaurant", address: "5 Test Ave" };
const GOOGLE_NEARBY = [G1, G2, G3, WAWA, MCD];

async function mockGoogle(page) {
  await page.route("**/api/geocode?*", (r) => r.fulfill({ json: { results: [ESB] } }));
  await page.route("**/api/places/nearby?*", (r) => r.fulfill({ json: { results: GOOGLE_NEARBY } }));
  await page.route("**/api/places/search?*", (r) =>
    r.fulfill({ json: { results: [{ ...G1, isCafe: true }, { ...WAWA, isCafe: false, classReason: "Listed by Google as a convenience store" }] } }),
  );
  await page.route("**/api/places/details?*", (r) => {
    const id = new URL(r.request().url()).searchParams.get("id");
    const p = GOOGLE_NEARBY.find((x) => x.placeId === id) || G1;
    return r.fulfill({ json: { place: { ...p, google: { rating: p.rating, userRatingCount: 210, mapsUri: "https://maps.google.com", website: "https://example.com", phone: "(212) 555-0100", openingHours: ["Monday: 7:00 AM – 6:00 PM"], businessStatus: "OPERATIONAL", editorialSummary: "", types: p.types, primaryType: p.primaryType, photos: [], fetchedAt: Date.now() } } } });
  });
}

const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 1360, height: 900 }, permissions: ["geolocation"], geolocation: { latitude: 40.7411, longitude: -73.9897 } });
const page = await ctx.newPage();
const pageErrors = [];
page.on("pageerror", (e) => pageErrors.push(e.message));
await mockGoogle(page);
const shot = async (n) => SHOTS && page.screenshot({ path: `${SHOTS}/${n}.png` });

console.log("Where to Joe? — e2e");

await test("branding: title and wordmark", async () => {
  await page.goto(BASE + "/");
  expect((await page.title()).includes("Where to Joe?"), "browser title has brand name");
  expect((await page.getByRole("link", { name: /Where to Joe\? — home/ }).count()) === 1, "wordmark present");
});

await test("empty journal shows an empty state, then sample data loads", async () => {
  await page.locator("#blank-title").waitFor();
  await page.click('[data-testid="load-sample"]');
  await page.locator('[data-testid="leaderboard-row"]').first().waitFor();
});

await test("leaderboard separates definitive, provisional and unranked cafes", async () => {
  eq(await page.locator('[data-testid="board-definitive"] [data-testid="leaderboard-row"]').count(), 7, "definitive rows (all six categories rated)");
  eq(await page.locator('[data-testid="board-provisional"] [data-testid="leaderboard-row"]').count(), 1, "provisional rows (Grain & Garden, 4 of 6)");
  const unranked = await page.locator('[data-testid="unranked-note"]').innerText();
  expect(unranked.includes("Night Owl Espresso") && unranked.includes("Pier 57 Kiosk"), "unranked note lists the two unranked cafes");
  const first = await page.locator('[data-testid="board-definitive"] h3').first().innerText();
  eq(first, "Linden & Lamp", "No. 1");
  await shot("01-rankings");
});

await test("sorting by a category re-ranks the leaderboard", async () => {
  await page.getByRole("tab", { name: "Workability" }).click();
  eq(await page.locator('[data-testid="board-definitive"] h3').first().innerText(), "The Reading Room", "best workability");
  await page.getByRole("tab", { name: "Coffee" }).click();
  eq(await page.locator('[data-testid="board-definitive"] h3').first().innerText(), "Small Hours Coffee", "best coffee");
  await page.getByRole("tab", { name: "Overall" }).click();
});

await test("homepage search filters the leaderboard", async () => {
  await page.fill('[data-testid="rankings-search"]', "west village");
  eq(await page.locator('[data-testid="leaderboard-row"]').count(), 1, "rows matching West Village");
  await page.fill('[data-testid="rankings-search"]', "");
});

await test("rating: partial ratings are provisional, missing never counts as zero", async () => {
  await page.goto(BASE + "/cafe/demo_7/rate");
  await page.locator('[data-testid="preview-overall"]').waitFor();
  eq((await page.locator('[data-testid="preview-overall"]').innerText()).trim(), "—", "2/6 → no overall");
  await page.locator('[data-testid="rate-service"] input[type="number"]').fill("7");
  await page.locator('[data-testid="rate-value"] input[type="number"]').fill("6");
  await page.locator('[data-testid="rate-value"] input[type="number"]').blur();
  // (8.2 + 8.0 + 7 + 6) / 4 = 7.3
  eq((await page.locator('[data-testid="preview-overall"]').innerText()).trim(), "7.3", "provisional mean of 4");
  await page.locator('[data-testid="rate-workability"] input[type="number"]').fill("9");
  await page.locator('[data-testid="rate-workability"] input[type="number"]').blur();
  expect((await page.locator('[data-testid="preview-work"]').innerText()).includes("9.0"), "workability is one score");
  // (8.2 + 8.0 + 7 + 6 + 9) / 5 = 7.64
  eq((await page.locator('[data-testid="preview-overall"]').innerText()).trim(), "7.6", "workability counts like any category");
  await page.fill('[data-testid="work-note"]', "Two plugs by the window; Wi-Fi fine");
  await shot("02-rate");
  await page.click('[data-testid="save-ratings"]');
  await page.waitForURL("**/cafe/demo_7");
  eq((await page.locator('[data-testid="overall-score"]').innerText()).trim(), "7.6", "detail shows saved score");
});

await test("ratings persist after refresh", async () => {
  await page.reload();
  await page.locator('[data-testid="overall-score"]').waitFor();
  eq((await page.locator('[data-testid="overall-score"]').innerText()).trim(), "7.6", "after reload");
  eq((await page.locator('[data-testid="workability-score"]').innerText()).trim(), "9.0", "workability score shown");
  expect((await page.locator('[data-testid="work-note-view"]').innerText()).includes("Two plugs by the window"), "workability note shown");
});

await test("clearing a score removes it (not zero)", async () => {
  await page.goto(BASE + "/cafe/demo_7/rate");
  await page.locator('[data-testid="rate-value"]').getByRole("button", { name: "Clear" }).click();
  await page.locator('[data-testid="rate-workability"]').getByRole("button", { name: "Clear" }).click();
  // (8.2 + 8 + 7) / 3 → below threshold
  eq((await page.locator('[data-testid="preview-overall"]').innerText()).trim(), "—", "3 categories → no overall");
  await page.click('[data-testid="save-ratings"]');
  await page.waitForURL("**/cafe/demo_7");
});

await test("changing the starting location (address search) and persistence", async () => {
  await page.goto(BASE + "/");
  await page.click('[data-testid="location-chip"]');
  await page.getByPlaceholder("Address, landmark, business, neighborhood or city").fill("empire state building");
  await page.getByRole("button", { name: "Find" }).click();
  await page.getByRole("button", { name: /Empire State Building/ }).click();
  expect((await page.locator('[data-testid="location-chip"]').innerText()).includes("Empire State Building"), "chip updated");
  await page.reload();
  await page.locator('[data-testid="location-chip"]').waitFor();
  await page.waitForTimeout(300);
  expect((await page.locator('[data-testid="location-chip"]').innerText()).includes("Empire State Building"), "persisted");
});

await test("saved locations: save, switch, and use device location", async () => {
  await page.click('[data-testid="location-chip"]');
  await page.getByLabel("Name for saved location").fill("Office");
  await page.getByRole("button", { name: "Save current" }).click();
  await page.getByRole("button", { name: "Use my current location" }).click();
  await page.waitForTimeout(500);
  expect((await page.locator('[data-testid="location-chip"]').innerText()).includes("Current location"), "device location applied");
  await page.click('[data-testid="location-chip"]');
  await page.getByRole("button", { name: "Office", exact: true }).click();
  expect((await page.locator('[data-testid="location-chip"]').innerText()).includes("Office"), "switched to saved location");
  await page.click('[data-testid="location-chip"]');
  await page.getByRole("button", { name: /Reset to 10 Hudson Yards/ }).click();
});

const nearbyIds = () => page.locator('[data-testid="nearby-item"]').evaluateAll((els) => els.map((e) => e.getAttribute("data-id")));
const markerIds = () => page.locator("[data-marker-id]").evaluateAll((els) => els.map((e) => e.getAttribute("data-marker-id")));

await test("nearby: opens straight to random picks — no filters to configure", async () => {
  await page.goto(BASE + "/nearby");
  await page.locator('[data-testid="nearby-item"]').first().waitFor();
  eq(await page.locator("main select").count(), 0, "no filter dropdowns");
  eq(await page.locator('[data-testid="nearby-item"]').count(), 6, "six random picks");
  expect((await page.locator('[data-testid="nearby-count"]').innerText()).includes("of 10"), "pool is 7 journal + 3 Google cafes");
  eq((await page.locator('[data-testid="nearby-origin"]').innerText()).trim(), "10 Hudson Yards", "uses the selected starting location");
});

await test("nearby: list and markers stay in sync", async () => {
  eq(JSON.stringify((await markerIds()).sort()), JSON.stringify((await nearbyIds()).sort()), "one marker per listed cafe");
});

await test("nearby: shuffle draws a different set and markers follow", async () => {
  const before = await nearbyIds();
  await page.click('[data-testid="nearby-shuffle"]');
  await page.waitForTimeout(200);
  const after = await nearbyIds();
  eq(after.length, 6, "still six picks");
  expect(JSON.stringify([...after].sort()) !== JSON.stringify([...before].sort()), "a different set");
  const unseen = after.filter((id) => !before.includes(id)).length;
  eq(unseen, 4, "every cafe not shown last time is shown now (10 in range, 6 per draw)");
  eq(JSON.stringify((await markerIds()).sort()), JSON.stringify([...after].sort()), "markers match the new picks");
});

await test("nearby: Wawa and McDonald's never appear, Paris Baguette does", async () => {
  await page.click('[data-testid="nearby-mode"]');
  await page.waitForTimeout(150);
  eq(await page.locator('[data-testid="nearby-item"]').count(), 10, "see all");
  eq(await page.locator('[data-testid="nearby-item"]', { hasText: "Wawa" }).count(), 0, "no Wawa");
  eq(await page.locator('[data-testid="nearby-item"]', { hasText: "McDonald" }).count(), 0, "no McDonald's");
  eq(await page.locator('[data-testid="nearby-item"]', { hasText: "Paris Baguette" }).count(), 1, "bakery-cafe listed");
  eq(await page.locator("[data-marker-id]").count(), 10, "markers for all");
});

await test("nearby: radius changes the result set and persists", async () => {
  const radio = (r) => page.getByRole("radio", { name: `${r} mi` }).first();
  await radio("0.5").click();
  await page.waitForTimeout(200);
  const half = await page.locator('[data-testid="nearby-item"]').count();
  await radio("2").click();
  await page.waitForTimeout(200);
  const two = await page.locator('[data-testid="nearby-item"]').count();
  expect(half < two, `0.5 mi (${half}) should show fewer cafes than 2 mi (${two})`);
  await page.reload();
  await page.locator('[data-testid="nearby-item"]').first().waitFor();
  eq(await radio("2").getAttribute("aria-checked"), "true", "radius persisted");
  await radio("1").click();
});

await test("nearby: selecting a marker highlights its listing and opens a preview", async () => {
  await page.click('[data-testid="nearby-mode"]');
  await page.locator('[data-marker-id="demo_3"]').click();
  await page.locator('[data-testid="map-preview"]').waitFor();
  expect((await page.locator('[data-testid="map-preview"]').innerText()).includes("The Reading Room"), "preview shows cafe");
  eq(await page.locator('[data-testid="nearby-item"][data-id="demo_3"]').getAttribute("aria-current"), "true", "listing highlighted");
  eq(await page.locator('[data-marker-id="demo_3"]').getAttribute("aria-pressed"), "true", "marker selected");
  await shot("03-nearby");
});

await test("nearby: hovering a listing highlights its marker; clicking opens the detail page", async () => {
  await page.locator('[data-testid="nearby-item"][data-id="demo_1"]').hover();
  expect((await page.locator('[data-marker-id="demo_1"]').getAttribute("class")).includes("scale-110"), "marker hover style");
  await page.locator('[data-testid="nearby-item"][data-id="demo_1"] [data-testid="nearby-open"]').click();
  await page.waitForURL("**/cafe/demo_1");
});

await test("nearby: an unrated Google cafe opens its own page and can be added", async () => {
  await page.goto(BASE + "/nearby");
  await page.locator('[data-testid="nearby-item"]').first().waitFor();
  await page.click('[data-testid="nearby-mode"]');
  await page.locator('[data-testid="nearby-item"][data-id="g:ChIJgoogleCafeOne000001"] [data-testid="nearby-open"]').click();
  await page.waitForURL("**/place/ChIJgoogleCafeOne000001");
  await page.getByText("(212) 555-0100").waitFor();
  await page.click('[data-testid="place-add"]');
  await page.waitForURL("**/cafe/p_ChIJgoogleCafeOne000001/rate");
  await page.goto(BASE + "/cafe/p_ChIJgoogleCafeOne000001");
  await page.getByText("(212) 555-0100").waitFor();
  await page.getByText("Kept separate from").waitFor();
});

await test("classification: marking a Google cafe 'not a cafe' hides it from Nearby", async () => {
  await page.goto(BASE + "/place/ChIJgoogleCafeTwo000002");
  await page.locator('[data-testid="place-not-cafe"]').click();
  await page.waitForURL("**/nearby");
  await page.locator('[data-testid="nearby-item"]').first().waitFor();
  await page.click('[data-testid="nearby-mode"]');
  eq(await page.locator('[data-testid="nearby-item"]', { hasText: "Hudson Cup" }).count(), 0, "hidden from Nearby");
});

await test("classification: excluding a journal cafe removes it from Rankings and Discover; undo restores it", async () => {
  await page.goto(BASE + "/cafe/demo_8");
  const name = (await page.locator('[data-testid="cafe-name"]').innerText()).trim();
  await page.click('[data-testid="toggle-not-cafe"]');
  await page.locator('[data-testid="not-cafe-banner"]').waitFor();
  await page.goto(BASE + "/discover");
  await page.locator('[data-testid="cafe-card"]').first().waitFor();
  eq(await page.locator('[data-testid="cafe-card"]', { hasText: name }).count(), 0, "not in Discover");
  await page.locator('[data-testid="excluded-note"]').waitFor();
  await page.goto(BASE + "/");
  await page.locator('[data-testid="leaderboard-row"]').first().waitFor();
  expect(!(await page.locator("main").innerText()).includes(name), "not in Rankings");
  await page.goto(BASE + "/cafe/demo_8");
  await page.click('[data-testid="count-as-cafe"]');
  await page.locator('[data-testid="cafe-classification"]').waitFor();
  await page.goto(BASE + "/discover");
  await page.locator('[data-testid="cafe-card"]', { hasText: name }).waitFor();
});

await test("discover: one search box searches the journal and Google", async () => {
  await page.goto(BASE + "/discover");
  await page.locator('[data-testid="cafe-card"]').first().waitFor();
  eq(await page.locator('main input[type="search"], main [data-testid="google-search-input"]').count(), 1, "a single search box");
  await page.fill('[data-testid="discover-search"]', "corner bean");
  await page.press('[data-testid="discover-search"]', "Enter");
  await page.locator('[data-testid="discover-google"] [data-testid="google-result"]').first().waitFor();
  eq(await page.locator('[data-testid="google-result"]', { hasText: "Wawa" }).count(), 0, "Wawa not presented as a cafe");
  await page.click('[data-testid="google-others-toggle"]');
  await page.locator('[data-testid="google-other"]', { hasText: "Wawa" }).waitFor();
});

await test("discover: search and filters", async () => {
  await page.goto(BASE + "/discover");
  await page.locator('[data-testid="cafe-card"]').first().waitFor();
  await page.fill('[data-testid="discover-search"]', "pour over");
  eq(await page.locator('[data-testid="cafe-card"]').count(), 1, "characteristic search");
  await page.fill('[data-testid="discover-search"]', "");
  eq(await page.locator('[data-testid="work-min-8"]').count(), 0, "no workability score filter (scores come from ratings)");
  const all = await page.locator('[data-testid="cafe-card"]').count();
  eq(await page.getByRole("button", { name: "Strong Wi-Fi" }).count(), 0, "no detail-based working filters");
  await page.getByLabel("Fully rated cafes").check();
  const full = await page.locator('[data-testid="cafe-card"]').count();
  expect(full >= 1 && full < all, `fully rated narrows the list (${all} → ${full})`);
  await page.getByRole("button", { name: "laptop-friendly" }).click();
  const both = await page.locator('[data-testid="cafe-card"]').count();
  expect(both >= 1 && both < full, `adding a characteristic narrows further (${full} → ${both})`);
  await shot("04-discover");
});

await test("discover: surprise me deals a random cafe and a different one next", async () => {
  await page.goto(BASE + "/discover");
  await page.locator('[data-testid="cafe-card"]').first().waitFor();
  await page.click('[data-testid="surprise-me"]');
  const first = (await page.locator('[data-testid="surprise-result"] h3').innerText()).trim();
  expect(first.length > 0, "a cafe was picked");
  await page.click('[data-testid="surprise-me"]');
  const second = (await page.locator('[data-testid="surprise-result"] h3').innerText()).trim();
  expect(second !== first, `a different cafe next (${first} → ${second})`);
  await page.getByRole("radio", { name: "Somewhere new" }).click();
  await page.click('[data-testid="surprise-me"]');
  const fresh = (await page.locator('[data-testid="surprise-result"] h3').innerText()).trim();
  expect(["Corner Bean (Google)", "Hudson Cup (Google)", "Paris Baguette"].includes(fresh), `a Google cafe not in the guide (${fresh})`);
  await page.locator('[data-testid="surprise-result"]').click();
  await page.waitForURL("**/place/**");
});

await test("compare: select cafes and highlight per-category winners", async () => {
  await page.goto(BASE + "/discover");
  await page.locator('[data-testid="cafe-card"]').first().waitFor();
  await page.getByRole("button", { name: "Add Linden & Lamp to compare" }).click();
  await page.getByRole("button", { name: "Add Small Hours Coffee to compare" }).click();
  await page.getByRole("button", { name: "Add Grain & Garden to compare" }).click();
  await page.getByRole("region", { name: "Compare selection" }).getByRole("link", { name: "Compare" }).click();
  await page.waitForURL("**/compare");
  await page.locator('[data-testid="metric-coffee"]').waitFor();
  const coffeeWin = await page.locator('[data-testid="metric-coffee"] li[data-winner]').innerText();
  expect(coffeeWin.includes("Small Hours"), "coffee winner");
  const foodWin = await page.locator('[data-testid="metric-food"] li[data-winner]').innerText();
  expect(foodWin.includes("Linden"), "food winner");
  expect((await page.locator('[data-testid="metric-food"]').innerText()).includes("Not rated"), "missing shown as not rated");
  await shot("05-compare");
});

await test("compare selection persists after refresh", async () => {
  await page.reload();
  await page.locator('[data-testid="compare-cards"]').waitFor();
  eq(await page.locator('[data-testid="compare-cards"] > li').count(), 3, "3 cafes still compared");
});

await test("wishlist: add, sort, remove, persist; old /saved links redirect", async () => {
  await page.goto(BASE + "/saved");
  await page.waitForURL("**/wishlist");
  await page.locator('[data-testid="saved-list"]').waitFor();
  const before = await page.locator('[data-testid="cafe-card"]').count();
  eq(before, 4, "sample has 4 saved");
  eq(await page.locator('[data-testid="cafe-card"] h3').first().innerText(), "Linden & Lamp", "sorted by overall");
  await page.selectOption('[data-testid="saved-sort"]', "name");
  eq(await page.locator('[data-testid="cafe-card"] h3').first().innerText(), "Atlas Coffee Library", "sorted by name");
  await page.getByRole("button", { name: "Remove Copperpot Bakery & Bar from the wishlist" }).click();
  await page.waitForTimeout(200);
  eq(await page.locator('[data-testid="cafe-card"]').count(), 3, "removed");
  await page.goto(BASE + "/cafe/demo_3");
  await page.getByRole("button", { name: "Wishlist", exact: true }).click();
  await page.goto(BASE + "/wishlist");
  await page.locator('[data-testid="saved-list"]').waitFor();
  eq(await page.locator('[data-testid="cafe-card"]').count(), 4, "added from the detail page, persisted");
});

await test("visits: log a visit with a photo; persists", async () => {
  await page.goto(BASE + "/cafe/demo_2");
  await page.click('[data-testid="add-visit"]');
  const form = page.locator('[data-testid="visit-form"]');
  await form.getByPlaceholder("What you ordered").fill("Cortado and a cardamom bun");
  await form.getByPlaceholder("The light at 4pm").fill("Morning light is lovely");
  await form.getByPlaceholder("The seasonal cortado").fill("Window seat");
  // 2x2 PNG
  const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAYAAABytg0kAAAAFklEQVQIW2P8z8DwnwEJMDIwMDAwAAAj5QH+K8kvSwAAAABJRU5ErkJggg==", "base64");
  await form.locator('input[type="file"]').setInputFiles({ name: "cup.png", mimeType: "image/png", buffer: png });
  await form.getByRole("button", { name: "Save visit" }).click();
  await page.locator('[data-testid="visit-list"]').getByText("Cortado and a cardamom bun").waitFor();
  await page.reload();
  await page.locator('[data-testid="visit-list"]').getByText("Morning light is lovely").waitFor();
  eq(await page.locator('[data-testid="visit-list"] img').count(), 1, "photo attached");
});

await test("compare: shareable ?ids= link loads that selection", async () => {
  await page.goto(BASE + "/compare?ids=demo_4,demo_9");
  await page.locator('[data-testid="compare-cards"]').waitFor();
  const t = await page.locator('[data-testid="compare-cards"]').innerText();
  expect(t.includes("Copperpot") && t.includes("Café Ondine") && !t.includes("Linden"), "shared selection replaces stored one");
});

await test("no uncaught page errors", async () => {
  expect(pageErrors.length === 0, pageErrors.join(" | "));
});

// ---- Mobile ----
const m = await b.newContext({ ...devices["iPhone 13"] });
const mp = await m.newPage();
await mockGoogle(mp);
await test("mobile: nearby map/list toggle", async () => {
  await mp.goto(BASE + "/");
  await mp.click('[data-testid="load-sample"]');
  await mp.goto(BASE + "/nearby");
  await mp.locator('[data-testid="nearby-item"]').first().waitFor();
  expect(!(await mp.locator('[data-testid="schematic-map"]').isVisible()), "map hidden in list view");
  // Picks are random: "Show on map" on whichever cafe is listed first.
  const first = mp.locator('[data-testid="nearby-item"]').first();
  const id = await first.getAttribute("data-id");
  await first.locator('[data-testid="nearby-locate"]').click();
  expect(await mp.locator('[data-testid="schematic-map"]').isVisible(), "map visible");
  await mp.locator('[data-testid="map-preview"]').waitFor();
  eq(await mp.locator(`[data-marker-id="${id}"]`).getAttribute("aria-pressed"), "true", "its marker is selected");
  await mp.getByRole("tab", { name: "List" }).click();
  await mp.getByRole("tab", { name: "Map" }).click();
  expect(await mp.locator('[data-testid="schematic-map"]').isVisible(), "map/list toggle");
  if (SHOTS) await mp.screenshot({ path: `${SHOTS}/06-mobile-map.png` });
  const overflow = await mp.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  expect(!overflow, "no horizontal scroll");
});
await test("mobile: rankings has no horizontal overflow", async () => {
  await mp.goto(BASE + "/");
  await mp.locator('[data-testid="leaderboard-row"]').first().waitFor();
  if (SHOTS) await mp.screenshot({ path: `${SHOTS}/07-mobile-home.png` });
  const overflow = await mp.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  expect(!overflow, "no horizontal scroll");
});

await b.close();
console.log(`\n${passed} passed, ${failures.length} failed`);
process.exit(failures.length ? 1 : 0);
