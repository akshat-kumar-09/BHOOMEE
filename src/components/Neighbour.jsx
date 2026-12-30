/* The first mission and what grows from it: share where you are, go on a
   walk, say when you're outside. If something stops you, photograph it;
   later you can walk back to it.
   Few words on purpose: one line and one button per step. */

import { useState, useEffect, useRef, useCallback } from "react";
import GroundCard, { GroundLine, GroundButton } from "./GroundCard.jsx";
import { resizeImage, reportImage } from "../lib/photo.js";
import { teachJane } from "../lib/jane.js";
import {
  loadNeighbour, saveVisit, saveLesson, forgetNeighbour, readHere, readStamp, conditionsLine, cautions,
  saveWalk, stepOutside, loadWalk, endWalk, stampLine, shareText, nextStep,
} from "../lib/neighbour.js";

/* Home remounts on every tab switch; remembering the last answer keeps
   the page from flashing empty each time. undefined = not read yet. */
let remembered;

export function useNeighbour() {
  const [neighbour, setNeighbour] = useState(remembered);
  const refresh = useCallback(async () => {
    try {
      remembered = await loadNeighbour();
    } catch {
      remembered = null; // storage blocked: start from the first mission
    }
    setNeighbour(remembered);
  }, []);
  useEffect(() => { refresh(); }, [refresh]);
  return { neighbour, refresh };
}

const card = { background: "#FFFFFF", borderRadius: 20, boxShadow: "var(--shadow-card)", overflow: "hidden" };
const field = {
  width: "100%", minWidth: 0, border: "1px solid #ECEAE1", borderRadius: 12, background: "#FAFAF4",
  padding: "11px 14px", fontSize: 16, color: "#1A1A14", outline: "none", display: "block", marginBottom: 10,
};
const quiet = { border: "none", background: "transparent", color: "#8A8678", fontSize: 13, padding: "10px 6px", cursor: "pointer" };
const small = { fontSize: 12, color: "#9A968A", lineHeight: 1.5 };

function Problem({ children }) {
  return children ? <p role="alert" style={{ color: "#9A6A1A", fontSize: 13, lineHeight: 1.5, margin: "12px 0 0" }}>{children}</p> : null;
}

/* Opens the camera / photo picker and hands back a downscaled photo. */
function PhotoButton({ onPhoto, quietly, children }) {
  const input = useRef(null);
  const [error, setError] = useState("");
  async function picked(e) {
    const file = e.target.files?.[0];
    e.target.value = ""; // so the same photo can be picked again
    if (!file) return;
    setError("");
    try {
      onPhoto((await resizeImage(file)).dataUrl);
    } catch {
      setError("That photo wouldn't open. Try another.");
    }
  }
  return (
    <>
      <input ref={input} type="file" accept="image/*,.heic,.heif" onChange={picked} style={{ display: "none" }} />
      {quietly
        ? <button type="button" onClick={() => input.current?.click()} style={quiet}>{error ? "Try another photo" : children}</button>
        : <GroundButton onClick={() => input.current?.click()}>{children}</GroundButton>}
      {!quietly && <Problem>{error}</Problem>}
    </>
  );
}

/* ─── The first mission: where are you? → go on a walk ──────────── */

export function FirstMission({ onFiled }) {
  const [walk, setWalk] = useState(() => loadWalk());
  const [asking, setAsking] = useState(false);
  const [photo, setPhoto] = useState(null);

  function findGround() {
    setAsking(true);
    const answer = (here) => { setAsking(false); setWalk(saveWalk(here)); };
    readHere().then(answer, () => answer(null)); // refused: the walk goes ahead without it
  }

  if (!walk) {
    return (
      <GroundCard icon="🧭" title="Jane can read the season, the light, and the water nearest to you — right now.">
        <div style={{ marginTop: 22 }}>
          <GroundButton disabled={asking} onClick={findGround}>{asking ? "Reading…" : "Find my ground"}</GroundButton>
        </div>
      </GroundCard>
    );
  }

  if (photo) {
    return (
      <Report
        photo={photo}
        askLocation={Boolean(walk.here)}
        onFiled={() => { endWalk(); onFiled(); }}
        onCancel={() => setPhoto(null)}
      />
    );
  }

  // Out of the house. The photo is offered only now, never as homework.
  if (walk.outAt) {
    return (
      <GroundCard icon="🌿" title="You're out. Now put me away.">
        <div style={{ marginTop: 22 }}>
          <PhotoButton onPhoto={setPhoto}>Something stopped me 📷</PhotoButton>
        </div>
      </GroundCard>
    );
  }

  return (
    <GroundCard icon="🥾" title="Go on a walk.">
      {cautions(walk.here).map((c) => <GroundLine key={c} style={{ color: "#9A6A1A", margin: "0 auto 4px" }}>{c}</GroundLine>)}
      {/* A thought you can only have once you've stepped outside. */}
      <div style={{ marginTop: 22 }}>
        <GroundButton onClick={() => setWalk(stepOutside(walk))}>I can feel the air</GroundButton>
      </div>
      <div style={{ ...small, marginTop: 16 }}>
        {walk.here ? conditionsLine(walk.here) : (
          <>No location. <button type="button" onClick={() => { endWalk(); setWalk(null); }} style={{ ...quiet, fontSize: 12, padding: 0, color: "#2D6B22", fontWeight: 600 }}>Try again</button></>
        )}
      </div>
    </GroundCard>
  );
}

