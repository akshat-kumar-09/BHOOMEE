/* ════════════════════════════════════════════════════════════════
   NEIGHBOUR — the first mission, and what grows from it.
   Bhoomee asks where you are, then the first mission is always the
   same: go on a walk. If something stops you on the way, its photo
   starts a record, and every later visit adds to it.

   Kept on this device only (IndexedDB: photos outgrow localStorage).
═══════════════════════════════════════════════════════════════════ */

import { getPosition, reverseGeocode, fetchWeather, fetchAirQuality } from "./geo.js";

/* ─── STORAGE ───────────────────────────────────────────────────── */

const DB_NAME = "bhoomee";
const ME = "me"; // one neighbour for now

function openDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      req.result.createObjectStore("neighbour");
      req.result.createObjectStore("visits", { keyPath: "at" });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

// Runs `work` in one transaction: it all lands, or none of it does.
async function transact(mode, work) {
  const db = await openDb();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(["neighbour", "visits"], mode);
      const out = work(tx.objectStore("neighbour"), tx.objectStore("visits"));
      tx.oncomplete = () => resolve(out);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error || new Error("Storage was interrupted"));
    });
  } finally {
    db.close();
  }
}

// → { name, visits: [oldest … newest] } | null
export async function loadNeighbour() {
  const { who, visits } = await transact("readonly", (n, v) => ({ who: n.get(ME), visits: v.getAll() }));
  if (!who.result || !visits.result.length) return null;
  return { name: who.result.name, visits: visits.result };
}

// `name` only on the first visit. Rejects if the phone wouldn't store it,
// so the caller never says "saved" when it wasn't.
export async function saveVisit(visit, name) {
  await transact("readwrite", (n, v) => {
    if (name) n.put({ name }, ME);
    v.put(visit);
  });
  navigator.storage?.persist?.().catch(() => {}); // ask not to be cleared; fine if refused
}

// Adds what Jane taught to a visit that is already saved.
export async function saveLesson(at, lesson) {
  await transact("readwrite", (_, v) => {
    const got = v.get(at);
    got.onsuccess = () => { if (got.result) v.put({ ...got.result, lesson }); };
  });
}

export async function forgetNeighbour() {
  await transact("readwrite", (n, v) => { n.clear(); v.clear(); });
}

/* ─── HERE: where you are, and what it's like out ───────────────── */

// Asks for location. Rejects if it's refused; otherwise every field is
// measured or null. Coordinates are used for the lookups and not kept.
export async function readHere() {
  const { lat, lon } = await getPosition();
  const [place, weather, air] = await Promise.all([
    reverseGeocode(lat, lon),
    fetchWeather(lat, lon),
    fetchAirQuality(lat, lon),
  ]);
  return {
    place: place.countryCode ? place.label : null, // no country = the lookup failed
    weather: weather.weatherText,
    air: air?.band || null,
    gustKmh: weather.gustKmh,
    isDark: weather.isDark,
    sunset: weather.sunset, // local clock time at the place, "2026-12-26T15:39"
  };
}

// The part of it that goes on a report.
export async function readStamp() {
  const { place, weather, air } = await readHere();
  return { place, weather, air };
}

export function conditionsLine(here) {
  if (!here) return "";
  // After dark the caution already says so.
  const light = here.isDark === false && here.sunset && `sun sets ${here.sunset.slice(11, 16)}`;
  return [here.place, here.weather, here.air && `air ${here.air}`, light].filter(Boolean).join(" · ");
}

// The walk is always the mission, so real hazards are said out loud
// instead of swapping it for something else.
export function cautions(here) {
  if (!here) return [];
  return [
    /thunder/i.test(here.weather || "") && "Thunder about. Wait for it to pass.",
    /freezing (rain|drizzle)/i.test(here.weather || "") && "Freezing rain. Wait for it to pass.",
    here.gustKmh >= 60 && `Gusts of ${Math.round(here.gustKmh)} km/h. Stay clear of trees, cliffs and the sea.`,
    here.isDark && "Dark out. Stay on lit streets.",
  ].filter(Boolean);
}

/* ─── THE WALK IN PROGRESS ──────────────────────────────────────── */

// iPhones often close the app while it's in your pocket. Remembering the
// walk means coming back to it, not being asked for location again.
const WALK_KEY = "bhoomee_first_walk";
const WALK_TTL_MS = 3 * 3600 * 1000; // after this the light and weather are out of date

export function saveWalk(here, now = Date.now()) {
  return storeWalk({ at: now, here });
}

// Restarts the clock, so a long walk isn't forgotten halfway round.
export function stepOutside(walk, now = Date.now()) {
  return storeWalk({ ...walk, outAt: now });
}

function storeWalk(walk) {
  try { localStorage.setItem(WALK_KEY, JSON.stringify(walk)); } catch { /* blocked: it lasts until the app closes */ }
  return walk;
}

export function loadWalk(now = Date.now()) {
  try {
    const walk = JSON.parse(localStorage.getItem(WALK_KEY));
    return walk && now - (walk.outAt || walk.at) < WALK_TTL_MS ? walk : null;
  } catch {
    return null;
  }
}

export function endWalk() {
  try { localStorage.removeItem(WALK_KEY); } catch { /* nothing stored */ }
}

const day = (at) => new Date(at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
const time = (at) => new Date(at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });

export function stampLine({ at, stamp }) {
  return [stamp?.place, `${day(at)}, ${time(at)}`, stamp?.weather, stamp?.air && `air ${stamp.air}`].filter(Boolean).join(" · ");
}

export function shareText(neighbour, visit) {
  const first = visit.at === neighbour.visits[0].at;
  return [
    first ? `Went on a walk and met ${neighbour.name}.` : `Went back to ${neighbour.name}.`,
    visit.note,
    stampLine(visit),
  ].filter(Boolean).join("\n");
}

/* ─── WHAT'S NEXT ───────────────────────────────────────────────── */

// Whole calendar days, so "yesterday" is yesterday even at 00:10.
export function daysBetween(from, to) {
  const midnight = (t) => { const d = new Date(t); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()); };
  return Math.round((midnight(to) - midnight(from)) / 86400000);
}

// Always exactly one next step, and it always builds on the last one.
export function nextStep({ visits }, now = Date.now()) {
  const days = daysBetween(visits[visits.length - 1].at, now);
  if (days <= 0) return ""; // today is for learning about it, not homework
  return `${days === 1 ? "A day" : `${days} days`} since you were there. What's changed?`;
}
