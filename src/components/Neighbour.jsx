/* The first mission and what grows from it: share where you are, go on a
   walk, bring back one rooted living thing. Then walk back to it. */

import { useState, useEffect, useRef, useCallback } from "react";
import JaneNote from "./JaneNote.jsx";
import { resizeImage, reportImage } from "../lib/photo.js";
import {
  loadNeighbour, saveVisit, forgetNeighbour, readHere, readStamp, conditionsLine, cautions,
  saveWalk, loadWalk, endWalk, stampLine, shareText, nextStep,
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
const kicker = { fontSize: 11.5, fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase", color: "#2D6B22" };
const field = {
  width: "100%", minWidth: 0, border: "1px solid #ECEAE1", borderRadius: 12, background: "#FAFAF4",
  padding: "12px 14px", fontSize: 16, color: "#1A1A14", outline: "none", display: "block",
};
const quiet = { border: "none", background: "transparent", color: "#8A8678", fontSize: 13, padding: "10px 6px", cursor: "pointer" };

function MainButton({ children, ...props }) {
  return (
    <button
      type="button"
      {...props}
      style={{
        width: "100%", border: "none", borderRadius: 999, color: "#fff", fontSize: 15.5, fontWeight: 600, padding: "15px 20px",
        cursor: props.disabled ? "default" : "pointer", opacity: props.disabled ? 0.45 : 1,
        background: "linear-gradient(135deg, #4E8A47, #2D6B22)", boxShadow: "0 6px 16px -4px rgba(45,107,34,0.5)",
      }}
    >
      {children}
    </button>
  );
}

/* Opens the camera / photo picker and hands back a downscaled photo. */
function PhotoButton({ onPhoto, children }) {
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
      setError("That photo wouldn't open. Try another one.");
    }
  }
  return (
    <>
      <input ref={input} type="file" accept="image/*,.heic,.heif" onChange={picked} style={{ display: "none" }} />
      <MainButton onClick={() => input.current?.click()}>{children}</MainButton>
      {error && <p role="alert" style={{ color: "#9A6A1A", fontSize: 13, margin: "10px 0 0", textAlign: "center" }}>{error}</p>}
    </>
  );
}

/* ─── The first mission: where are you? → go on a walk ──────────── */

const lead = { fontSize: 15.5, lineHeight: 1.6, color: "#4A483A", margin: "0 0 12px" };
const small = { fontSize: 12.5, lineHeight: 1.5, color: "#8A8678", margin: "14px 0 0", textAlign: "center" };

export function FirstMission({ onFiled }) {
  const [walk, setWalk] = useState(() => loadWalk());
  const [photo, setPhoto] = useState(null);

  if (!walk) return <AskLocation onAnswer={(here) => setWalk(saveWalk(here))} />;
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

  const conditions = conditionsLine(walk.here);
  return (
    <div className="bhumi-rise" style={{ ...card, padding: "26px 22px 24px" }}>
      <div style={kicker}>Your first mission</div>
      <h1 className="bhumi-display" style={{ fontSize: 32, lineHeight: 1.15, color: "#1C1710", margin: "10px 0 8px" }}>Go on a walk.</h1>
      {conditions && <div style={{ fontSize: 13, lineHeight: 1.5, color: "#8A8678", marginBottom: 14 }}>{conditions}</div>}
      {!walk.here && (
        <div style={{ fontSize: 13, lineHeight: 1.5, color: "#8A8678", marginBottom: 14 }}>
          Bhoomee couldn't get your location. The walk still counts.{" "}
          <button type="button" onClick={() => { endWalk(); setWalk(null); }} style={{ ...quiet, padding: 0, color: "#2D6B22", fontWeight: 600 }}>Try again</button>
        </div>
      )}
      <p style={lead}>Ten minutes is plenty. No route, no target, phone in your pocket.</p>
      <p style={{ ...lead, margin: 0 }}>
        Somewhere along the way, stop for one living thing that stays put: a tree, a hedge, moss on a wall. Bring back its photo.
      </p>
      {cautions(walk.here).map((c) => (
        <p key={c} style={{ background: "#FBEEDD", borderRadius: 10, padding: "10px 13px", fontSize: 13.5, lineHeight: 1.5, color: "#6B4A12", margin: "14px 0 0" }}>{c}</p>
      ))}
      <JaneNote>The oxygen in every breath you take came from something green. Go and walk among it.</JaneNote>
      <div style={{ marginTop: 20 }}>
        <PhotoButton onPhoto={setPhoto}>I've stopped. Take its photo</PhotoButton>
      </div>
      <p style={small}>Walk, wheel or wander. To the end of the street counts.</p>
    </div>
  );
}

