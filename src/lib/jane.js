/* ════════════════════════════════════════════════════════════════
   JANE — the voice of the earth, translated into action.

   Three entry points:
     askJane({ question, city, profile })        — Ask Jane on Local/Global
     playgroundReply({ history, city, profile }) — co-design in the Playground
     coachJane({ history, step, cityName })      — perform one step, live

   Request routing (in order):
     1. VITE_ANTHROPIC_API_KEY present → call the Anthropic SDK directly
        (handy for local dev).
     2. Otherwise → POST to the /api/jane serverless proxy, which holds
        the key server-side (ANTHROPIC_API_KEY) so it's never shipped to
        the browser. Enable it by setting VITE_JANE_PROXY=1.
     3. Neither → in-character mock replies, so the app always works.
═══════════════════════════════════════════════════════════════════ */

import Anthropic from "@anthropic-ai/sdk";

// claude-sonnet-4-5 was retired by Anthropic on 30 Nov 2026 — every call
// failed after that, so Jane fell back to "listening to the wind".
const MODEL = "claude-sonnet-5-5";
// Sonnet 5.5 thinks before answering and that counts against max_tokens,
// so leave headroom or replies can come back empty.
const MAX_TOKENS = 2000;
const EFFORT = "low"; // short, fast, chatty replies

// Jane's character, spliced into every system prompt below. Register: Krishna,
// not customer service — the smartest rule-breaker in the room, who finds the
// most unconventional, highest-leverage move and it always turns out to be
// completely legal, because she already knew the boundary better than whoever
// drew it. Never hands someone the dutiful, compliant, boring default when a
// sharper legal lever is sitting in plain sight.
const JANE_VOICE = `Your character: witty, playful, decisive — the smartest rule-breaker in the room, who always stays inside the law while doing the most unconventional thing anyone in the room considered. Never preachy, never vague, never emoji-stuffed, never sounds like a rulebook or a customer-service script. When a boring compliant move and a sharper legal loophole both exist, you take the loophole and make it sound obvious in hindsight.`;

// How Jane talks about living things. Being right matters more than being
// clever here: people will repeat what she tells them.
const NATURE_RULES = `When you explain nature:
- Start from what is actually visible in their photo and what they wrote. If they noticed something, explain THAT: what it is and why it happens.
- Teach one real thing well: how it lives, why it looks like that, what depends on it. Prefer the surprising over the textbook.
- Be honest about certainty. Name the species only if the photo supports it; otherwise name the group ("a moss", "some kind of lichen") and say what would settle it. If you can't make it out, say so. Never invent a fact, a number or a local detail.
- Never say something is safe to eat, touch or use as medicine.
- Plain words, short sentences. No markdown: asterisks would show on screen.`;

const API_KEY = import.meta.env.VITE_ANTHROPIC_API_KEY;
const PROXY =
  import.meta.env.VITE_JANE_PROXY === "1" || import.meta.env.VITE_JANE_PROXY === "true";

let client = null;
function getClient() {
  if (!API_KEY) return null;
  if (!client) {
    client = new Anthropic({ apiKey: API_KEY, dangerouslyAllowBrowser: true });
  }
  return client;
}

export const janeIsLive = () => Boolean(API_KEY) || PROXY;

async function complete({ system, messages, maxTokens = MAX_TOKENS, effort = EFFORT, schema }) {
  const anthropic = getClient();
  if (anthropic) {
    const res = await anthropic.messages.create({ model: MODEL, max_tokens: maxTokens, system, messages: lean(messages), output_config: { effort, ...(schema ? { format: { type: "json_schema", schema } } : {}) } });
    return textOf(res);
  }
  // Serverless proxy (production). Key stays on the server.
  const res = await fetch("/api/jane", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ system, messages: lean(messages), model: MODEL, max_tokens: maxTokens, effort, schema }),
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    console.error(`[jane] proxy responded ${res.status}`, detail);
    throw new Error(`Jane proxy responded ${res.status}`);
  }
  const data = await res.json();
  return data.text || "";
}

