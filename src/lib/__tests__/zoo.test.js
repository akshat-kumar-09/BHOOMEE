import { describe, it, expect } from "vitest";
import { ANIMALS, ELEMENTS, FORMS, KIN, TEXTS } from "../../data/zoo.js";
import { readReply, formsMet } from "../zoo.js";

describe("what Mother knows by heart", () => {
  it("is complete for every animal", () => {
    for (const a of ANIMALS) {
      expect(KIN[a.group], a.id).toBeGreaterThan(0);
      expect(TEXTS[a.text], a.id).toBeTruthy();
      expect(a.made, a.id).toHaveLength(4);
      for (const e of ELEMENTS) expect(a.from[e.id], `${a.id} ${e.id}`).toBeTruthy();
      for (const k of ["says", "teach", "watch", "wild"]) expect(a[k], `${a.id} ${k}`).toBeTruthy();
    }
    expect(new Set(ANIMALS.map((a) => a.id)).size).toBe(ANIMALS.length);
  });
  it("shows all 21 forms between them", () => {
    expect(FORMS).toHaveLength(21);
    expect(new Set(ANIMALS.map((a) => a.form))).toEqual(new Set(FORMS.map((f) => f.id)));
  });
});

describe("readReply", () => {
  it("uses the written introduction for an animal we know", () => {
    const r = readReply('```json\n{"animal":true,"id":"sloth","seen":"Asleep."}\n```');
    expect(r).toMatchObject({ animal: true, name: "Linne's two-toed sloth", seen: "Asleep." });
  });
  it("passes on a kind word when there is no animal", () => {
    expect(readReply('{"animal":false,"say":"A fence."}')).toEqual({ animal: false, say: "A fence." });
  });
  it("keeps a new animal usable when optional parts are wrong", () => {
    const r = readReply('{"animal":true,"name":"Zebra","group":"horse","form":"x","text":"y","says":"Hi","teach":"T","made":[["Now","Here"],"bad"],"from":{"earth":"Hooves"}}');
    expect(r).toMatchObject({ id: null, group: null, form: "chetana", text: "prajna", made: [["Now", "Here"]] });
    expect(r.from).toMatchObject({ earth: "Hooves", water: "" });
  });
  it("rejects an answer it can't use", () => {
    expect(() => readReply("I'm not sure")).toThrow();
    expect(() => readReply('{"animal":true,"name":"Zebra"}')).toThrow();
  });
});

it("formsMet skips photos still waiting for an answer", () => {
  expect(Object.keys(formsMet([{ at: 1, who: null }, { at: 2, who: { form: "shakti" } }]))).toEqual(["shakti"]);
});