function AskLocation({ onAnswer }) {
  const [asking, setAsking] = useState(false);
  function ask() {
    setAsking(true);
    readHere().then(onAnswer, () => onAnswer(null)); // refused: the walk goes ahead without it
  }
  return (
    <div className="bhumi-rise" style={{ ...card, padding: "26px 22px 24px" }}>
      <div style={kicker}>Before you start</div>
      <h1 className="bhumi-display" style={{ fontSize: 29, lineHeight: 1.2, color: "#1C1710", margin: "10px 0 14px" }}>Where on Earth are you?</h1>
      <p style={{ ...lead, margin: "0 0 20px" }}>
        Share your location and Bhoomee will read the light, the weather and the air around you. Then it has one thing for you to do.
      </p>
      <MainButton disabled={asking} onClick={ask}>{asking ? "Reading the ground under you…" : "Share my location"}</MainButton>
      <p style={small}>Your reports show the town, never the exact spot.</p>
    </div>
  );
}

/* ─── Filing a report (first visit, or a return) ────────────────── */

function Report({ photo, neighbour, askLocation = true, onFiled, onCancel }) {
  const returning = Boolean(neighbour);
  const [name, setName] = useState("");
  const [note, setNote] = useState("");
  const [stamp, setStamp] = useState(undefined); // undefined = still reading, null = couldn't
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
      setError("Your phone wouldn't save this. Check it isn't in Private Browsing and has space left, then try again.");
      return;
    }
    window.scrollTo(0, 0);
    onFiled();
  }

  const last = returning && neighbour.visits[neighbour.visits.length - 1];
  const ready = !saving && (returning || name.trim());

  return (
    <div className="bhumi-rise" style={card}>
      {last ? (
        <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1fr)", gap: 2 }}>
          <Shot src={last.photo} alt={`${neighbour.name} last time`} caption="Last time" />
          <Shot src={photo} alt={`${neighbour.name} now`} caption="Now" />
        </div>
      ) : (
        <img src={photo} alt="Your new neighbour" style={{ width: "100%", maxHeight: 340, objectFit: "cover", display: "block" }} />
      )}
      <div style={{ padding: "18px 20px 20px" }}>
        {!returning && (
          <label style={{ display: "block", marginBottom: 14 }}>
            <span style={{ display: "block", fontSize: 13.5, fontWeight: 600, color: "#1C1710", marginBottom: 6 }}>What will you call it?</span>
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} autoComplete="off" placeholder="Any name you'll remember" style={field} />
          </label>
        )}
        <label style={{ display: "block" }}>
          <span style={{ display: "block", fontSize: 13.5, fontWeight: 600, color: "#1C1710", marginBottom: 6 }}>
            {returning ? "What has changed?" : "What did you notice?"} <span style={{ fontWeight: 400, color: "#8A8678" }}>(optional)</span>
          </span>
          <textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={280} rows={2} style={{ ...field, resize: "none", lineHeight: 1.45 }} />
        </label>
        <p style={{ fontSize: 12.5, color: "#8A8678", margin: "12px 0 16px", lineHeight: 1.5 }}>
          {stamp === undefined ? "Reading where you are, to stamp your report…"
            : stamp ? `Stamp: ${[stamp.place, stamp.weather, stamp.air && `air ${stamp.air}`].filter(Boolean).join(" · ") || "date and time"}`
            : "No location, so the stamp will show the date and time only."}
        </p>
        <MainButton disabled={!ready} onClick={file}>{saving ? "Filing…" : "File my report"}</MainButton>
        {error && <p role="alert" style={{ color: "#9A6A1A", fontSize: 13, lineHeight: 1.5, margin: "12px 0 0" }}>{error}</p>}
        <div style={{ textAlign: "center", marginTop: 4 }}>
          <button type="button" onClick={onCancel} disabled={saving} style={quiet}>Take a different photo</button>
        </div>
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