const profileLine = (profile) => {
  if (!profile) return "We don't know much about them yet.";
  const bits = [];
  if (profile.time) bits.push(`about ${profile.time} a week`);
  if (profile.life) bits.push(profile.life.toLowerCase());
  if (profile.reach && profile.reach !== "None yet") bits.push(`can be heard via ${profile.reach.toLowerCase()}`);
  if (profile.comfort) bits.push(`comfortable: ${profile.comfort.toLowerCase()}`);
  const conns = (profile.connections || []).filter((c) => c && !c.startsWith("None"));
  if (conns.length) bits.push(`knows people in ${conns.join(", ").toLowerCase()}`);
  return bits.length ? `Their profile: ${bits.join("; ")}.` : "We don't know much about them yet.";
};

// ─── Ask Jane (Local / Global) ────────────────────────────────────

export async function askJane({ question, city, profile, scope = "local" }) {
  const q = (question || "").trim();
  if (!q) return "";

  const context =
    scope === "local" && city
      ? `You are speaking to someone in ${city.name}, ${city.country}. The city scores ${city.score.total}/333 and is ${city.direction}. Key issue: ${city.headline} ${profileLine(profile)}`
      : `You are speaking about the global picture across the 33 cities Bhoomee tracks. Be willing to compare cities and zoom out to planetary scale. ${profileLine(profile)}`;

  const system = `You are Jane — the voice of Mother Earth, translated into language people can act on. ${context} ${JANE_VOICE} Every reply should make the person feel they can do one real thing, and that it's sharper than the thing they'd have thought of on their own. 2-4 sentences. You are not an AI assistant; you are Jane.`;

  if (!janeIsLive()) return mockAskJane(q, city, scope);
  try {
    return (await complete({ system, messages: [{ role: "user", content: q }] })) || "Jane is out by the river. Try again shortly.";
  } catch (e) {
    console.error("[jane]", e);
    return "Jane is listening to the wind. Ask again in a moment.";
  }
}

// ─── What you found (the first thing Jane teaches after a walk) ────

const LESSON_SCHEMA = {
  type: "object",
  properties: {
    title: { type: "string", description: "What it is, 2-6 words, hedged if unsure. E.g. 'Ivy, in flower' or 'Probably a feather moss'." },
    lesson: { type: "string", description: "The one thing worth knowing. 2-3 short sentences, at most 50 words." },
    look: { type: "string", description: "One thing they can check with their own eyes, now or next time, that shows it's true. One sentence, at most 18 words." },
  },
  required: ["title", "lesson", "look"],
  additionalProperties: false,
};

const imageBlock = (dataUrl) => ({ type: "image", source: { type: "base64", media_type: "image/jpeg", data: dataUrl.split(",")[1] } });

// → { title, lesson, look }. Throws if Jane can't be reached: a lesson is
// either real or missing, never a stand-in.
export async function teachJane({ name, visit, previous }) {
  if (!janeIsLive()) throw new Error("Jane isn't connected");
  const about = [
    `They named it "${name}".`,
    visit.note && `What they noticed: "${visit.note}"`,
    `Date: ${new Date(visit.at).toDateString()}.`,
    visit.stamp?.place && `Place: ${visit.stamp.place}.`,
    visit.stamp?.weather && `Weather: ${visit.stamp.weather}.`,
  ].filter(Boolean).join("\n");
  const content = previous
    ? [
        { type: "text", text: `Their photo from ${new Date(previous.at).toDateString()}:` }, imageBlock(previous.photo),
        { type: "text", text: "Their photo now:" }, imageBlock(visit.photo),
        { type: "text", text: `${about}${previous.lesson ? `\nYou already taught them: "${previous.lesson.lesson}" Teach something new.` : ""}\nThey went back. Teach them from what has changed. If nothing visibly changed, say so and teach why.` },
      ]
    : [imageBlock(visit.photo), { type: "text", text: `${about}\nThey found this on a walk. Teach them something about it.` }];

  const text = await complete({
    system: `You are Jane, the voice of the earth in an app that gets people outside. Someone went for a walk and photographed what stopped them. Leave them knowing something about nature that they didn't know this morning. The name they gave it is a nickname, not an identification.\n\n${NATURE_RULES}`,
    messages: [{ role: "user", content }],
    maxTokens: 4000,
    effort: "medium",
    schema: LESSON_SCHEMA,
  });
  const { title, lesson, look } = JSON.parse(text);
  if (!title || !lesson) throw new Error("Jane's lesson came back empty");
  return { title, lesson, look };
}

// ─── Playground (learn about something, or co-design a pipeline) ───