/* ─── Filing a report (first walk, or a return) ─────────────────── */

function Report({ photo, neighbour, askLocation = true, onFiled, onCancel }) {
  const returning = Boolean(neighbour);
  const [name, setName] = useState("");
  const [note, setNote] = useState("");
  const [stamp, setStamp] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const reading = useRef(null);

  useEffect(() => {
    window.scrollTo(0, 0); // the button that opened this was further down the page
    let on = true;
    reading.current ||= askLocation ? readStamp().catch(() => null) : Promise.resolve(null);
    reading.current.then((s) => on && setStamp(s));
    return () => { on = false; };
  }, [askLocation]);

  async function file() {
    setSaving(true);
    setError("");
    // Never hold a report up for a slow signal: after 4s it goes without a place.
    const s = await Promise.race([reading.current, new Promise((r) => setTimeout(() => r(null), 4000))]);
    try {
      await saveVisit({ at: Date.now(), photo, note: note.trim(), stamp: s }, returning ? undefined : name.trim());
    } catch {
      setSaving(false);
      setError("Your phone wouldn't save this. Turn off Private Browsing or free some space, then try again.");
      return;
    }
    window.scrollTo(0, 0);
    onFiled();
  }

  const last = returning && neighbour.visits[neighbour.visits.length - 1];
  const noteAsk = returning ? "What's changed?" : "What did you notice?";

  return (
    <div className="bhumi-rise" style={card}>
      {last ? (
        <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1fr)", gap: 2 }}>
          <Shot src={last.photo} alt={`${neighbour.name} last time`} caption="Then" />
          <Shot src={photo} alt={`${neighbour.name} now`} caption="Now" />
        </div>
      ) : (
        <img src={photo} alt="What you found" style={{ width: "100%", maxHeight: 340, objectFit: "cover", display: "block" }} />
      )}
      <div style={{ padding: "18px 20px 12px", textAlign: "center" }}>
        {!returning && (
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} autoComplete="off" aria-label="Name it" placeholder="Name it" style={field} />
        )}
        <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={280} autoComplete="off" aria-label={`${noteAsk} Optional`} placeholder={noteAsk} style={field} />
        <div style={{ ...small, minHeight: 18, margin: "4px 0 14px" }}>
          {stamp && [stamp.place, stamp.weather, stamp.air && `air ${stamp.air}`].filter(Boolean).join(" · ")}
        </div>
        <GroundButton disabled={saving || !(returning || name.trim())} onClick={file}>{saving ? "Filing…" : "File it"}</GroundButton>
        <Problem>{error}</Problem>
        <div><button type="button" onClick={onCancel} disabled={saving} style={quiet}>Retake</button></div>
      </div>
    </div>
  );
}

function Shot({ src, alt, caption }) {
  return (
    <figure style={{ margin: 0, position: "relative" }}>
      <img src={src} alt={alt} style={{ width: "100%", height: 210, objectFit: "cover", display: "block" }} />
      <figcaption style={{ position: "absolute", left: 8, bottom: 8, background: "rgba(28,23,16,0.72)", color: "#fff", fontSize: 11.5, fontWeight: 600, borderRadius: 20, padding: "3px 9px" }}>{caption}</figcaption>
    </figure>
  );
}

/* ─── After the first walk: what you found, and one next step ───── */

/* Jane looks at the photo once and what she taught is kept with it. The
   map stops a tab switch from asking her twice. */
const asking = new Map();
function learn(name, visit, previous) {
  if (!asking.has(visit.at)) {
    asking.set(visit.at, teachJane({ name, visit, previous })
      .then(async (lesson) => { await saveLesson(visit.at, lesson).catch(() => {}); return lesson; })
      .finally(() => asking.delete(visit.at)));
  }
  return asking.get(visit.at);
}

function useLesson(name, visit, previous) {
  const [lesson, setLesson] = useState(visit.lesson || null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (visit.lesson) { setLesson(visit.lesson); return; }
    let on = true;
    setLesson(null);
    setFailed(false);
    learn(name, visit, previous).then(
      (l) => { visit.lesson = l; if (on) setLesson(l); },
      (e) => { console.error("[jane]", e); if (on) setFailed(true); },
    );
    return () => { on = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visit.at, attempt]);
  return { lesson, failed, retry: () => setAttempt((n) => n + 1) };
}

