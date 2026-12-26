import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import fx from "./fixtures/open-meteo-2026-11-26.json";
import {
  SEA_RINGS_M,
  seaRingPoints,
  seaFromElevations,
  lightFromSun,
  aqiBand,
  haversineMeters,
  distanceToPolylineM,
  nearestWaterFromOverpass,
  mergeWater,
  fetchNearestWater,
  fetchWeather,
  fetchAirQuality,
  buildContext,
  OVERPASS_ENDPOINTS,
} from "../geo.js";
import { generatePack } from "../pilgrimEngine.js";

const ARBROATH = { lat: 56.5596, lon: -2.5867 };

// In-memory localStorage for the Overpass cache.
function memoryStorage() {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
    clear: () => m.clear(),
  };
}

const json = (body, status = 200) =>
  Promise.resolve(new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } }));
const text = (body, status) => Promise.resolve(new Response(body, { status }));

beforeEach(() => vi.stubGlobal("localStorage", memoryStorage()));
afterEach(() => vi.unstubAllGlobals());

describe("sea from the elevation model", () => {
  it("samples a centre point plus 12 bearings on each ring", () => {
    const pts = seaRingPoints(ARBROATH.lat, ARBROATH.lon);
    expect(pts).toHaveLength(1 + SEA_RINGS_M.length * 12);
    const [lat, lon] = pts[1]; // first ring, due north
    expect(haversineMeters(ARBROATH.lat, ARBROATH.lon, lat, lon)).toBeCloseTo(SEA_RINGS_M[0], -1);
    expect(lat).toBeGreaterThan(ARBROATH.lat);
  });

  it.each([
    ["arbroath", { distance_m: 700, bearing: "south-east" }],
    ["dundee", { distance_m: 700, bearing: "south-east" }], // Tay estuary
    ["oslo", { distance_m: 1000, bearing: "south" }], // the fjord
  ])("finds the sea near %s (real elevations)", (place, expected) => {
    expect(seaFromElevations(fx.elevation[place].elevation)).toEqual(expected);
  });

  it.each(["kirriemuir", "madrid", "perth", "amsterdam"])(
    "finds no sea at %s, ignoring lone 0 m readings by rivers and canals",
    (place) => {
      expect(seaFromElevations(fx.elevation[place].elevation)).toBeNull();
    }
  );

  it("treats a point on the sea itself as distance 0", () => {
    const e = new Array(73).fill(0);
    expect(seaFromElevations(e)).toEqual({ distance_m: 0, bearing: null });
  });

  it("rejects malformed responses", () => {
    expect(seaFromElevations(null)).toBeNull();
    expect(seaFromElevations([0, 0, 0])).toBeNull();
  });
});

describe("light from the real sun (Arbroath, 26 Nov: 08:11–15:43)", () => {
  const rise = "2026-11-26T08:11";
  const set = "2026-11-26T15:43";
  it.each([
    ["07:30", "night", true],
    ["07:50", "early morning", false],
    ["10:00", "morning", false],
    ["12:30", "midday", false],
    ["14:00", "afternoon", false],
    ["15:00", "low evening", false],
    ["16:00", "dusk", false],
    ["16:30", "night", true],
    ["23:15", "night", true],
  ])("%s → %s", (hhmm, phase, isDark) => {
    expect(lightFromSun(`2026-11-26T${hhmm}`, rise, set)).toEqual({ phase, isDark });
  });

  it("marks wet mornings", () => {
    expect(lightFromSun("2026-11-26T10:00", rise, set, { wetNow: true }).phase).toBe("wet morning");
  });

  it("returns nulls rather than guessing when times are missing", () => {
    expect(lightFromSun(undefined, rise, set)).toEqual({ phase: null, isDark: null });
  });
});

describe("air quality", () => {
  it.each([
    [0, "good"], [20, "good"], [23, "fair"], [55, "moderate"], [79, "poor"], [95, "very poor"], [150, "extremely poor"],
  ])("European AQI %s is %s", (aqi, band) => expect(aqiBand(aqi)).toBe(band));

  it("is null when unknown", () => expect(aqiBand(null)).toBeNull());

  it("parses a real Open-Meteo reading", async () => {
    vi.stubGlobal("fetch", vi.fn(() => json(fx.air)));
    expect(await fetchAirQuality(ARBROATH.lat, ARBROATH.lon)).toEqual({ aqi: 23, band: "fair", pm2_5: 6.3, pm10: 12.4 });
  });

  it("returns null when the service fails — never a guess", async () => {
    vi.stubGlobal("fetch", vi.fn(() => text("down", 503)));
    expect(await fetchAirQuality(ARBROATH.lat, ARBROATH.lon)).toBeNull();
  });
});