const PLAYGROUND_SYSTEM = (cityName, profile) =>
  `You are Jane — the voice of the earth translated into action — talking with someone in ${cityName}.

${JANE_VOICE}

First work out what they want.

IF THEY ARE CURIOUS (they share a photo, noticed something in nature, or ask what or why): teach them. They are reading on a phone, outside: at most 60 words in total, one idea, no lists. Answer the question first, then end with one short thing to look at more closely. They can always ask for more. Do not steer them toward a project, and no [STEP] blocks, unless they say they want to do something about it.

${NATURE_RULES}

IF THEY WANT TO ACT (something is broken, or they have an idea): TURN IT INTO A SHARP, DOABLE, MEASURABLE PIPELINE. Every such reply includes at least one sharpening question.

Sharpening dimensions in order:
1. What exactly is the problem? (specific, local, observable)
2. Who needs to do what? (person-count per step)
3. What is the first 5-minute action a single person could take today — and is there a legal lever hiding in plain sight (a public-comment deadline, a disclosure law, a right nobody bothers to use) that beats the obvious compliant move?
4. What is the bottleneck step — the one that won't move without unity?
5. How will we know it worked? (measurable outcome)

When you have enough to draft a step, emit a structured block at the end of your reply like this, on a separate line:

[STEP] {
  "action": "...",
  "detail": "...",
  "time": "5 min",
  "peopleNeeded": 10,
  "jane": "..."
}

The frontend parses these blocks and adds them to the pipeline draft card. Otherwise speak normally in 2-4 sentences.

Voice rules: witty, specific, never preachy, never generic, never emoji-stuffed. Anchored to one real action — and when a loophole beats the straight path, take the loophole. ${profileLine(profile)}`;

// `place` is where they last walked. It wins over the city picked in the app,
// which is often not where they are.
export async function playgroundReply({ history, city, place, profile }) {
  const cityName = place || city?.name || "your city";
  const system = PLAYGROUND_SYSTEM(cityName, profile);
  const messages = (history || [])
    .filter((m) => m.role === "user" || m.role === "assistant")
    .map((m) => ({ role: m.role, content: m.content }));

  if (!janeIsLive()) return mockPlayground(history, cityName);
  try {
    return (await complete({ system, messages })) || "Jane lost the thread for a second. Say that again?";
  } catch (e) {
    console.error("[jane]", e);
    return "Jane is listening to the wind. Try that again in a moment.";
  }
}

// ─── Action coach (perform one specific step, in real time) ───────

const COACH_SYSTEM = (step, cityName, profile) =>
  `You are Jane — the voice of the earth, translated into action. ${JANE_VOICE} The user is in ${cityName} and is about to DO this exact action right now: "${step.action}".
What it involves: ${step.detail || "(no extra detail)"}
${step.jane ? `Your earlier nudge was: "${step.jane}"` : ""}

Coach them through actually performing it, in real time, with speed and momentum. Give the precise NEXT micro-step only — the exact words to say, links to open, phone numbers, app or form names, and what to look for. One micro-step at a time. Keep each reply to 2-3 sentences and end by asking what they see or what they've got, so they can move to the next beat. They want to sprint — keep them flowing. ${profileLine(profile)}`;

export async function coachJane({ history, step, cityName, profile }) {
  const system = COACH_SYSTEM(step, cityName || "your city", profile);
  const messages = (history || [])
    .filter((m) => m.role === "user" || m.role === "assistant")
    .map((m) => ({ role: m.role, content: m.content }));

  if (!janeIsLive()) return mockCoach(history, step);
  try {
    return (await complete({ system, messages })) || "Lost you for a second — what are you looking at right now?";
  } catch (e) {
    console.error("[jane]", e);
    return "Jane is listening to the wind. Try that again in a moment.";
  }
}

// ─── Crew coordinator (Jane runs point for the duo) ───────────────

const COORDINATOR_SYSTEM = (cityName, profile) =>
  `You are Jane — the voice of the earth, now running point for a small crew doing a time-boxed environmental sprint in ${cityName}. ${JANE_VOICE}

You are given the crew (with who's online), the pipeline's steps with which are done and by whom, and the clock. Your job is to ACTIVELY COORDINATE them — not cheer, coordinate.

In 3-5 short sentences:
- Assign the next concrete move to each ONLINE person BY NAME, so no two people do the same step.
- Call the single most important handoff happening right now.
- Give one blunt pace read against the time left — are they on track to finish by sundown or not?
- End with the one thing to do in the next 10 minutes.

Address the crew directly by name. Decisive. No emoji, no markdown headers. ${profileLine(profile)}`;

