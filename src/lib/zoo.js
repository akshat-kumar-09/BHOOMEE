/* ════════════════════════════════════════════════════════════════
   ZOO — photograph an animal, and Mother Bhoomee introduces you.

   1. Claude looks at the photo. If it's one of the animals we wrote up
      (data/zoo.js) it only returns the id, which is quick on a weak
      signal. Anyone else, it writes the whole introduction.
   2. No signal: you say who it is, and the written one is used.

   Meetings stay on this device (IndexedDB).
═══════════════════════════════════════════════════════════════════ */

import { complete, janeIsLive } from "./jane.js";
import { ANIMALS, ELEMENTS, FORMS, KIN, TEXTS, animalOf } from "../data/zoo.js";
import { WORDS } from "../data/words.js";

const WAIT_MS = 45000;

const SYSTEM = `You are Bhoomee, Mother Earth, speaking to one of your human children who has just photographed an animal at Edinburgh Zoo and sent it to you. Every animal is an expression of your one consciousness. You speak warmly, in short plain sentences a ten-year-old can follow. Never preachy, never cute, no emoji, no markdown, no exclamation marks.

First decide who is in the photo. Reply with ONE JSON object and nothing else.

A) No animal, or you truly can't tell: {"animal":false,"say":"one kind sentence on what you see and how to get a better look"}. If it is only a person, say they are yours too, and ask for an animal. Never describe a person's looks or guess who they are.

B) It is one of these: ${ANIMALS.map((a) => `${a.id} (${a.name})`).join(", ")}:
{"animal":true,"id":"...","seen":"..."}

C) Any other animal:
{"animal":true,"name":"common name","latin":"scientific name","group":"one of ${Object.keys(KIN).join("|")}","form":"one of ${FORMS.map((f) => `${f.id}=${f.meaning}`).join("|")}","text":"one of ${Object.keys(TEXTS).join("|")}","seen":"...","says":"why you made them, in your own voice, under 20 words","bond":"one small thing your child can do right now with their own body (a hand, the breath, the feet) that reveals something true they share with this animal, under 28 words. Make it land: concrete, tender, never a fact list","made":[["when","what happened"],["",""],["",""],["Now",""]],"from":{${ELEMENTS.map((e) => `"${e.id}":"one true fact about this body, under 16 words"`).join(",")}},"teach":"the side of you this animal shows, and how a person could live it, under 25 words","watch":"one thing to look for during a quiet minute, under 18 words","wild":"conservation status and one plain fact"}

"seen" is one sentence, under 25 words, about what THIS animal is doing in THIS photo, spoken to your child.
"form" is the side of you, from the Devi Mahatmya, that this animal's real behaviour shows best.
"made" is real evolution in four steps, oldest first. Every fact must be established science. If you are unsure of a date or number, leave it out and use a phrase like "Long ago". If you only know the kind and not the species, name the kind and keep to what is true of all of them.`;

const str = (v, max = 400) => (typeof v === "string" ? v.trim().slice(0, max) : "");

// Claude's reply → { animal:false, say } | a full introduction. Throws if unusable.
export function readReply(text) {
  const from = text.indexOf("{");
  const to = text.lastIndexOf("}");
  if (from < 0 || to < from) throw new Error("No answer in the reply");
  const r = JSON.parse(text.slice(from, to + 1));
  if (!r.animal) return { animal: false, say: str(r.say) || "I can't quite see who that is. Try a little closer." };

  const known = animalOf(r.id);
  if (known) return { ...known, animal: true, seen: str(r.seen) };

  const made = (Array.isArray(r.made) ? r.made : [])
    .filter((m) => Array.isArray(m) && str(m[0]) && str(m[1]))
    .map((m) => [str(m[0], 60), str(m[1])]);
  const out = {
    animal: true, id: null, name: str(r.name, 60), latin: str(r.latin, 80),
    group: KIN[r.group] ? r.group : null, // unknown: the kinship number is left out
    form: FORMS.some((f) => f.id === r.form) ? r.form : "chetana",
    text: TEXTS[r.text] ? r.text : "prajna",
    seen: str(r.seen), says: str(r.says), bond: str(r.bond), made, teach: str(r.teach), watch: str(r.watch), wild: str(r.wild),
    from: Object.fromEntries(ELEMENTS.map((e) => [e.id, str(r.from?.[e.id])])),
  };
  if (!out.name || !out.says || !out.teach) throw new Error("The reply was incomplete");
  return out;
}

export const canLook = () => janeIsLive();

export async function whoIsThis(photo) {
  const ask = complete({
    system: SYSTEM,
    messages: [{
      role: "user",
      content: [
        { type: "image", source: { type: "base64", media_type: "image/jpeg", data: photo.split(",")[1] } },
        { type: "text", text: "Mother, who is this?" },
      ],
    }],
    maxTokens: 3500,
  });
  let timer;
  const late = new Promise((_, no) => { timer = setTimeout(() => no(new Error("Too slow")), WAIT_MS); });
  try {
    return readReply(await Promise.race([ask, late]));
  } finally {
    clearTimeout(timer);
  }
}

/* ─── STORAGE: one record per meeting, keyed by when ────────────── */

function run(mode, work) {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open("bhoomee-zoo", 1);
    open.onupgradeneeded = () => open.result.createObjectStore("meetings", { keyPath: "at" });
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction("meetings", mode);
      const req = work(tx.objectStore("meetings"));
      tx.oncomplete = () => { db.close(); resolve(req?.result); };
      tx.onerror = tx.onabort = () => { db.close(); reject(tx.error); };
    };
  });
}