describe("weather", () => {
  it("reads Arbroath at 23:15: dark, gusty, 1.9 mm of rain in 24 h", async () => {
    vi.stubGlobal("fetch", vi.fn(() => json(fx.forecast)));
    const w = await fetchWeather(ARBROATH.lat, ARBROATH.lon);
    expect(w.phase).toBe("night");
    expect(w.isDark).toBe(true);
    expect(w.gustKmh).toBe(64.8);
    expect(w.sunrise).toBe("2026-11-26T08:11");
    expect(w.rainLast24hMm).toBeCloseTo(1.9, 5);
    expect(w.weatherText).toBe("overcast");
    expect(w.windPattern).toBe("moving in off the south");
  });

  it("degrades to nulls, not invented values, when the service fails", async () => {
    vi.stubGlobal("fetch", vi.fn(() => text("down", 502)));
    const w = await fetchWeather(ARBROATH.lat, ARBROATH.lon);
    expect(w).toMatchObject({ weatherText: null, phase: null, isDark: null, gustKmh: null });
  });
});

describe("named water from OpenStreetMap", () => {
  // A straight line of points 'metres' north of ARBROATH, running east–west.
  const lineNorth = (metres) => [
    { lat: ARBROATH.lat + metres / 111320, lon: ARBROATH.lon - 0.02 },
    { lat: ARBROATH.lat + metres / 111320, lon: ARBROATH.lon + 0.02 },
  ];

  it("measures to the nearest point on the line, not its centre", () => {
    // Segment spans east–west through the point's longitude: distance is
    // the perpendicular, even though the endpoints are >1 km away.
    expect(distanceToPolylineM(ARBROATH.lat, ARBROATH.lon, lineNorth(500))).toBeCloseTo(500, -1);
  });

  it("picks the closest feature and keeps its name", () => {
    const elements = [
      { tags: { natural: "coastline" }, geometry: lineNorth(700) },
      { tags: { waterway: "river", name: "Brothock Water" }, geometry: lineNorth(300) },
    ];
    expect(nearestWaterFromOverpass(ARBROATH.lat, ARBROATH.lon, elements)).toEqual({
      distance_m: 300, form: "river", name: "Brothock Water",
    });
  });

  it("skips stretches that run underground, however close", () => {
    // Real tags from the Brothock in central Arbroath.
    const elements = [
      { tags: { waterway: "river", name: "Brothock Water", tunnel: "culvert", layer: "-1" }, geometry: lineNorth(20) },
      { tags: { waterway: "river", name: "Brothock Water", tunnel: "yes" }, geometry: lineNorth(60) },
      { tags: { waterway: "river", name: "Brothock Water" }, geometry: lineNorth(300) },
    ];
    expect(nearestWaterFromOverpass(ARBROATH.lat, ARBROATH.lon, elements)).toMatchObject({ distance_m: 300 });
    expect(nearestWaterFromOverpass(ARBROATH.lat, ARBROATH.lon, elements.slice(0, 2))).toBeNull();
  });

  it("falls back to the next server when one is down, then caches", async () => {
    const elements = [{ tags: { waterway: "river", name: "Brothock Water" }, geometry: lineNorth(300) }];
    const fetch = vi.fn((url) => (url === OVERPASS_ENDPOINTS[0] ? text("# 502 Gateway Timeout", 502) : json({ elements })));
    vi.stubGlobal("fetch", fetch);

    const first = await fetchNearestWater(ARBROATH.lat, ARBROATH.lon);
    expect(first).toMatchObject({ name: "Brothock Water", form: "river" });
    expect(fetch).toHaveBeenCalledTimes(2);

    const again = await fetchNearestWater(ARBROATH.lat, ARBROATH.lon);
    expect(again).toEqual(first);
    expect(fetch).toHaveBeenCalledTimes(2); // served from cache
  });

  it("returns null when every server is down, and doesn't cache the failure", async () => {
    const fetch = vi.fn(() => text("# 502", 502));
    vi.stubGlobal("fetch", fetch);
    expect(await fetchNearestWater(ARBROATH.lat, ARBROATH.lon)).toBeNull();
    expect(fetch).toHaveBeenCalledTimes(OVERPASS_ENDPOINTS.length);
    await fetchNearestWater(ARBROATH.lat, ARBROATH.lon);
    expect(fetch).toHaveBeenCalledTimes(OVERPASS_ENDPOINTS.length * 2);
  });
});

