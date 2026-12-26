/* ════════════════════════════════════════════════════════════════
   GEO — turns "here, right now" into the Body/Senses inputs the
   pilgrim engine needs. Every source here is free, keyless, and
   called straight from the browser:
     - navigator.geolocation      → precise coords
     - BigDataCloud reverse-geocode-client → place name + country
     - Open-Meteo forecast         → live weather, wind, sunrise/sunset
     - Open-Meteo air quality      → a real European AQI reading
     - Open-Meteo elevation        → upland vs lowland, and where the
                                     sea is (open sea reads exactly 0 m)
     - Overpass API (OSM)          → named rivers/burns/lakes, when the
                                     public servers are up (often not)
   Every network call fails soft: if it's down or slow, the pack
   still generates from whatever we do have (coords + date always
   give real season/daylight — the rest gracefully falls back to
   the engine's place-blind defaults). Nothing downstream may claim
   a reading we failed to fetch: unknown is null, not a guess.
═══════════════════════════════════════════════════════════════════ */

// ISO 3166-1 alpha-2 codes for Europe (geographic, incl. UK/CH/NO/IS etc).
const EUROPE_COUNTRY_CODES = new Set([
  "AL","AD","AT","BY","BE","BA","BG","HR","CY","CZ","DK","EE","FI","FR",
  "DE","GR","HU","IS","IE","IT","XK","LV","LI","LT","LU","MT","MD","MC",
  "ME","NL","MK","NO","PL","PT","RO","SM","RS","SK","SI","ES","SE","CH",
  "UA","GB","VA",
]);

// Rough bounding box, used only as a fast pre-filter and as a fallback
// when reverse geocoding is unavailable (network down, rate-limited).
function inEuropeBounds(lat, lon) {
  return lat >= 34 && lat <= 71 && lon >= -25 && lon <= 45;
}

export function getPosition({ timeout = 10000 } = {}) {
  return new Promise((resolve, reject) => {
    if (!("geolocation" in navigator)) {
      reject(new Error("Geolocation isn't available on this device."));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lon: pos.coords.longitude }),
      (err) => reject(err),
      { enableHighAccuracy: true, timeout, maximumAge: 60000 }
    );
  });
}

async function fetchJSON(url, opts, timeoutMs = 6000) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...opts, signal: ctrl.signal });
    if (!res.ok) throw new Error(`${url} → ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(t);
  }
}

export async function reverseGeocode(lat, lon) {
  try {
    const d = await fetchJSON(
      `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=en`
    );
    return {
      countryCode: d.countryCode || null,
      countryName: d.countryName || null,
      label: d.city || d.locality || d.principalSubdivision || d.countryName || "this stretch of ground",
    };
  } catch {
    return { countryCode: null, countryName: null, label: "this stretch of ground" };
  }
}

export async function isEurope(lat, lon) {
  if (!inEuropeBounds(lat, lon)) return { europe: false, place: null };
  const place = await reverseGeocode(lat, lon);
  if (place.countryCode) return { europe: EUROPE_COUNTRY_CODES.has(place.countryCode), place };
  return { europe: true, place }; // bbox already passed; geocode just failed
}

const COMPASS = ["north", "north-east", "east", "south-east", "south", "south-west", "west", "north-west"];
function compassOf(deg) {
  if (deg == null || Number.isNaN(deg)) return null;
  return COMPASS[Math.round(((deg % 360) / 45)) % 8];
}

// WMO weather codes → the words the engine's wet_now regex looks for.
const WEATHER_CODE_TEXT = {
  0: "clear", 1: "mostly clear", 2: "partly cloudy", 3: "overcast",
  45: "fog", 48: "freezing fog",
  51: "light drizzle", 53: "drizzle", 55: "heavy drizzle",
  56: "light freezing drizzle", 57: "freezing drizzle",
  61: "light rain", 63: "rain", 65: "heavy rain",
  66: "light freezing rain", 67: "freezing rain",
  71: "light snow", 73: "snow", 75: "heavy snow", 77: "snow grains",
  80: "rain showers", 81: "rain showers", 82: "violent rain showers",
  85: "snow showers", 86: "heavy snow showers",
  95: "thunderstorm", 96: "thunderstorm with hail", 99: "severe thunderstorm with hail",
};

// Light phase from the real sun, not the clock. At 56°N in November the
// sun sets before 16:00, so "warm afternoon" at 16:30 would be a lie —
// and "is it dark?" is a safety gate for water-edge missions.
// Times are Open-Meteo local ISO strings ("2026-11-26T15:34"); all three
// are parsed the same way, so comparing them is safe in any device zone.
export function lightFromSun(nowIso, sunriseIso, sunsetIso, { wetNow = false } = {}) {
  const now = Date.parse(nowIso);
  const rise = Date.parse(sunriseIso);
  const set = Date.parse(sunsetIso);
  if ([now, rise, set].some(Number.isNaN)) return { phase: null, isDark: null };
  const min = 60000;
  const isDark = now < rise - 30 * min || now > set + 40 * min; // ~civil twilight
  const hour = new Date(now).getHours();
  let phase;
  if (now < rise - 30 * min || now > set + 40 * min) phase = "night";
  else if (now < rise + 90 * min) phase = "early morning";
  else if (now > set) phase = "dusk";
  else if (now > set - 90 * min) phase = "low evening";
  else if (hour < 11) phase = wetNow ? "wet morning" : "morning";
  else if (hour < 14) phase = "midday";
  else phase = "afternoon";
  return { phase, isDark };
}

export async function fetchWeather(lat, lon) {
  try {
    const d = await fetchJSON(
      `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
        `&current=temperature_2m,wind_speed_10m,wind_gusts_10m,wind_direction_10m,weather_code` +
        `&daily=sunrise,sunset&forecast_days=1` +
        `&hourly=precipitation&past_hours=24&forecast_hours=1&timezone=auto`
    );
    const code = d?.current?.weather_code;
    const weatherText = WEATHER_CODE_TEXT[code] || null;
    const wetNow = /rain|drizzle|snow|fog|storm|thunder/i.test(weatherText);
    const dir = compassOf(d?.current?.wind_direction_10m);
    const today = 0;
    const light = lightFromSun(d?.current?.time, d?.daily?.sunrise?.[today], d?.daily?.sunset?.[today], { wetNow });
    // 24 past hours + the current one; drop the current (still filling).
    const rain = d?.hourly?.precipitation?.slice(0, 24);
    return {
      weatherText,
      localHour: new Date(d.current.time).getHours(),
      windPattern: dir ? `moving in off the ${dir}` : null,
      gustKmh: d?.current?.wind_gusts_10m ?? null,
      phase: light.phase,
      isDark: light.isDark,
      sunrise: d?.daily?.sunrise?.[today] ?? null,
      sunset: d?.daily?.sunset?.[today] ?? null,
      rainLast24hMm: Array.isArray(rain) ? rain.reduce((a, b) => a + (b || 0), 0) : null,
    };
  } catch {
    return { weatherText: null, localHour: new Date().getHours(), windPattern: null, gustKmh: null, phase: null, isDark: null, sunrise: null, sunset: null, rainLast24hMm: null };
  }
}