export function NeighbourCard({ neighbour, onChange, onAskJane }) {
  const [photo, setPhoto] = useState(null);
  const { name, visits } = neighbour;
  const latest = visits[visits.length - 1];
  const { lesson, failed, retry } = useLesson(name, latest, visits[visits.length - 2]);
  const next = nextStep(neighbour);

  if (photo) {
    return <Report photo={photo} neighbour={neighbour} onFiled={() => { setPhoto(null); onChange(); }} onCancel={() => setPhoto(null)} />;
  }

  async function startAgain() {
    const n = visits.length;
    if (!window.confirm(`Delete ${name} and ${n === 1 ? "its photo" : `its ${n} photos`}? This can't be undone.`)) return;
    await forgetNeighbour().catch(() => {});
    onChange();
  }

  return (
    <div className="bhumi-rise" style={card}>
      <img src={latest.photo} alt={name} style={{ width: "100%", maxHeight: 300, objectFit: "cover", display: "block" }} />
      <div style={{ padding: "18px 20px 10px", textAlign: "center" }}>
        <p className="bhumi-display" style={{ fontSize: 19, lineHeight: 1.35, color: "#1C1710", margin: "0 0 4px" }}>{name}</p>
        <div style={small}>{stampLine(latest)}</div>
        {latest.note && <GroundLine style={{ margin: "8px auto 0" }}>{latest.note}</GroundLine>}

        {visits.length > 1 && (
          <div className="bhumi-no-scrollbar" style={{ display: "flex", gap: 8, overflowX: "auto", marginTop: 14 }}>
            {visits.map((v) => (
              <img key={v.at} src={v.photo} alt={`${name}, ${stampLine(v)}`} style={{ width: 56, height: 56, borderRadius: 10, objectFit: "cover", flexShrink: 0 }} />
            ))}
          </div>
        )}

        <div style={{ borderTop: "1px solid #F2F0E8", margin: "16px 0 18px", paddingTop: 16 }} aria-live="polite">
          {lesson ? (
            <div className="bhumi-rise">
              <p className="bhumi-display" style={{ fontSize: 17, lineHeight: 1.35, color: "#2D6B22", margin: "0 0 8px" }}>{lesson.title}</p>
              <GroundLine style={{ margin: "0 auto 8px", color: "#4A483A" }}>{lesson.lesson}</GroundLine>
              {lesson.look && <GroundLine style={{ margin: 0 }}>👀 {lesson.look}</GroundLine>}
            </div>
          ) : failed ? (
            <GroundLine style={{ margin: 0 }}>Jane couldn't look at it. <button type="button" onClick={retry} style={{ ...quiet, padding: 0, color: "#2D6B22", fontWeight: 600 }}>Try again</button></GroundLine>
          ) : (
            <GroundLine style={{ margin: 0 }}>Jane is looking closely…</GroundLine>
          )}
        </div>
        <GroundButton onClick={() => onAskJane(name, latest, lesson)}>Ask Jane more</GroundButton>
        {next && <div style={{ ...small, marginTop: 14 }}>{next}</div>}
        <div style={{ display: "flex", justifyContent: "center", flexWrap: "wrap", gap: "0 14px", marginTop: 6 }}>
          <PhotoButton quietly onPhoto={setPhoto}>I went back</PhotoButton>
          <ShareButton key={latest.at} neighbour={neighbour} visit={latest} />
          <button type="button" onClick={startAgain} style={quiet}>Start again</button>
        </div>
      </div>
    </div>
  );
}

/* Sends the stamped photo through the phone's own share sheet, so it
   can go to anyone. The picture is made ahead of the tap: iOS only opens
   the sheet straight from a tap, not after a wait. */
function ShareButton({ neighbour, visit }) {
  const [file, setFile] = useState(null);
  const [failed, setFailed] = useState(false);
  const can = typeof navigator !== "undefined" && typeof navigator.share === "function";

  useEffect(() => {
    if (!can) return;
    let on = true;
    reportImage(visit.photo, neighbour.name, stampLine(visit)).then((f) => on && setFile(f)).catch(() => {});
    return () => { on = false; };
  }, [can, neighbour.name, visit]);

  if (!can) return null;

  async function send() {
    setFailed(false);
    const text = shareText(neighbour, visit);
    const withPhoto = file && navigator.canShare?.({ files: [file] });
    try {
      await navigator.share(withPhoto ? { files: [file], text } : { text });
    } catch (e) {
      if (e?.name !== "AbortError") setFailed(true);
    }
  }

  return <button type="button" onClick={send} style={{ ...quiet, color: failed ? "#9A6A1A" : "#2D6B22", fontWeight: 600 }}>{failed ? "Couldn't send. Try again" : "Send it"}</button>;
}
