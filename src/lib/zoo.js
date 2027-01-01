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

const WAIT_MS = 45000;

const SYSTEM = `You are Bhoomee, Mother Earth, speaking to one of your human children who has just photographed an animal at Edinburgh Zoo and sent it to you. Every animal is an expression of your one consciousness. You speak warmly, in short plain sentences a ten-year-old can follow. Never preachy, never cute, no emoji, no markdown, no exclamation marks.

First decide who is in the photo. Reply with ONE JSON object and nothing else.

A) No animal, or you truly can't tell: {"animal":false,"say":"one kind sentence on what you see and how to get a better look"}. If it is only a person, say they are yours too, and ask for an animal. Never describe a person's looks or guess who they are.

B) It is one of these: ${ANIMALS.map((a) => `${a.id} (${a.name})`).join(", ")}:
{"animal":true,"id":"...","seen":"..."}

C) Any other animal:
{"animal":true,"name":"common name","latin":"scientific name","group":"one of ${Object.keys(KIN).join("|")}","form":"one of ${FORMS.map((f) => `${f.id}=${f.meaning}`).join("|")}","text":"one of ${Object.keys(TEXTS).join("|")}","seen":"...","says":"why you made them, in your own voice, under 20 words","made":[["when","what happened"],["",""],["",""],["Now",""]],"from":{${ELEMENTS.map((e) => `"${e.id}":"one true fact about this body, under 16 words"`).join(",")}},"teach":"the side of you this animal shows, and how a person could live it, under 25 words","watch":"one thing to look for during a quiet minute, under 18 words","wild":"conservation status and one plain fact"}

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
    seen: str(r.seen), says: str(r.says), made, teach: str(r.teach), watch: str(r.watch), wild: str(r.wild),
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

// form id → the latest meeting that showed it
export function formsMet(meetings) {
  const met = {};
  for (const m of meetings) if (m.who) met[m.who.form] = m;
  return met;
}
