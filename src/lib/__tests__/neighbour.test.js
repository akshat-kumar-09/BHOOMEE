import { describe, it, expect, vi, afterEach } from "vitest";
import { stampLine, shareText, daysBetween, nextStep, readStamp, saveVisit } from "../neighbour.js";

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
    expect(shareText(n, n.visits[0])).toBe("Met a neighbour: Old Harbour Ivy.\n20 Dec 2026, 14:05");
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
    expect(nextStep(n, at(20, 18))).toMatchObject({ text: expect.stringMatching(/^Tomorrow, or whenever you next pass\./) });
    expect(nextStep(n, at(21))).toMatchObject({ text: expect.stringMatching(/^You were last there yesterday\./) });
    expect(nextStep(n, at(26)).text).toMatch(/^You were last there 6 days ago\./);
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