// European AQI bands, as Open-Meteo documents them.
const AQI_BANDS = [
  [20, "good"], [40, "fair"], [60, "moderate"], [80, "poor"], [100, "very poor"], [Infinity, "extremely poor"],
];

export function aqiBand(aqi) {
  if (aqi == null || Number.isNaN(aqi)) return null;
  return AQI_BANDS.find(([max]) => aqi <= max)[1];
}

// A real air reading or null. Replaces the old guess that turned
// "overcast" into "the air is a little heavy today".
export async function fetchAirQuality(lat, lon) {
  try {
    const d = await fetchJSON(
      `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat}&longitude=${lon}` +
        `&current=european_aqi,pm2_5,pm10&timezone=auto`
    );
    const aqi = d?.current?.european_aqi;
    if (aqi == null) return null;
    return {
      aqi: Math.round(aqi),
      band: aqiBand(aqi),
      pm2_5: d.current.pm2_5 ?? null,
      pm10: d.current.pm10 ?? null,
    };
  } catch {
    return null;
  }
}

export async function fetchElevation(lat, lon) {
  try {
    const d = await fetchJSON(`https://api.open-meteo.com/v1/elevation?latitude=${lat}&longitude=${lon}`);
    return Array.isArray(d.elevation) ? d.elevation[0] : null;
  } catch {
    return null;
  }
}