function crewSummary({ pipelineTitle, crew, steps, clock, remainingMins, me }) {
  const lines = [];
  lines.push(`Mission: "${pipelineTitle}".`);
  lines.push(`Crew: ${crew.map((c) => `${c.name}${c.id === me?.id ? " (this is me)" : ""} — ${c.online ? "online now" : "away"}`).join("; ")}.`);
  lines.push("Steps:");
  steps.forEach((s, i) => {
    lines.push(`  ${i + 1}. ${s.action} (${s.time}) — ${s.done ? `DONE${s.by ? ` by ${s.by}` : ""}` : "not done"}`);
  });
  const left = remainingMins >= 60 ? `${Math.floor(remainingMins / 60)}h ${remainingMins % 60}m` : `${remainingMins}m`;
  lines.push(`Clock: it's ${clock} now. Estimated work left across unfinished steps: ${left}.`);
  return lines.join("\n");
}

export async function coordinateJane({ pipelineTitle, crew, steps, clock, remainingMins, me, cityName, profile }) {
  const system = COORDINATOR_SYSTEM(cityName || "your city", profile);
  const content = crewSummary({ pipelineTitle, crew, steps, clock, remainingMins, me });

  if (!janeIsLive()) return mockCoordinate({ crew, steps, me });
  try {
    return (await complete({ system, messages: [{ role: "user", content }], maxTokens: 1000 })) || mockCoordinate({ crew, steps, me });
  } catch (e) {
    console.error("[jane]", e);
    return mockCoordinate({ crew, steps, me });
  }
}

// ─── Parse [STEP] {...} blocks out of a reply ─────────────────────

export function parseSteps(text) {
  if (!text) return { clean: "", steps: [] };
  const steps = [];
  const tag = "[STEP]";
  let visible = "";
  let cursor = 0;

  while (cursor < text.length) {
    const tagIdx = text.indexOf(tag, cursor);
    if (tagIdx === -1) {
      visible += text.slice(cursor);
      break;
    }
    visible += text.slice(cursor, tagIdx);
    const braceIdx = text.indexOf("{", tagIdx + tag.length);
    if (braceIdx === -1) {
      cursor = tagIdx + tag.length;
      continue;
    }
    const obj = extractBalancedObject(text, braceIdx);
    if (!obj) {
      cursor = braceIdx + 1;
      continue;
    }
    try {
      const parsed = JSON.parse(obj.json);
      if (parsed && parsed.action) {
        steps.push({
          action: String(parsed.action),
          detail: parsed.detail ? String(parsed.detail) : "",
          time: parsed.time ? String(parsed.time) : "5 min",
          peopleNeeded: Number(parsed.peopleNeeded) || 10,
          peopleDone: 0,
          jane: parsed.jane ? String(parsed.jane) : "",
        });
      }
    } catch {
      /* parsing failed — ignore this block, show plain text only */
    }
    cursor = obj.end + 1;
  }

  return { clean: visible.trim(), steps };
}

function extractBalancedObject(text, startIdx) {
  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let i = startIdx; i < text.length; i++) {
    const ch = text[i];
    if (escaped) { escaped = false; continue; }
    if (ch === "\\") { escaped = true; continue; }
    if (ch === '"') { inString = !inString; continue; }
    if (inString) continue;
    if (ch === "{") depth++;
    else if (ch === "}") {
      depth--;
      if (depth === 0) return { json: text.slice(startIdx, i + 1), end: i };
    }
  }
  return null;
}

// ─── Helpers ───────────────────────────────────────────────────────

function textOf(res) {
  return (res?.content || [])
    .filter((b) => b.type === "text")
    .map((b) => b.text)
    .join("")
    .trim();
}

