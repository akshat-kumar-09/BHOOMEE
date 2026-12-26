import { describe, it, expect, vi, afterEach } from "vitest";
import {
  stampLine, shareText, daysBetween, nextStep, readHere, readStamp, saveVisit,
  conditionsLine, cautions, saveWalk, stepOutside, loadWalk, endWalk,
} from "../neighbour.js";
import fx from "./fixtures/open-meteo-2026-11-26.json";

// Local time on purpose: the app shows and counts days in the phone's zone.
const at = (d, h = 14, m = 5) => new Date(2026, 11, d, h, m).getTime();
const visit = (d, extra = {}) => ({ at: at(d), photo: "data:,", note: "", stamp: null, ...extra });

afterEach(() => vi.unstubAllGlobals());

describe("stamp line", () => {
  it("shows everything that was measured", () => {
    expect(stampLine(visit(26, { stamp: { place: "Arbroath", weather: "clear", air: "fair" } })))
      .toBe("Arbroath · 26 Dec 2026, 14:05 · clear · air fair");
  });
  it("leaves out what wasn't, without gaps", () => {
    expect(stampLine(visit(26))).toBe("26 Dec 2026, 14:05");
    expect(stampLine(visit(26, { stamp: { place: null, weather: "overcast", air: null } }))).toBe("26 Dec 2026, 14:05 · overcast");
  });
});

describe("shared text", () => {
  const n = { name: "Old Harbour Ivy", visits: [visit(20), visit(26, { note: "Two new leaves." })] };
  it("tells a first meeting from a return", () => {
    expect(shareText(n, n.visits[0])).toBe("Went on a walk and met Old Harbour Ivy.\n20 Dec 2026, 14:05");
    expect(shareText(n, n.visits[1])).toBe("Went back to Old Harbour Ivy.\nTwo new leaves.\n26 Dec 2026, 14:05");
  });
});

describe("next step", () => {
  it("counts calendar days, not 24-hour blocks", () => {
    expect(daysBetween(at(25, 23, 50), at(26, 0, 10))).toBe(1);
    expect(daysBetween(at(26, 0, 10), at(26, 23, 50))).toBe(0);
    // Across the spring clock change, when a day is 23 hours long.
    expect(daysBetween(new Date(2026, 2, 28, 12), new Date(2026, 2, 30, 12))).toBe(2);
  });
  it("waits for another day, then says how long it has been since the latest visit", () => {
    const n = { name: "Ivy", visits: [visit(10), visit(20)] };
    expect(nextStep(n, at(20, 18))).toBe("Walk back tomorrow. See what's changed.");
    expect(nextStep(n, at(21))).toMatch(/^A day since you were there\./);
    expect(nextStep(n, at(26))).toMatch(/^6 days since you were there\./);
  });
});