export function haversineMeters(lat1, lon1, lat2, lon2) {
  const R = 6371000;
  const toRad = (x) => (x * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

// ─── Sea, from the elevation model ────────────────────────────────
// Open-Meteo's elevation API (Copernicus GLO-90) reports open sea as
// exactly 0 m. Sampling rings around the user finds the sea, how far
// it is and which way, in one fast call — without Overpass, whose
// public servers were returning 502/504/timeouts when this was written.
// Measured: Arbroath, Dundee (Tay estuary), Oslo (fjord) → sea within
// ~1 km; Kirriemuir, Madrid, Belgrade → none; a lone 0 m reading near
// Amsterdam's canals or Perth's river is rejected by the 2-hit rule.

export const SEA_RINGS_M = [200, 400, 700, 1000, 1500, 2500];
const SEA_BEARINGS = 12; // every 30°

export function seaRingPoints(lat, lon) {
  const pts = [[lat, lon]];
  const mPerDegLon = 111320 * Math.cos((lat * Math.PI) / 180);
  for (const d of SEA_RINGS_M) {
    for (let i = 0; i < SEA_BEARINGS; i++) {
      const b = (i * 360) / SEA_BEARINGS;
      const r = (b * Math.PI) / 180;
      pts.push([lat + (d * Math.cos(r)) / 111320, lon + (d * Math.sin(r)) / mPerDegLon]);
    }
  }
  return pts;
}

// elevations[] in the same order as seaRingPoints(). A ring counts as
// "sea" when ≥2 of its samples are 0 m, or 1 is and the next ring out
// has ≥2 — one stray 0 next to a canal or a river isn't the sea.
export function seaFromElevations(elevations) {
  if (!Array.isArray(elevations) || elevations.length !== 1 + SEA_RINGS_M.length * SEA_BEARINGS) return null;
  if (elevations[0] === 0) return { distance_m: 0, bearing: null };
  const zerosIn = (ring) =>
    elevations
      .slice(1 + ring * SEA_BEARINGS, 1 + (ring + 1) * SEA_BEARINGS)
      .map((v, i) => (v === 0 ? i : -1))
      .filter((i) => i >= 0);
  for (let ring = 0; ring < SEA_RINGS_M.length; ring++) {
    const here = zerosIn(ring);
    const next = ring + 1 < SEA_RINGS_M.length ? zerosIn(ring + 1) : [];
    if (here.length >= 2 || (here.length === 1 && next.length >= 2)) {
      // Mean direction of the sea samples (circular mean of bearings).
      let x = 0, y = 0;
      for (const i of here) {
        const r = ((i * 360) / SEA_BEARINGS) * (Math.PI / 180);
        x += Math.sin(r);
        y += Math.cos(r);
      }
      const deg = ((Math.atan2(x, y) * 180) / Math.PI + 360) % 360;
      return { distance_m: SEA_RINGS_M[ring], bearing: compassOf(deg) };
    }
  }
  return null;
}

export async function fetchSeaProximity(lat, lon) {
  const pts = seaRingPoints(lat, lon);
  try {
    const d = await fetchJSON(
      `https://api.open-meteo.com/v1/elevation?latitude=${pts.map((p) => p[0].toFixed(5)).join(",")}` +
        `&longitude=${pts.map((p) => p[1].toFixed(5)).join(",")}`
    );
    return { sea: seaFromElevations(d.elevation), centreElevation: d.elevation?.[0] ?? null };
  } catch {
    return { sea: null, centreElevation: null };
  }
}

// ─── Named water, from OpenStreetMap (best effort) ────────────────

export const OVERPASS_ENDPOINTS = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.private.coffee/api/interpreter",
  "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
];

// Shortest distance from a point to a polyline, metres. Equirectangular
// projection around the point — accurate to well under 1% at 3 km.
export function distanceToPolylineM(lat, lon, geometry) {
  if (!geometry?.length) return Infinity;
  const kx = 111320 * Math.cos((lat * Math.PI) / 180);
  const ky = 111320;
  const pts = geometry.map((g) => [(g.lon - lon) * kx, (g.lat - lat) * ky]);
  if (pts.length === 1) return Math.hypot(pts[0][0], pts[0][1]);
  let best = Infinity;
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1];
    const [bx, by] = pts[i];
    const dx = bx - ax, dy = by - ay;
    const len2 = dx * dx + dy * dy;
    const t = len2 ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / len2)) : 0;
    best = Math.min(best, Math.hypot(ax + t * dx, ay + t * dy));
  }
  return best;
}

function waterForm(tags = {}) {
  if (tags.natural === "coastline") return "sea";
  if (tags.waterway === "river" || tags.water === "river") return "river";
  if (tags.waterway || tags.water === "canal") return "waterway";
  return "lake";
}

// Piped or built over: on the map, but nobody can stand beside it. Town
// burns are often like this (several stretches of the Brothock in Arbroath).
function isUnderground(tags = {}) {
  return Boolean(tags.tunnel && tags.tunnel !== "no") || tags.covered === "yes" || tags.location === "underground";
}

// Nearest element by true distance to its geometry (the old version
// measured to each way's *centre*, which for a long coastline or river
// can be kilometres from the bit that's actually next to you).
export function nearestWaterFromOverpass(lat, lon, elements) {
  let best = null;
  for (const el of elements || []) {
    if (isUnderground(el.tags)) continue;
    const dist = distanceToPolylineM(lat, lon, el.geometry);
    if (!Number.isFinite(dist)) continue;
    if (!best || dist < best.distance_m) {
      best = { distance_m: Math.round(dist), form: waterForm(el.tags), name: el.tags?.name || null };
    }
  }
  return best;
}

