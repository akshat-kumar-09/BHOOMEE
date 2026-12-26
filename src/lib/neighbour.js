/* ════════════════════════════════════════════════════════════════
   NEIGHBOUR — the first mission, and what grows from it.
   Bhoomee starts by giving you one thing to do: meet one rooted living
   thing near you. Rooted, so it is still there next time; every later
   visit adds to the same record.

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

export async function forgetNeighbour() {
  await transact("readwrite", (n, v) => { n.clear(); v.clear(); });
}

/* ─── STAMP: where and in what conditions a report was filed ────── */

// Every field is measured or null; nothing is guessed.
export async function readStamp() {
  const { lat, lon } = await getPosition({ timeout: 8000 });
  const [place, weather, air] = await Promise.all([
    reverseGeocode(lat, lon),
    fetchWeather(lat, lon),
    fetchAirQuality(lat, lon),
  ]);
  return {
    place: place.countryCode ? place.label : null, // no country = the lookup failed
    weather: weather.weatherText,
    air: air?.band || null,
  };
}

const day = (at) => new Date(at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
const time = (at) => new Date(at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });

export function stampLine({ at, stamp }) {
  return [stamp?.place, `${day(at)}, ${time(at)}`, stamp?.weather, stamp?.air && `air ${stamp.air}`].filter(Boolean).join(" · ");
}

export function shareText(neighbour, visit) {
  const first = visit.at === neighbour.visits[0].at;
  return [
    first ? `Met a neighbour: ${neighbour.name}.` : `Went back to ${neighbour.name}.`,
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
  const when = days <= 0 ? "Tomorrow, or whenever you next pass."
    : days === 1 ? "You were last there yesterday."
    : `You were last there ${days} days ago.`;
  return { text: `${when} Stand in the same spot, take the same photo, and look for one thing that has changed.` };
}
