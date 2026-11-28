// Exercises the rules through the real emulator with the web SDK, as the app does.
import { createRequire } from "module";
const require = createRequire(import.meta.url);
const { initializeApp } = require("firebase/app");
const { getFirestore, connectFirestoreEmulator, doc, setDoc, updateDoc, getDoc, deleteDoc } = require("firebase/firestore");
const app = initializeApp({ projectId: "demo-wtj", apiKey: "x" });
const db = getFirestore(app);
connectFirestoreEmulator(db, "127.0.0.1", 8085);
const work = (n) => Object.fromEntries(["seating","outlets","wifi","noise","tableSpace","timeFriendliness"].map((k) => [k, { score: n, note: "" }]));
const cafe = { id: "c1", name: "Test Cafe", placeId: null, address: "", neighborhood: "", city: "", lat: null, lng: null, priceLevel: 2,
  ratings: { coffee: 8.5, food: null, atmosphere: 7, service: null, value: null }, workability: work(null), tags: ["pour-over"],
  saved: false, savedAt: null, google: null, createdAt: 1, updatedAt: 1, ratedAt: null };
let pass = 0, fail = 0;
async function expect(name, shouldPass, fn) {
  let ok; try { await fn(); ok = true; } catch (e) { ok = false; }
  if (ok === shouldPass) { pass++; console.log("  ✓", name); } else { fail++; console.log("  ✗", name, `(expected ${shouldPass ? "allowed" : "denied"})`); }
}
await expect("create valid cafe", true, () => setDoc(doc(db, "wtj_cafes", "c1"), cafe));
await expect("read cafe", true, () => getDoc(doc(db, "wtj_cafes", "c1")));
await expect("dotted update of a score", true, () => updateDoc(doc(db, "wtj_cafes", "c1"), { "ratings.coffee": 9, "workability.wifi.score": 8, "workability.wifi.note": "fast", updatedAt: 2 }));
await expect("save toggle", true, () => updateDoc(doc(db, "wtj_cafes", "c1"), { saved: true, savedAt: 3 }));
await expect("clear a score (null)", true, () => updateDoc(doc(db, "wtj_cafes", "c1"), { "ratings.coffee": null }));
await expect("reject score 11", false, () => updateDoc(doc(db, "wtj_cafes", "c1"), { "ratings.coffee": 11 }));
await expect("reject negative workability", false, () => updateDoc(doc(db, "wtj_cafes", "c1"), { "workability.noise.score": -1 }));
await expect("reject price 7", false, () => updateDoc(doc(db, "wtj_cafes", "c1"), { priceLevel: 7 }));
await expect("rate workability as one score with a note", true, () => updateDoc(doc(db, "wtj_cafes", "c1"), { "ratings.workability": 8.5, workNote: "Plugs at the bar" }));
await expect("reject workability 12", false, () => updateDoc(doc(db, "wtj_cafes", "c1"), { "ratings.workability": 12 }));
await expect("reject an overlong workability note", false, () => updateDoc(doc(db, "wtj_cafes", "c1"), { workNote: "x".repeat(1001) }));
await expect("create a cafe without legacy workability details", true, () => setDoc(doc(db, "wtj_cafes", "c3"), { ...cafe, id: "c3", workability: null, ratings: { ...cafe.ratings, workability: 7 }, workNote: "" }));
await expect("set a classification override", true, () => updateDoc(doc(db, "wtj_cafes", "c1"), { classOverride: "not_cafe" }));
await expect("clear a classification override", true, () => updateDoc(doc(db, "wtj_cafes", "c1"), { classOverride: null }));
await expect("reject an unknown override", false, () => updateDoc(doc(db, "wtj_cafes", "c1"), { classOverride: "bar" }));
await expect("reject empty name", false, () => setDoc(doc(db, "wtj_cafes", "c2"), { ...cafe, name: "" }));
await expect("create visit", true, () => setDoc(doc(db, "wtj_visits", "v1"), { id: "v1", cafeId: "c1", date: "2026-11-27", notes: "n", observations: "o", reasonsToReturn: "r", createdAt: 1 }));
await expect("create jpeg photo", true, () => setDoc(doc(db, "wtj_photos", "p1"), { id: "p1", cafeId: "c1", visitId: null, dataUrl: "data:image/jpeg;base64,AAAA", caption: "", createdAt: 1 }));
await expect("reject non-jpeg photo", false, () => setDoc(doc(db, "wtj_photos", "p2"), { id: "p2", cafeId: "c1", visitId: null, dataUrl: "javascript:alert(1)", caption: "", createdAt: 1 }));
await expect("places cache write", true, () => setDoc(doc(db, "wtj_placesCache", "k"), { at: 1, key: "k", json: "[]" }));
await expect("deny other collections", false, () => setDoc(doc(db, "tourDeAlcoholism", "sharedList"), { bars: [] }));
await expect("delete cafe", true, () => deleteDoc(doc(db, "wtj_cafes", "c1")));
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