const CACHE_PREFIX = "bhoomee_water_v3:"; // bump when the meaning of a cached value changes
const CACHE_TTL_MS = 30 * 24 * 3600 * 1000;
const cacheKey = (lat, lon) => `${CACHE_PREFIX}${lat.toFixed(3)},${lon.toFixed(3)}`; // ~110 m cell

function readCache(lat, lon) {
  try {
    const raw = globalThis.localStorage?.getItem(cacheKey(lat, lon));
    if (!raw) return undefined;
    const { at, value } = JSON.parse(raw);
    if (Date.now() - at > CACHE_TTL_MS) return undefined;
    return value;
  } catch {
    return undefined;
  }
}

function writeCache(lat, lon, value) {
  try {
    globalThis.localStorage?.setItem(cacheKey(lat, lon), JSON.stringify({ at: Date.now(), value }));
  } catch { /* storage full or blocked — fine */ }
}

// Tries each public Overpass server in turn with a short timeout; a 5xx
// comes back in well under a second, so the fallbacks cost little.
// Successful answers are cached for 30 days per ~110 m cell, so one good
// response keeps a place's river named even when every server is down.
export async function fetchNearestWater(lat, lon, { endpoints = OVERPASS_ENDPOINTS, timeoutMs = 4000 } = {}) {
  const cached = readCache(lat, lon);
  if (cached !== undefined) return cached;
  const query = `[out:json][timeout:8];(
    way["natural"="coastline"](around:3000,${lat},${lon});
    way["natural"="water"](around:3000,${lat},${lon});
    way["waterway"~"^(river|stream|canal)$"](around:3000,${lat},${lon});
  );out tags geom;`;
  for (const url of endpoints) {
    try {
      const d = await fetchJSON(url, { method: "POST", body: new URLSearchParams({ data: query }) }, timeoutMs);
      const best = nearestWaterFromOverpass(lat, lon, d.elements);
      writeCache(lat, lon, best);
      return best;
    } catch { /* next server */ }
  }
  return null; // every server down — not cached, try again next time
}

// One view of "the water near you". The sea comes from the elevation
// model (reliable); named rivers/burns/lakes from OSM (when reachable).
export function mergeWater(osm, sea) {
  const fromSea = sea ? { distance_m: sea.distance_m, form: "sea", name: null, bearing: sea.bearing } : null;
  if (osm && fromSea) {
    // OSM coastline is more precise than a ring estimate; keep its distance.
    if (osm.form === "sea") return { ...osm, bearing: fromSea.bearing };
    return osm.distance_m <= fromSea.distance_m ? osm : fromSea;
  }
  return osm || fromSea || null;
}

function withDeadline(promise, ms, fallback) {
  let timer;
  return Promise.race([
    promise.finally(() => clearTimeout(timer)),
    new Promise((resolve) => { timer = setTimeout(() => resolve(fallback), ms); }),
  ]);
}

// How long the pack waits for OpenStreetMap. Everything else answers in
// ~300 ms; Overpass servers often hang for their full timeout. Past the
// budget the pack builds without river names, and the lookup carries on
// in the background so the next Refresh gets them from cache.
export const OSM_BUDGET_MS = 2500;

// Assembles the `body` + `liveState` the pilgrim engine expects, from a
// single set of coordinates. Every field degrades to null (never to a
// made-up value) if its source is unreachable; the engine's templates
// handle null with place-blind wording.
export async function buildContext(lat, lon, { osmBudgetMs = OSM_BUDGET_MS, osmTimeoutMs } = {}) {
  const [place, weather, elevation, seaProbe, osmWater, air] = await Promise.all([
    reverseGeocode(lat, lon),
    fetchWeather(lat, lon),
    fetchElevation(lat, lon),
    fetchSeaProximity(lat, lon),
    withDeadline(fetchNearestWater(lat, lon, osmTimeoutMs ? { timeoutMs: osmTimeoutMs } : undefined), osmBudgetMs, null),
    fetchAirQuality(lat, lon),
  ]);

  const body = {
    place_label: place.label,
    nearest_water: mergeWater(osmWater, seaProbe.sea),
    sea: seaProbe.sea, // { distance_m, bearing } | null — drives "coastal"
    aridity: "temperate",
    terrain_class: elevation != null && elevation > 500 ? "upland" : "lowland",
    wind_pattern: weather.windPattern,
    darksky_bortle: null, // no keyless light-pollution source yet — don't guess
  };

  const liveState = {
    weather: weather.weatherText,
    daylight_phase: weather.phase,
    is_dark: weather.isDark,
    sunrise: weather.sunrise,
    sunset: weather.sunset,
    gust_kmh: weather.gustKmh,
    rain_last_24h_mm: weather.rainLast24hMm,
    air, // { aqi, band, pm2_5, pm10 } | null
  };

  return { body, liveState, place };
}
