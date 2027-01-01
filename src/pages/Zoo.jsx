/* The zoo mission. Go up to an animal, photograph them, send it to
   Mother Bhoomee, and she introduces you: which side of her they are,
   how she made them, and how long ago you were one family.

   family  → the hill, and everyone met so far
   looking → the photo is with Mother
   meet    → the introduction
   who     → she couldn't see or there's no signal: you choose          */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Hill, Roots, Mandala, Threads } from "../components/ZooArt.jsx";
import { ANIMALS, ELEMENTS, FORMS, KIN, TEXTS, formOf } from "../data/zoo.js";
import { canLook, whoIsThis, loadMeetings, saveMeeting, dropMeeting, formsMet } from "../lib/zoo.js";
import { resizeImage, reportImage } from "../lib/photo.js";
import "../styles/zoo.css";

export default function Zoo({ onBack }) {
  const [view, setView] = useState({ name: "family" });
  const [meetings, setMeetings] = useState([]);
  const [trouble, setTrouble] = useState("");
  const input = useRef(null);
  const turn = useRef(0); // ignores an answer that arrives after you've moved on

  const reload = useCallback(() => loadMeetings().then(setMeetings, () => {}), []);
  useEffect(() => { reload(); return () => { turn.current++; }; }, [reload]);

  const go = useCallback((next) => { turn.current++; setView(next); window.scrollTo(0, 0); }, []);

  // Keep what we can on the phone. The meeting still shows if it won't store.
  const keep = useCallback(async (m) => {
    setMeetings((all) => [...all.filter((x) => x.at !== m.at), m].sort((a, b) => a.at - b.at));
    try { await saveMeeting(m); setTrouble(""); } catch { setTrouble("Your phone wouldn't save this one, so it will be gone when you close Bhoomee."); }
  }, []);

  const look = useCallback(async (m) => {
    if (!canLook()) return go({ name: "who", m, why: "I can't see photos right now. Who is it?" });
    go({ name: "looking", m });
    const mine = turn.current;
    try {
      const who = await whoIsThis(m.photo);
      if (turn.current !== mine) return;
      if (!who.animal) return go({ name: "who", m, why: who.say });
      const met = { ...m, who };
      go({ name: "meet", m: met });
      keep(met);
    } catch (e) {
      console.error("[zoo]", e);
      if (turn.current === mine) go({ name: "who", m, why: "Your photo didn't reach me. Who is it?" });
    }
  }, [go, keep]);

  async function picked(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const { dataUrl } = await resizeImage(file, 1100, 0.8);
      look({ at: Date.now(), photo: dataUrl, who: null, felt: "" });
    } catch {
      setTrouble("That photo wouldn't open. Try another.");
    }
  }
  const shoot = () => input.current?.click();
  const choose = (m, animal) => { const met = { ...m, who: { ...animal, seen: "" } }; go({ name: "meet", m: met }); keep(met); };
  const fresh = () => ({ at: Date.now(), photo: null, who: null, felt: "" });

  return (
    <div className="zoo">
      <input ref={input} type="file" accept="image/*,.heic,.heif" onChange={picked} hidden />
      {trouble && <p role="alert" className="zoo-trouble">{trouble}</p>}

      {view.name === "family" && (
        <Family
          meetings={meetings} onBack={onBack} onShoot={shoot}
          onOpen={(m) => (m.who ? go({ name: "meet", m }) : look(m))}
          onPick={() => go({ name: "who", m: fresh(), why: "Who are you standing with?" })}
        />
      )}
      {view.name === "looking" && <Looking photo={view.m.photo} onStop={() => go({ name: "who", m: view.m, why: "Who is it?" })} />}
      {view.name === "who" && (
        <Who
          {...view} onChoose={(a) => choose(view.m, a)} onShoot={shoot} onBack={() => go({ name: "family" })}
          onAgain={view.m.photo && canLook() ? () => look(view.m) : null}
          onLater={view.m.photo ? () => { keep(view.m); go({ name: "family" }); } : null}
        />
      )}
      {view.name === "meet" && (
        <Meet
          key={view.m.at} m={view.m} onShoot={shoot} onFamily={() => go({ name: "family" })}
          onFelt={(felt) => { const m = { ...view.m, felt }; setView({ name: "meet", m }); keep(m); }}
          onWrong={() => go({ name: "who", m: view.m, why: "Who is it really?" })}
          onDrop={async () => { await dropMeeting(view.m.at).catch(() => {}); await reload(); go({ name: "family" }); }}
        />
      )}
    </div>
  );
}