describe("the walk's briefing", () => {
  const calm = { place: "Arbroath", weather: "clear", air: "fair", gustKmh: 20, isDark: false, sunset: "2026-12-26T15:39" };

  it("says what it's like out, by day and after dark", () => {
    expect(conditionsLine(calm)).toBe("Arbroath · clear · air fair · sun sets 15:39");
    expect(conditionsLine({ ...calm, isDark: true })).toBe("Arbroath · clear · air fair");
  });
  it("says nothing it doesn't know", () => {
    expect(conditionsLine(null)).toBe("");
    expect(conditionsLine({ place: "Arbroath", weather: null, air: null, gustKmh: null, isDark: null, sunset: null })).toBe("Arbroath");
    expect(cautions(null)).toEqual([]);
    expect(cautions({ weather: null, gustKmh: null, isDark: null })).toEqual([]);
  });
  it("warns about dark, strong gusts and thunder, and only then", () => {
    expect(cautions(calm)).toEqual([]);
    expect(cautions({ ...calm, isDark: true })).toEqual([expect.stringMatching(/lit streets/)]);
    expect(cautions({ ...calm, gustKmh: 64.8 })).toEqual([expect.stringMatching(/65 km\/h/)]);
    expect(cautions({ ...calm, weather: "thunderstorm", gustKmh: 80, isDark: true })).toHaveLength(3);
  });
  it("never calls freezing rain, or a code it doesn't know, clear", async () => {
    vi.stubGlobal("navigator", { geolocation: { getCurrentPosition: (ok) => ok({ coords: { latitude: 56.5596, longitude: -2.5867 } }) } });
    const withCode = (weather_code) => vi.stubGlobal("fetch", vi.fn(async () => ({ ok: true, json: async () => ({ ...fx.forecast, current: { ...fx.forecast.current, weather_code } }) })));
    withCode(67);
    const icy = await readHere();
    expect(icy.weather).toBe("freezing rain");
    expect(cautions(icy)[0]).toMatch(/Freezing rain/);
    withCode(1234);
    expect((await readHere()).weather).toBeNull();
  });
  it("reads the real Arbroath evening: dark, with gusts worth a warning", async () => {
    vi.stubGlobal("navigator", { geolocation: { getCurrentPosition: (ok) => ok({ coords: { latitude: 56.5596, longitude: -2.5867 } }) } });
    vi.stubGlobal("fetch", vi.fn(async (u) => ({ ok: true, json: async () =>
      String(u).includes("bigdatacloud") ? { countryCode: "GB", city: "Arbroath" } : String(u).includes("air-quality") ? fx.air : fx.forecast })));
    const here = await readHere();
    expect(conditionsLine(here)).toBe("Arbroath · overcast · air fair");
    expect(cautions(here)).toHaveLength(2);
    expect(here).not.toHaveProperty("lat"); // the exact spot is never kept
  });
});

describe("a walk in progress", () => {
  const store = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k) }; };

  it("is remembered if the phone closes the app, for three hours", () => {
    vi.stubGlobal("localStorage", store());
    expect(loadWalk()).toBeNull();
    saveWalk({ place: "Arbroath" }, 1000);
    expect(loadWalk(1000 + 2 * 3600e3)).toEqual({ at: 1000, here: { place: "Arbroath" } });
    expect(loadWalk(1000 + 3 * 3600e3)).toBeNull();
  });
  it("remembers stepping outside, and counts the three hours from there", () => {
    vi.stubGlobal("localStorage", store());
    const out = stepOutside(saveWalk({ place: "Arbroath" }, 1000), 1000 + 2 * 3600e3);
    expect(loadWalk(1000 + 4 * 3600e3)).toEqual(out);
    expect(loadWalk(1000 + 5 * 3600e3)).toBeNull();
  });
  it("remembers a refusal too, so it doesn't ask again mid-walk, and ends when filed", () => {
    vi.stubGlobal("localStorage", store());
    saveWalk(null, 1000);
    expect(loadWalk(2000)).toEqual({ at: 1000, here: null });
    endWalk();
    expect(loadWalk(2000)).toBeNull();
  });
});

describe("reading the stamp", () => {
  const here = { geolocation: { getCurrentPosition: (ok) => ok({ coords: { latitude: 56.5596, longitude: -2.5867 } }) } };

  it("is all null, never a made-up place, when every service is down", async () => {
    vi.stubGlobal("navigator", here);
    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("offline"); }));
    expect(await readStamp()).toEqual({ place: null, weather: null, air: null });
  });
  it("rejects when location is refused, so the caller can fall back to date and time", async () => {
    vi.stubGlobal("navigator", { geolocation: { getCurrentPosition: (_, no) => no(new Error("denied")) } });
    await expect(readStamp()).rejects.toThrow("denied");
  });
});

describe("saving", () => {
  it("rejects when the phone blocks storage, so nothing claims to be saved", async () => {
    vi.stubGlobal("indexedDB", { open: () => { throw new Error("blocked"); } });
    await expect(saveVisit(visit(26), "Ivy")).rejects.toThrow("blocked");
  });
});