/* ─── After the first mission: who you met, and one next step ───── */

export function NeighbourCard({ neighbour, onChange }) {
  const [photo, setPhoto] = useState(null);
  const { name, visits } = neighbour;
  const latest = visits[visits.length - 1];
  const next = nextStep(neighbour);

  if (photo) {
    return <Report photo={photo} neighbour={neighbour} onFiled={() => { setPhoto(null); onChange(); }} onCancel={() => setPhoto(null)} />;
  }

  async function startAgain() {
    const n = visits.length;
    if (!window.confirm(`This deletes ${name} and ${n === 1 ? "its photo" : `its ${n} photos`} from this phone. It can't be undone.`)) return;
    await forgetNeighbour().catch(() => {});
    onChange();
  }

  return (
    <div className="bhumi-rise" style={card}>
      <img src={latest.photo} alt={name} style={{ width: "100%", maxHeight: 300, objectFit: "cover", display: "block" }} />
      <div style={{ padding: "18px 20px 14px" }}>
        <div style={kicker}>{visits.length === 1 ? "From your first walk" : `${visits.length} visits`}</div>
        <h1 className="bhumi-display" style={{ fontSize: 25, lineHeight: 1.2, color: "#1C1710", margin: "6px 0 6px" }}>{name}</h1>
        <div style={{ fontSize: 12.5, color: "#8A8678", lineHeight: 1.5 }}>{stampLine(latest)}</div>
        {latest.note && <p style={{ fontSize: 14.5, color: "#4A483A", lineHeight: 1.55, margin: "10px 0 0" }}>{latest.note}</p>}

        {visits.length > 1 && (
          <div className="bhumi-no-scrollbar" style={{ display: "flex", gap: 8, overflowX: "auto", marginTop: 14 }}>
            {visits.map((v) => (
              <img key={v.at} src={v.photo} alt={`${name}, ${stampLine(v)}`} style={{ width: 62, height: 62, borderRadius: 10, objectFit: "cover", flexShrink: 0 }} />
            ))}
          </div>
        )}

        <ShareButton key={latest.at} neighbour={neighbour} visit={latest} />

        <div style={{ borderTop: "1px solid #F2F0E8", marginTop: 16, paddingTop: 16 }}>
          <div className="bhumi-display" style={{ fontSize: 17, color: "#1C1710", marginBottom: 6 }}>Next: walk back to {name}</div>
          <p style={{ fontSize: 14.5, lineHeight: 1.6, color: "#4A483A", margin: "0 0 14px" }}>{next.text}</p>
          <PhotoButton onPhoto={setPhoto}>I'm back. Take its photo</PhotoButton>
        </div>
        <div style={{ textAlign: "center", marginTop: 6 }}>
          <button type="button" onClick={startAgain} style={quiet}>Start again with another</button>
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
  const [error, setError] = useState("");
  const can = typeof navigator !== "undefined" && typeof navigator.share === "function";

  useEffect(() => {
    if (!can) return;
    let on = true;
    reportImage(visit.photo, neighbour.name, stampLine(visit)).then((f) => on && setFile(f)).catch(() => {});
    return () => { on = false; };
  }, [can, neighbour.name, visit]);

  if (!can) return null;

  async function send() {
    setError("");
    const text = shareText(neighbour, visit);
    const withPhoto = file && navigator.canShare?.({ files: [file] });
    try {
      await navigator.share(withPhoto ? { files: [file], text } : { text });
    } catch (e) {
      if (e?.name !== "AbortError") setError("Couldn't open sharing. Press and hold the photo to save it instead.");
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={send}
        style={{ width: "100%", marginTop: 16, border: "1px solid #C9DCC2", borderRadius: 999, background: "#EAF2E5", color: "#2D6B22", fontSize: 14.5, fontWeight: 600, padding: "13px 18px", cursor: "pointer" }}
      >
        Send the report to someone
      </button>
      {error && <p role="alert" style={{ color: "#9A6A1A", fontSize: 13, margin: "10px 0 0" }}>{error}</p>}
    </>
  );
}