/* ─── The hill, and everyone you've met ─────────────────────────── */

function Family({ meetings, onBack, onShoot, onOpen, onPick }) {
  const met = useMemo(() => formsMet(meetings), [meetings]);
  const count = Object.keys(met).length;
  return (
    <>
      <header className="zoo-hero">
        <Hill />
        <button type="button" className="zoo-back" onClick={onBack} aria-label="Back to Home">‹</button>
        <h1>Go to the zoo.</h1>
        <p>Everyone there is me, wearing another face.</p>
      </header>

      <div className="zoo-body">
        <div className="zoo-act">
          <button type="button" className="zoo-go" onClick={onShoot}>I've met someone</button>
          <button type="button" className="zoo-quiet" onClick={onPick}>Without a photo</button>
        </div>

        {meetings.length > 0 && (
          <section>
            <h2>Your family so far</h2>
            <Constellation meetings={meetings} onOpen={onOpen} />
          </section>
        )}

        <section>
          <h2>{count === FORMS.length ? "You have met all of me" : "My 21 faces"}</h2>
          <p className="zoo-lead">
            An old hymn, the Devi Mahatmya, bows to the Mother who lives in all beings, and names 21 ways she shows herself.
            {count ? ` You've met ${count}.` : " Each animal shows you one."}
          </p>
          <ol className="zoo-hymn">
            {FORMS.map((f) => {
              const m = met[f.id];
              return (
                <li key={f.id} className={m ? "met" : ""} style={{ "--c": f.color }}>
                  <button type="button" disabled={!m} onClick={() => onOpen(m)}>
                    <Face m={m} />
                    <span><b>{f.meaning}</b><i lang="sa-Latn">{f.word}</i></span>
                    {m && <em>{m.who.name}</em>}
                  </button>
                </li>
              );
            })}
          </ol>
        </section>
        <p className="zoo-small">Each photo goes to Claude once so that Mother can see it. Your meetings are kept only on this phone.</p>
      </div>
    </>
  );
}

function Face({ m }) {
  if (m?.photo) return <img src={m.photo} alt="" />;
  return <span className="zoo-seed" />;
}

// Photos on a slow spiral, each tied to Mother in the middle.
function Constellation({ meetings, onOpen }) {
  const spots = meetings.slice(-18).map((m, i) => {
    const a = i * 2.39996 - 1.2;
    const r = Math.min(41, 29 + i * 0.9 + (i % 2) * 7);
    return { m, x: 50 + Math.cos(a) * r, y: 50 + Math.sin(a) * r };
  });
  const size = meetings.length > 9 ? 13 : 18;
  return (
    <div className="zoo-sky">
      <svg viewBox="0 0 100 100" aria-hidden="true">
        {spots.map(({ m, x, y }, i) => (
          <path key={m.at} pathLength="1" style={{ animationDelay: `${i * 0.12}s` }} stroke={m.who ? formOf(m.who.form).color : "#A8A496"} d={`M50 50Q${(50 + x) / 2 + (y - 50) / 5} ${(50 + y) / 2 - (x - 50) / 5} ${x} ${y}`} />
        ))}
      </svg>
      <span className="zoo-mother" />
      {spots.map(({ m, x, y }, i) => (
        <button
          key={m.at} type="button" onClick={() => onOpen(m)} aria-label={m.who ? m.who.name : "Still waiting. Ask Mother again"}
          style={{ left: `${x}%`, top: `${y}%`, width: `${size}%`, "--c": m.who ? formOf(m.who.form).color : "#A8A496", animationDelay: `${0.3 + i * 0.12}s` }}
        >
          <Face m={m} />
          {!m.who && <b>?</b>}
        </button>
      ))}
    </div>
  );
}

/* ─── Mother looks at the photo ─────────────────────────────────── */

const LOOKING = ["Let me look.", "I know this face.", "I remember making them.", "Breathe. I'm nearly there."];

function Looking({ photo, onStop }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setN((x) => Math.min(x + 1, LOOKING.length - 1)), 3200);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="zoo-looking">
      <div className="zoo-womb"><Roots /><img src={photo} alt="Your photo" /></div>
      <p key={n} role="status">{LOOKING[n]}</p>
      <button type="button" className="zoo-quiet" onClick={onStop}>I'll tell you who it is</button>
    </div>
  );
}

/* ─── You say who it is ─────────────────────────────────────────── */