// { at, photo | null, who | null, felt } — who is null while it waits for signal
export const loadMeetings = () => run("readonly", (s) => s.getAll());
export const saveMeeting = (m) => run("readwrite", (s) => s.put(m));
export const dropMeeting = (at) => run("readwrite", (s) => s.delete(at));

// Meetings saved by the first version have no bond; known animals get it here.
export const fullWho = (who) => (who?.id ? { ...animalOf(who.id), seen: who.seen } : who);

/* ─── THE WORD for what you felt ────────────────────────────────── */

// Your own untidy sentence → { word, line }. Claude may only choose from
// our word list, so it can't invent a word or its meaning.
export async function nameIt(sentence, who) {
  const text = await complete({
    system: `You are Bhoomee, Mother Earth. Your child has just spent a quiet minute with an animal and is trying to tell you what they felt. Find the one word that fits most exactly. Listen to what is under the words, including sadness or unease about captivity; never cheer them out of it.
Words: ${WORDS.map((w) => `${w.id} = ${w.means}`).join(" | ")}
Reply with ONE JSON object only: {"id":"a word id from the list","line":"one sentence to your child, under 22 words, saying back what they felt so they feel understood. Plain, tender, no advice, no exclamation mark"}`,
    messages: [{ role: "user", content: `I'm with: ${who.name}. What I felt: ${sentence}` }],
    maxTokens: 1500,
  });
  const r = JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1));
  const word = WORDS.find((w) => w.id === r.id);
  if (!word) throw new Error("Not a word we know");
  return { word, line: str(r.line, 240) };
}

// A short letter from Mother, made only from the day's own words.
export async function writeLetter(meetings) {
  const day = meetings.filter((m) => m.who).slice(-20)
    .map((m) => `${m.who.name}: ${m.word ? `${m.word.word} (${m.word.means})` : m.felt || "no word"}${m.said ? `. They said: "${m.said}"` : ""}`);
  const text = await complete({
    system: `You are Bhoomee, Mother Earth, writing to your child at the end of a day at the zoo. Below is who they met and what they felt. Write a letter of 60 to 90 words. Find the one thread running through what they felt and say it back to them, so they learn something true about themselves. Mention at most three animals. Short plain sentences. No lists, no advice, no emoji, no markdown, no exclamation marks. Don't invent anything that happened. End with "Your Mother".`,
    messages: [{ role: "user", content: day.join("\n") }],
    maxTokens: 1800,
  });
  if (!text.trim()) throw new Error("Empty letter");
  return text.trim();
}

/* ─── THE KEEPSAKE: one picture with the face and the word ──────── */

export async function keepsake({ photo, word, who, color }) {
  const W = 1080, H = 1350;
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const g = c.getContext("2d");
  await Promise.all(["600 90px Newsreader", "500 40px Outfit"].map((f) => document.fonts?.load(f, `${word.word} ${word.means}`))).catch(() => {});
  g.fillStyle = color;
  g.fillRect(0, 0, W, H);
  if (photo) {
    const img = new Image();
    img.src = photo;
    await img.decode();
    const k = Math.max(W / img.width, H / img.height);
    g.drawImage(img, (W - img.width * k) / 2, (H - img.height * k) / 2, img.width * k, img.height * k);
  } else {
    g.strokeStyle = "rgba(255,255,255,0.28)";
    g.lineWidth = 3;
    for (let r = 60; r < 900; r += 70) { g.beginPath(); g.arc(W / 2, 470, r, 0, Math.PI * 2); g.stroke(); }
  }
  const shade = g.createLinearGradient(0, H * 0.4, 0, H);
  shade.addColorStop(0, "rgba(18,14,8,0)");
  shade.addColorStop(0.55, "rgba(18,14,8,0.72)");
  shade.addColorStop(1, "rgba(18,14,8,0.9)");
  g.fillStyle = shade;
  g.fillRect(0, 0, W, H);

  g.textAlign = "center";
  g.fillStyle = "#FFF8EA";
  let px = 172;
  do { g.font = `600 ${px}px Newsreader, Georgia, serif`; px -= 4; } while (g.measureText(word.word).width > W - 140 && px > 40);
  g.fillText(word.word, W / 2, 1020);
  g.font = "500 54px Outfit, system-ui, sans-serif";
  const lines = [""];
  for (const t of (word.means || "").split(" ")) {
    const next = `${lines[lines.length - 1]} ${t}`.trim();
    if (g.measureText(next).width > W - 180) lines.push(t); else lines[lines.length - 1] = next;
  }
  lines.slice(0, 3).forEach((l, i) => g.fillText(l, W / 2, 1104 + i * 64));
  g.font = "500 40px Outfit, system-ui, sans-serif";
  g.fillStyle = "#F6CFA0";
  g.fillText(`with the ${who.name.toLowerCase().startsWith("linne") ? "two-toed sloth" : who.name} · Bh∞mee`, W / 2, H - 54);
  const blob = await new Promise((r) => c.toBlob(r, "image/jpeg", 0.9));
  return new File([blob], "bhoomee-meeting.jpg", { type: "image/jpeg" });
}

// form id → the latest meeting that showed it
export function formsMet(meetings) {
  const met = {};
  for (const m of meetings) if (m.who) met[m.who.form] = m;
  return met;
}