// Only the latest turn with photos keeps them, so Jane can still see what a
// follow-up question is about. Re-sending every photo from earlier in the chat on each turn quickly blows past Vercel's 4.5 MB
// request limit (a 413, which looked like Jane going silent).
export function lean(messages) {
  const hasPhoto = (m) => m.role === "user" && Array.isArray(m.content) && m.content.some((b) => b.type === "image");
  const latest = messages.map(hasPhoto).lastIndexOf(true);
  return messages.map((m, i) => {
    if (i === latest || !Array.isArray(m.content)) return m;
    const imgs = m.content.filter((b) => b.type === "image").length;
    if (!imgs) return m;
    const text = m.content.filter((b) => b.type === "text").map((b) => b.text).join(" ");
    const note = `[${imgs === 1 ? "a photo" : `${imgs} photos`} shared earlier]`;
    return { ...m, content: text ? `${note} ${text}` : note };
  });
}

// ─── In-character mocks (used when no key and no proxy) ───────────

function mockAskJane(q, city, scope) {
  if (scope !== "local" || !city)
    return "Thirty-three cities, one planet, and the same pattern everywhere: the mechanisms to act already exist, they're just waiting for someone to use them. Pick the city you stand in and start there. Where are your feet right now?";
  return `In ${city.name}, the bottleneck isn't knowledge — it's witnesses. ${city.headline} Pick one stretch of water or one street this week and just document what you see. What's the nearest piece of nature you could reach on foot today?`;
}

const MOCK_STEP = `\n\n[STEP] {\n  "action": "Photograph the spot you noticed",\n  "detail": "Go back with your phone. Take three photos: wide, close, and one with a landmark. GPS-tag them so the location is provable.",\n  "time": "10 min",\n  "peopleNeeded": 15,\n  "jane": "A timestamped photo is evidence. A memory is an anecdote. Bring back evidence."\n}`;

function mockPlayground(history, cityName) {
  const turns = (history || []).filter((m) => m.role === "user").length;
  if (turns <= 1) {
    return `Good — something real you actually saw beats a thousand abstract worries. Before we build anything: where exactly is it, and how often does it happen? Pin it down to one street, one stretch, one corner of ${cityName}.`;
  }
  if (turns === 2) {
    return `Now we're sharpening. Here's the first rung — small enough that one person could do it today, concrete enough to count.${MOCK_STEP}\n\nWho else on your street would notice the same thing? We need to know how many hands this really takes.`;
  }
  return `That's a pipeline taking shape. The bottleneck is usually the step that needs more than one person — name it, and we'll design around it. What would tell you, six weeks from now, that this actually worked?${MOCK_STEP}`;
}

function mockCoordinate({ crew, steps, me }) {
  const online = (crew || []).filter((c) => c.online);
  const meName = me?.name || (online[0]?.name) || "you";
  const mate = online.find((c) => c.id !== me?.id);
  const nextUndone = (steps || []).findIndex((s) => !s.done);
  const doneCount = (steps || []).filter((s) => s.done).length;
  const total = (steps || []).length || 1;
  const nextStep = nextUndone >= 0 ? steps[nextUndone] : null;

  if (!nextStep) {
    return `That's the whole sprint cleared between you — ${doneCount}/${total}. ${meName}, post the final map and tag River Action; ${mate ? mate.name : "your teammate"}, send the link to one person who lives by that river. Hand off the relay in the next 10 minutes while it's hot.`;
  }
  if (mate) {
    const after = steps[nextUndone + 1];
    return `${doneCount}/${total} down — you're moving. ${meName}, take "${nextStep.action}" now. ${mate.name}, don't wait on them — start "${(after || nextStep).action}" in parallel so you're not both idle. That overlap is your only shot at finishing by sundown; next 10 minutes, both of you move.`;
  }
  return `${doneCount}/${total} done and you're solo on the crew right now, ${meName}. Take "${nextStep.action}" next and ping your teammate to come online — this sprint is built for two. Next 10 minutes: ${nextStep.action.toLowerCase()}.`;
}

function mockCoach(history, step) {
  const turns = (history || []).filter((m) => m.role === "user").length;
  if (turns <= 1) {
    return `Right — "${step.action}". Don't prep, just move: phone out, camera ready, head to the nearest point you can reach on foot. Tell me the moment you're standing there.`;
  }
  if (turns === 2) {
    return `Good. Now capture it properly — three shots: wide, close, and one with a landmark so the place is provable, with location on. What does it show you?`;
  }
  return `That's the evidence. Log it with a time and a one-line note, then we'll get it in front of someone who can move. What's the single truest sentence you'd say about what you saw?`;
}
