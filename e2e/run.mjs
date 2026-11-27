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

async function mockGoogle(page) {
  await page.route("**/api/geocode?*", (r) => r.fulfill({ json: { results: [ESB] } }));
  await page.route("**/api/places/nearby?*", (r) => r.fulfill({ json: { results: [G1, G2] } }));
  await page.route("**/api/places/details?*", (r) =>
    r.fulfill({ json: { place: { ...G1, google: { rating: 4.4, userRatingCount: 210, mapsUri: "https://maps.google.com", website: "https://example.com", phone: "(212) 555-0100", openingHours: ["Monday: 7:00 AM – 6:00 PM"], businessStatus: "OPERATIONAL", editorialSummary: "", types: ["cafe"], photos: [], fetchedAt: Date.now() } } } }),
  );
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
  await page.getByText("The journal is empty").waitFor();
  await page.click('[data-testid="load-sample"]');
  await page.locator('[data-testid="leaderboard-row"]').first().waitFor();
});

await test("leaderboard separates definitive, provisional and unranked cafes", async () => {
  eq(await page.locator('[data-testid="board-definitive"] [data-testid="leaderboard-row"]').count(), 6, "definitive rows");
  eq(await page.locator('[data-testid="board-provisional"] [data-testid="leaderboard-row"]').count(), 2, "provisional rows");
  expect((await page.locator('[data-testid="unranked-note"]').innerText()).startsWith("2 cafes"), "unranked note");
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
  await page.locator('[data-testid="work-wifi"] input[type="number"]').fill("9");
  await page.locator('[data-testid="work-noise"] input[type="number"]').fill("6");
  await page.locator('[data-testid="work-noise"] input[type="number"]').blur();
  expect((await page.locator('[data-testid="preview-work"]').innerText()).includes("7.5"), "workability mean of 2 details");
  expect((await page.locator('[data-testid="preview-work"]').innerText()).includes("not counted"), "below threshold not counted");
  eq((await page.locator('[data-testid="preview-overall"]').innerText()).trim(), "7.3", "unchanged by uncounted workability");
  await shot("02-rate");
  await page.click('[data-testid="save-ratings"]');
  await page.waitForURL("**/cafe/demo_7");
  eq((await page.locator('[data-testid="overall-score"]').innerText()).trim(), "7.3", "detail shows saved score");
});

await test("ratings persist after refresh", async () => {
  await page.reload();
  await page.locator('[data-testid="overall-score"]').waitFor();
  eq((await page.locator('[data-testid="overall-score"]').innerText()).trim(), "7.3", "after reload");
  expect((await page.locator('[data-testid="workability-score"]').innerText()).toLowerCase().includes("incomplete"), "workability marked incomplete");
});