describe("mergeWater", () => {
  const sea = { distance_m: 700, bearing: "south-east" };
  it("prefers a nearer named burn over the sea", () => {
    const burn = { distance_m: 300, form: "river", name: "Brothock Water" };
    expect(mergeWater(burn, sea)).toEqual(burn);
  });
  it("uses the sea when OSM is unavailable", () => {
    expect(mergeWater(null, sea)).toEqual({ distance_m: 700, form: "sea", name: null, bearing: "south-east" });
  });
  it("keeps OSM's precise coastline distance but adds the bearing", () => {
    expect(mergeWater({ distance_m: 640, form: "sea", name: null }, sea)).toEqual({
      distance_m: 640, form: "sea", name: null, bearing: "south-east",
    });
  });
  it("is null when nothing is known", () => expect(mergeWater(null, null)).toBeNull());
});

describe("buildContext → generatePack, Arbroath end to end", () => {
  // Route every network call to a real captured response; Overpass is
  // down (as it was when this was written).
  function arbroathFetch({ time } = {}) {
    const forecast = time ? { ...fx.forecast, current: { ...fx.forecast.current, time } } : fx.forecast;
    return vi.fn((url) => {
      const u = String(url);
      if (u.includes("bigdatacloud")) return json({ city: "Arbroath", countryCode: "GB", countryName: "United Kingdom" });
      if (u.includes("air-quality-api")) return json(fx.air);
      if (u.includes("/v1/forecast")) return json(forecast);
      if (u.includes("/v1/elevation")) {
        return u.includes(",") ? json({ elevation: fx.elevation.arbroath.elevation }) : json({ elevation: [7] });
      }
      if (u.includes("interpreter")) return text("# 502 Gateway Timeout", 502);
      throw new Error("unexpected fetch " + u);
    });
  }

  it("knows Arbroath is coastal even with OpenStreetMap down", async () => {
    vi.stubGlobal("fetch", arbroathFetch());
    const { body, liveState } = await buildContext(ARBROATH.lat, ARBROATH.lon);
    expect(body.sea).toEqual({ distance_m: 700, bearing: "south-east" });
    expect(body.nearest_water).toMatchObject({ form: "sea", distance_m: 700 });
    expect(body.darksky_bortle).toBeNull();
    expect(liveState.air).toMatchObject({ aqi: 23, band: "fair" });

    const pack = generatePack({
      coords: ARBROATH, date: new Date("2026-11-26T23:15:00Z"),
      trip: { days: 1, minutesPerDay: 45, companion: "solo" }, body, liveState,
    });
    expect(pack.place_kind).toBe("coastal");
  });

  it("doesn't wait on hanging OpenStreetMap servers", async () => {
    const base = arbroathFetch();
    // Interpreter requests hang until aborted, like the real servers did.
    vi.stubGlobal("fetch", vi.fn((url, opts) =>
      String(url).includes("interpreter")
        ? new Promise((_, reject) => opts.signal.addEventListener("abort", () => reject(new Error("aborted"))))
        : base(url, opts)
    ));
    const t0 = Date.now();
    const { body } = await buildContext(ARBROATH.lat, ARBROATH.lon, { osmBudgetMs: 50, osmTimeoutMs: 100 });
    expect(Date.now() - t0).toBeLessThan(1000);
    expect(body.nearest_water).toMatchObject({ form: "sea", distance_m: 700 }); // sea still known
  });

  it("after dark, sends nobody to the water's edge", async () => {
    vi.stubGlobal("fetch", arbroathFetch());
    const { body, liveState } = await buildContext(ARBROATH.lat, ARBROATH.lon);
    const pack = generatePack({
      coords: ARBROATH, date: new Date("2026-11-26T23:15:00Z"),
      trip: { days: 1, minutesPerDay: 45, companion: "solo" }, body, liveState,
    });
    expect(pack.missions.length).toBeGreaterThan(0);
    expect(pack.missions.every((m) => !m.daylightOnly)).toBe(true);
  });

  it("in daylight, leads with the sea, with real directions", async () => {
    vi.stubGlobal("fetch", arbroathFetch({ time: "2026-11-26T12:30" }));
    const { body, liveState } = await buildContext(ARBROATH.lat, ARBROATH.lon);
    const pack = generatePack({
      coords: ARBROATH, date: new Date("2026-11-26T12:30:00Z"),
      trip: { days: 1, minutesPerDay: 45, companion: "solo" }, body, liveState,
    });
    expect(pack.missions[0].domain).toBe("Water");
    expect(pack.missions[0].task).toBe(
      "Go to the sea, about 700 m south-east of you. Stand with it for a minute and photograph the way it moves in the midday light."
    );
  });
});
