import { describe, it, expect } from "vitest";
import { generatePack, classifyPlaceKind } from "../pilgrimEngine.js";

// Every template × place × light × air combination must read as finished
// English and must not claim anything we didn't measure.

const COORDS = { lat: 56.5596, lon: -2.5867 };
const DATE = new Date("2026-11-26T12:00:00Z");

const BODIES = {
  coastal: { place_label: "Arbroath", sea: { distance_m: 700, bearing: "south-east" }, nearest_water: { distance_m: 700, form: "sea", name: null, bearing: "south-east" }, terrain_class: "lowland", wind_pattern: "moving in off the south", darksky_bortle: null },
  coastalWithBurn: { place_label: "Arbroath", sea: { distance_m: 700, bearing: "south-east" }, nearest_water: { distance_m: 300, form: "river", name: "Brothock Water" }, terrain_class: "lowland", wind_pattern: null, darksky_bortle: null },
  river: { place_label: "Perth", sea: null, nearest_water: { distance_m: 250, form: "river", name: "River Tay" }, terrain_class: "lowland", wind_pattern: "moving in off the west", darksky_bortle: null },
  nextToWater: { place_label: "Oslo", sea: { distance_m: 0, bearing: null }, nearest_water: { distance_m: 40, form: "sea", name: null }, terrain_class: "lowland", wind_pattern: null, darksky_bortle: 6 },
  urbanNoWater: { place_label: "Madrid", sea: null, nearest_water: null, terrain_class: "lowland", wind_pattern: null, darksky_bortle: null },
  upland: { place_label: "Braemar", sea: null, nearest_water: null, terrain_class: "upland", wind_pattern: null, darksky_bortle: 2 },
};

const PHASES = ["early morning", "morning", "wet morning", "midday", "afternoon", "low evening", "dusk", "night", null];
const AIRS = [{ aqi: 23, band: "fair", pm2_5: 6.3, pm10: 12.4 }, null];

function liveState(phase, air) {
  return {
    weather: phase === "wet morning" ? "light rain" : phase === null ? null : "overcast",
    daylight_phase: phase,
    is_dark: phase === "night" ? true : phase === null ? null : false,
    air,
  };
}

// 30 days so every template in every domain is rendered.
function allMissions() {
  const out = [];
  for (const [bodyName, body] of Object.entries(BODIES)) {
    for (const phase of PHASES) {
      for (const air of AIRS) {
        const pack = generatePack({
          coords: COORDS, date: DATE,
          trip: { days: 30, minutesPerDay: 45, companion: "solo" },
          body, liveState: liveState(phase, air),
        });
        for (const m of pack.missions) out.push({ bodyName, phase, air, m });
      }
    }
  }
  return out;
}

const MISSIONS = allMissions();

const BAD = [
  [/\{\{|\}\}/, "unfilled slot"],
  [/\b(undefined|null|NaN)\b/, "leaked JS value"],
  [/ {2,}/, "double space"],
  [/ [.,;:]/, "space before punctuation"],
  [/\.\./, "double full stop"],
  [/\btoday\b[^.]*\btoday\b/i, "'today … today' in one sentence"],
  [/night light|dusk light|this \w+ light\b/i, "raw phase pasted into a sentence"],
  [/— (the nearest water|whatever water)[^.]*—/, "dangling dash clause"],
  [/a little heavy|clear enough to breathe easy/, "invented air reading"],
  [/Some glow on the horizon/, "invented light-pollution claim"],
];

describe("rendered missions read as finished English", () => {
  it("renders every template at least once", () => {
    const ids = new Set(MISSIONS.map((x) => x.m.id));
    expect([...ids].sort()).toEqual(["A1", "A2", "L1", "L2", "N1", "N2", "S1", "S2", "W1", "W2", "W3", "Wa1", "Wa2"]);
  });

  for (const [re, why] of BAD) {
    it(`never has: ${why}`, () => {
      const hits = MISSIONS.filter(({ m }) => re.test(m.task) || re.test(m.janeFraming))
        .map(({ bodyName, phase, m }) => `${bodyName}/${phase}/${m.id}: ${re.test(m.task) ? m.task : m.janeFraming}`);
      expect(hits).toEqual([]);
    });
  }

  it("starts every task with a capital letter and ends it with punctuation", () => {
    const bad = MISSIONS.filter(({ m }) => !/^[A-Z]/.test(m.task) || !/[.!?]$/.test(m.task.trim())).map(({ m }) => m.task);
    expect(bad).toEqual([]);
  });
});

describe("honesty: only measured readings appear", () => {
  it("states the air quality only when we have a reading", () => {
    const a2 = MISSIONS.filter(({ m }) => m.id === "A2");
    for (const { air, m } of a2) {
      if (air) expect(m.task).toContain("Right now the air here rates fair (European AQI 23).");
      else expect(m.task).not.toMatch(/AQI|air here rates/);
    }
  });

  it("gives directions to the sea from the measured distance and bearing", () => {
    const w1 = MISSIONS.find(({ bodyName, m }) => bodyName === "coastal" && m.id === "W1");
    expect(w1.m.task).toMatch(/^Go to the sea, about 700 m south-east of you\./);
  });

  it("names a burn when OpenStreetMap gave us one", () => {
    const w1 = MISSIONS.find(({ bodyName, m }) => bodyName === "coastalWithBurn" && m.id === "W1");
    expect(w1.m.task).toMatch(/^Go to Brothock Water, about 300 m away\./);
  });

  it("doesn't pretend to know the water when we don't", () => {
    const w1 = MISSIONS.find(({ bodyName, m }) => bodyName === "urbanNoWater" && m.id === "W1");
    expect(w1.m.task).toMatch(/^Go to the nearest water you know of: a pond, a canal, a burn, even a drain after rain\./);
  });
});

describe("place kind", () => {
  it("a harbour town is coastal even when a burn runs closer than the sea", () => {
    expect(classifyPlaceKind(BODIES.coastalWithBurn)).toBe("coastal");
  });
  it("a river town without sea is a river place", () => {
    expect(classifyPlaceKind(BODIES.river)).toBe("river");
  });
  it("no water and lowland is urban", () => {
    expect(classifyPlaceKind(BODIES.urbanNoWater)).toBe("urban");
  });
});

describe("safety: dark gating", () => {
  const pack = (phase, days) =>
    generatePack({ coords: COORDS, date: DATE, trip: { days, minutesPerDay: 45, companion: "solo" }, body: BODIES.coastal, liveState: liveState(phase, null) });

  it("a one-day pack built after dark has no water-edge or ground missions", () => {
    const p = pack("night", 1);
    expect(p.missions.length).toBeGreaterThan(0);
    expect(p.missions.filter((m) => m.daylightOnly)).toEqual([]);
  });

  it("a one-day pack built after dark never mentions looking at the water", () => {
    for (const body of Object.values(BODIES)) {
      const p = generatePack({ coords: COORDS, date: DATE, trip: { days: 1, minutesPerDay: 45, companion: "solo" }, body, liveState: liveState("night", null) });
      expect(p.missions.map((m) => m.task).filter((t) => /spray|ripples|surface of the water|the ridge/.test(t))).toEqual([]);
    }
  });

  it("the same pack in daylight leads with the water", () => {
    expect(pack("midday", 1).missions[0].domain).toBe("Water");
  });

  it("multi-day packs keep daylight missions but flag them", () => {
    const flagged = pack("night", 7).missions.filter((m) => m.daylightOnly);
    expect(flagged.length).toBeGreaterThan(0);
  });
});