await test("clearing a score removes it (not zero)", async () => {
  await page.goto(BASE + "/cafe/demo_7/rate");
  await page.locator('[data-testid="rate-value"]').getByRole("button", { name: "Clear" }).click();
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

await test("nearby: radius changes the result set and persists", async () => {
  await page.goto(BASE + "/nearby");
  await page.locator('[data-testid="nearby-item"]').first().waitFor();
  const radio = (r) => page.getByRole("radio", { name: `${r} mi` }).first();
  await radio("0.5").click();
  const half = await page.locator('[data-testid="nearby-item"]').count();
  await radio("2").click();
  const two = await page.locator('[data-testid="nearby-item"]').count();
  expect(half < two, `0.5 mi (${half}) should show fewer cafes than 2 mi (${two})`);
  await page.reload();
  await page.locator('[data-testid="nearby-item"]').first().waitFor();
  eq(await radio("2").getAttribute("aria-checked"), "true", "radius persisted");
  await radio("1").click();
});

await test("nearby: list and markers stay in sync; Google cafes merged", async () => {
  await page.waitForTimeout(300);
  const items = await page.locator('[data-testid="nearby-item"]').count();
  const markers = await page.locator("[data-marker-id]").count();
  eq(markers, items, "one marker per listing");
  expect((await page.locator('[data-testid="nearby-item"]', { hasText: "Corner Bean (Google)" }).count()) === 1, "Google result listed");
});

await test("nearby: selecting a marker highlights its listing and opens a preview", async () => {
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

await test("nearby: filters update both list and map", async () => {
  await page.goto(BASE + "/nearby");
  await page.locator('[data-testid="nearby-item"]').first().waitFor();
  await page.selectOption('[data-testid="nearby-min-overall"]', "8");
  await page.waitForTimeout(200);
  const items = await page.locator('[data-testid="nearby-item"]').count();
  eq(await page.locator("[data-marker-id]").count(), items, "markers match filtered list");
  expect(items >= 1 && items < 7, `filtered count ${items}`);
  await page.selectOption('[data-testid="nearby-min-overall"]', "");
  await page.selectOption('[data-testid="nearby-source"]', "google");
  await page.waitForTimeout(200);
  eq(await page.locator('[data-testid="nearby-item"]').count(), 2, "Google-only filter");
});

await test("nearby: add an unrated Google cafe to the journal", async () => {
  await page.locator('[data-marker-id="g:ChIJgoogleCafeOne000001"]').click();
  await page.locator('[data-testid="map-preview"]').getByRole("button", { name: "Add & rate" }).click();
  await page.waitForURL("**/cafe/p_ChIJgoogleCafeOne000001/rate");
  await page.goto(BASE + "/cafe/p_ChIJgoogleCafeOne000001");
  await page.getByText("(212) 555-0100").waitFor();
  await page.getByText("Kept separate from").waitFor();
});

await test("discover: search and filters", async () => {
  await page.goto(BASE + "/discover");
  await page.locator('[data-testid="cafe-card"]').first().waitFor();
  await page.fill('[data-testid="discover-search"]', "pour over");
  eq(await page.locator('[data-testid="cafe-card"]').count(), 1, "characteristic search");
  await page.fill('[data-testid="discover-search"]', "");
  await page.click('[data-testid="work-min-8"]');
  const n = await page.locator('[data-testid="cafe-card"]').count();
  eq(n, 3, "workability 8+ (Reading Room, Linden, Atlas)");
  await page.getByRole("button", { name: "Strong Wi-Fi" }).click();
  eq(await page.locator('[data-testid="cafe-card"]').count(), 3, "wifi trait keeps the same three");
  await shot("04-discover");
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
  eq(await page.locator('[data-testid="compare-cards"] > div').count(), 3, "3 cafes still compared");
});

await test("saved: save, sort, remove, persist", async () => {
  await page.goto(BASE + "/saved");
  await page.locator('[data-testid="saved-list"]').waitFor();
  const before = await page.locator('[data-testid="cafe-card"]').count();
  eq(before, 4, "sample has 4 saved");
  eq(await page.locator('[data-testid="cafe-card"] h3').first().innerText(), "Linden & Lamp", "sorted by overall");
  await page.selectOption('[data-testid="saved-sort"]', "name");
  eq(await page.locator('[data-testid="cafe-card"] h3').first().innerText(), "Atlas Coffee Library", "sorted by name");
  await page.getByRole("button", { name: "Remove Copperpot Bakery & Bar from saved" }).click();
  await page.waitForTimeout(200);
  eq(await page.locator('[data-testid="cafe-card"]').count(), 3, "removed");
  await page.goto(BASE + "/cafe/demo_3");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await page.goto(BASE + "/saved");
  await page.locator('[data-testid="saved-list"]').waitFor();
  eq(await page.locator('[data-testid="cafe-card"]').count(), 4, "saved from detail page, persisted");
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
  await mp.getByRole("tab", { name: "Map" }).click();
  expect(await mp.locator('[data-testid="schematic-map"]').isVisible(), "map visible");
  await mp.locator('[data-marker-id="demo_3"]').click();
  await mp.locator('[data-testid="map-preview"]').waitFor();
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