function Who({ m, why, onChoose, onShoot, onBack, onAgain, onLater }) {
  const [q, setQ] = useState("");
  const words = q.trim().toLowerCase();
  const list = ANIMALS.filter((a) => a.name.toLowerCase().includes(words)).sort((a, b) => a.name.localeCompare(b.name));
  return (
    <div className="zoo-body zoo-who">
      <button type="button" className="zoo-back" onClick={onBack} aria-label="Back to the family">‹</button>
      {m.photo && <img className="zoo-thumb" src={m.photo} alt="Your photo" />}
      <h1>{why}</h1>
      <div className="zoo-row">
        {onAgain && <button type="button" className="zoo-chip" onClick={onAgain}>Ask me again</button>}
        <button type="button" className="zoo-chip" onClick={onShoot}>{m.photo ? "New photo" : "Take a photo"}</button>
        {onLater && <button type="button" className="zoo-chip" onClick={onLater}>Keep it for later</button>}
      </div>
      <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find a name" aria-label="Find a name" autoComplete="off" />
      <ul>
        {list.map((a) => (
          <li key={a.id}><button type="button" style={{ "--c": formOf(a.form).color }} onClick={() => onChoose(a)}><span className="zoo-seed" />{a.name}</button></li>
        ))}
      </ul>
      {!list.length && <p className="zoo-lead">I haven't written about them yet. {m.photo ? "Keep the photo for later, and ask me when you have signal." : "Take a photo and I'll look."}</p>}
      <p className="zoo-small">These animals have lived at Edinburgh Zoo. Some may be resting, or may have moved.</p>
    </div>
  );
}

/* ─── The introduction ──────────────────────────────────────────── */

function Meet({ m, onShoot, onFamily, onFelt, onWrong, onDrop }) {
  const { who, photo } = m;
  const form = formOf(who.form);
  const text = TEXTS[who.text];
  const kin = KIN[who.group];
  const [el, setEl] = useState(ELEMENTS.find((e) => who.from[e.id])?.id || "earth");
  const element = ELEMENTS.find((e) => e.id === el);
  const called = form.id === "vishnumaya" || form.id === "chetana"; // these two lines of the hymn have no "rūpeṇa"

  return (
    <article className="zoo-meet" style={{ "--c": form.color }}>
      <header className={photo ? "zoo-face" : "zoo-face bare"}>
        {photo ? <img src={photo} alt={who.name} /> : <Mandala />}
        <button type="button" className="zoo-back" onClick={onFamily} aria-label="Back to the family">‹</button>
        <div><h1>{who.name}</h1><i>{who.latin}</i></div>
      </header>

      <div className="zoo-body">
        <Rise className="zoo-says">
          {who.seen && <p>{who.seen}</p>}
          <blockquote>{who.says}</blockquote>
        </Rise>
      </div>

      <Rise className="zoo-form">
        <Mandala />
        <p lang="sa" className="deva">या देवी सर्वभूतेषु<br />{form.deva}</p>
        <p lang="sa-Latn" className="roman">yā devī sarvabhūteṣu {called ? form.word : `${form.word}-rūpeṇa saṃsthitā`}</p>
        <h2>{called ? `The Mother in all beings, called ${form.meaning}` : `The Mother who lives in all beings as ${form.meaning}`}</h2>
        <p className="teach">{who.teach}</p>
      </Rise>

      <div className="zoo-body">
        {who.watch && <Quiet watch={who.watch} felt={m.felt} onFelt={onFelt} />}

        {who.made.length > 0 && (
          <section>
            <h2>How I made them</h2>
            <ol className="zoo-vine">
              {who.made.map(([when, what], i) => <Rise as="li" key={i}><b>{when}</b>{what}</Rise>)}
            </ol>
          </section>
        )}

        <section>
          <h2>What I made them from</h2>
          <Rise className="zoo-flower">
            {ELEMENTS.map((e, i) => (
              <button
                key={e.id} type="button" aria-pressed={el === e.id} onClick={() => setEl(e.id)}
                style={{ "--a": `${i * 72}deg`, "--e": e.color, "--d": `${0.15 + i * 0.14}s` }}
              ><span>{e.name}</span></button>
            ))}
            <i />
          </Rise>
          <p key={el} className="zoo-element" aria-live="polite" style={{ "--e": element.color }}>
            <b lang="sa-Latn">{element.word}</b>{who.from[el] || "This part I'm keeping to myself."}
          </p>
          <p className="zoo-lead center">The same five are in you.</p>
        </section>

        {kin && (
          <section>
            <h2>You are family</h2>
            <Rise className="zoo-kin">
              <div><b>You</b><b style={{ color: form.color }}>{who.name}</b></div>
              <Threads color={form.color} />
              <p>About <strong>{kin} million years ago</strong> you had the same mother.</p>
            </Rise>
          </section>
        )}

        <Rise className="zoo-text">
          <p lang="sa" className="deva">{text.deva}</p>
          <p className="meaning">{text.meaning}</p>
          <p className="zoo-small">{text.source}, in our own words</p>
        </Rise>

        {who.wild && <section><h2>In the wild</h2><p className="zoo-lead">{who.wild}</p></section>}

        <div className="zoo-act">
          <button type="button" className="zoo-go" onClick={onShoot}>I've met someone else</button>
          <div className="zoo-row">
            <button type="button" className="zoo-chip" onClick={onFamily}>See my family</button>
            <Send m={m} form={form} />
            <button type="button" className="zoo-chip" onClick={onWrong}>That's not them</button>
          </div>
          <button type="button" className="zoo-quiet" onClick={onDrop}>Remove this meeting</button>
          {!who.id && <p className="zoo-small">Claude wrote this one from your photo. Check the animal's sign if something looks off.</p>}
        </div>
      </div>
    </article>
  );
}

/* One minute with the phone down. The reason you came. */
function Quiet({ watch, felt, onFelt }) {
  const [until, setUntil] = useState(0);
  const [left, setLeft] = useState(60);
  const [done, setDone] = useState(Boolean(felt));
  const [note, setNote] = useState(felt || "");
  useEffect(() => {
    if (!until) return;
    const t = setInterval(() => {
      const s = Math.max(0, Math.ceil((until - Date.now()) / 1000)); // by the clock: a locked phone pauses timers
      setLeft(s);
      if (!s) { clearInterval(t); setUntil(0); setDone(true); navigator.vibrate?.([120, 80, 120]); }
    }, 250);
    return () => clearInterval(t);
  }, [until]);

  return (
    <Rise className={`zoo-still ${until ? "on" : ""}`}>
      <div className="zoo-breath" aria-hidden="true"><i /><i /><span>{until ? left : done ? "✓" : ""}</span></div>
      {done ? (
        <form onSubmit={(e) => { e.preventDefault(); onFelt(note.trim()); document.activeElement?.blur(); }}>
          <h2>What did you feel?</h2>
          <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} autoComplete="off" aria-label="What did you feel?" placeholder="One word is enough" />
          <button type="submit" className="zoo-chip" disabled={!note.trim() || note.trim() === felt}>{felt && note.trim() === felt ? "Kept" : "Keep it"}</button>
        </form>
      ) : (
        <>
          <h2>{until ? "Put me down. Just look." : "One minute, just the two of you"}</h2>
          <p>{watch}</p>
          {!until && <button type="button" className="zoo-chip" onClick={() => { setLeft(60); setUntil(Date.now() + 60000); }}>Begin</button>}
        </>
      )}
    </Rise>
  );
}

// The picture is made before the tap: iOS only opens sharing straight from one.
function Send({ m, form }) {
  const [file, setFile] = useState(null);
  const can = typeof navigator.share === "function";
  const line = `The Mother in all beings, as ${form.meaning} · Bh∞mee`;
  useEffect(() => {
    if (!can || !m.photo) return;
    let on = true;
    reportImage(m.photo, m.who.name, line).then((f) => on && setFile(f), () => {});
    return () => { on = false; };
  }, [can, m.photo, m.who.name, line]);
  if (!can) return null;
  const send = () => navigator.share(file && navigator.canShare?.({ files: [file] }) ? { files: [file] } : { text: `${m.who.name}. ${line}` }).catch(() => {});
  return <button type="button" className="zoo-chip" onClick={send}>Send it</button>;
}

// Comes alive when it scrolls into view.
function Rise({ as: Tag = "div", className = "", children, ...rest }) {
  const ref = useRef(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    if (typeof IntersectionObserver !== "function") { setSeen(true); return; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect(); } }, { rootMargin: "0px 0px -12% 0px" });
    io.observe(ref.current);
    return () => io.disconnect();
  }, []);
  return <Tag ref={ref} className={`zoo-rise ${seen ? "in" : ""} ${className}`} {...rest}>{children}</Tag>;
}
