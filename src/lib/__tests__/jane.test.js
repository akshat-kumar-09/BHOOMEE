import { describe, it, expect } from "vitest";
import { lean } from "../jane.js";

const photo = { type: "image", source: { type: "base64", media_type: "image/jpeg", data: "x" } };
const shown = (text) => ({ role: "user", content: [photo, { type: "text", text }] });
const jane = { role: "assistant", content: "That's ivy." };

describe("which photos Jane is sent", () => {
  it("still sees the photo when the follow-up is only words", () => {
    const chat = [shown("What is this?"), jane, { role: "user", content: "Why is it on the wall?" }];
    expect(lean(chat)).toEqual(chat);
  });
  it("sends only the newest photos, so requests stay small", () => {
    const out = lean([shown("first"), jane, shown("second"), jane, { role: "user", content: "why?" }]);
    expect(out[0].content).toBe("[a photo shared earlier] first");
    expect(out[2].content).toEqual([photo, { type: "text", text: "second" }]);
  });
});
