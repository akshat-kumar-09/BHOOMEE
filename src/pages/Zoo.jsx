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
import { canLook, whoIsThis, loadMeetings, saveMeeting, dropMeeting, formsMet, fullWho, nameIt, writeLetter, keepsake } from "../lib/zoo.js";
import { PULLS, WORDS, wordsFor } from "../data/words.js";
import { resizeImage } from "../lib/photo.js";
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
          used={meetings.filter((x) => x.at !== view.m.at && x.word?.id).map((x) => x.word.id)}
          onKeep={(got) => { const m = { ...view.m, ...got }; setView({ name: "meet", m }); keep(m); }}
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
        <Words meetings={meetings} onOpen={onOpen} />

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

// What you felt, in order, and the letter Mother makes out of it.
const LETTER = "bhoomee_zoo_letter";
function Words({ meetings, onOpen }) {
  const felt = meetings.filter((m) => m.who && (m.word || m.felt));
  const [letter, setLetter] = useState(() => { try { return localStorage.getItem(LETTER) || ""; } catch { return ""; } });
  const [state, setState] = useState("");
  if (!felt.length) return null;
  async function ask() {
    setState("busy");
    try {
      const l = await writeLetter(felt);
      setLetter(l);
      try { localStorage.setItem(LETTER, l); } catch { /* shown, just not kept */ }
      setState("");
    } catch (e) {
      console.error("[zoo] letter", e);
      setState("My letter didn't come through. Try again when you have signal.");
    }
  }
  return (
    <section>
      <h2>What we felt</h2>
      <ul className="zoo-felt">
        {felt.map((m) => (
          <li key={m.at}><button type="button" style={{ "--c": formOf(m.who.form).color }} onClick={() => onOpen(m)}><b>{m.word?.word || m.felt}</b><span>{m.who.name}</span></button></li>
        ))}
      </ul>
      {letter && <p className="zoo-letter">{letter}</p>}
      {canLook() && felt.length > 1 && (
        <div className="zoo-act">
          <button type="button" className="zoo-chip" disabled={state === "busy"} onClick={ask}>{state === "busy" ? "Writing to you…" : letter ? "Write to me again" : "Mother, write to me about today"}</button>
          {state && state !== "busy" && <p role="alert" className="zoo-small">{state}</p>}
        </div>
      )}
    </section>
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

/* ─── The meeting: one thing at a time ──────────────────────────────
   face  → who they are, in one line from Mother
   touch → something to do with your own body that joins you
   quiet → a minute of looking
   word  → Mother finds the word for what you felt
   kept  → the keepsake, and everything else if you want it            */

function Meet({ m, used, onShoot, onFamily, onKeep, onWrong, onDrop }) {
  const who = fullWho(m.who);
  const form = formOf(who.form);
  const [step, setStep] = useState(m.word || m.felt ? "kept" : "face");
  const screen = useRef(null);
  const top = () => { screen.current?.scrollTo(0, 0); window.scrollTo(0, 0); };
  const to = (s) => { setStep(s); top(); };
  const next = { face: "touch", touch: "quiet", quiet: "word", word: "kept" };
  const prev = { touch: "face", quiet: "touch", word: "quiet" };

  if (step === "kept") {
    return <Kept m={m} who={who} form={form} onShoot={onShoot} onFamily={onFamily} onWrong={onWrong} onDrop={onDrop} onWord={() => to("word")} />;
  }
  return (
    <div ref={screen} className={`zoo-now ${step}`} style={{ "--c": form.color }}>
      {m.photo ? <img className="zoo-behind" src={m.photo} alt={step === "face" ? who.name : ""} /> : <Mandala />}
      <button type="button" className="zoo-back" onClick={() => (prev[step] ? to(prev[step]) : onFamily())} aria-label="Back">‹</button>
      <div className="zoo-moment" key={step}>
        {step === "face" && (
          <>
            <h1>{who.name}</h1>
            <p className="big">{who.says}</p>
            <button type="button" className="zoo-go" onClick={() => to(next.face)}>Come closer</button>
          </>
        )}
        {step === "touch" && (
          <>
            <p className="huge">{who.bond || who.teach}</p>
            <button type="button" className="zoo-go" onClick={() => to(next.touch)}>I'm with them</button>
          </>
        )}
        {step === "quiet" && <Quiet watch={who.watch} onDone={() => to(next.quiet)} />}
        {step === "word" && <FindWord who={who} used={used} onTop={top} onKeep={(x) => { onKeep(x); to("kept"); }} />}
      </div>
    </div>
  );
}

/* One minute with the phone down. The reason you came. */
function Quiet({ watch, onDone }) {
  const [until, setUntil] = useState(0);
  const [left, setLeft] = useState(60);
  useEffect(() => {
    if (!until) return;
    const t = setInterval(() => {
      const s = Math.max(0, Math.ceil((until - Date.now()) / 1000)); // by the clock: a locked phone pauses timers
      setLeft(s);
      if (!s) { clearInterval(t); navigator.vibrate?.([120, 80, 120]); onDone(); }
    }, 250);
    return () => clearInterval(t);
  }, [until]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <>
      <div className="zoo-breath" aria-hidden="true"><i /><i /><span>{until ? left : ""}</span></div>
      <p className="huge">{until ? "Put me down. Just look." : "One minute. Only you two."}</p>
      <p className="big">{watch}</p>
      {!until && <button type="button" className="zoo-go" onClick={() => { setLeft(60); setUntil(Date.now() + 60000); }}>Begin</button>}
      <button type="button" className="zoo-quiet" onClick={onDone}>{until ? "I've seen them" : "We already had our minute"}</button>
    </>
  );
}

/* You say roughly what it did to you; Mother gives it its word. Any other
   word can be tried on, and you can always write your own. */
function FindWord({ who, used, onTop, onKeep }) {
  const [list, setList] = useState(null); // words, closest first
  const [word, setWord] = useState(null);
  const [line, setLine] = useState("");
  const [said, setSaid] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const [more, setMore] = useState(false);
  const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);

  useEffect(() => { onTop(); }, [word]); // eslint-disable-line react-hooks/exhaustive-deps

  const give = (words, first = words[0], why = "") => { setList(words); setWord(first); setLine(why); setMore(false); };

  async function tell(e) {
    e.preventDefault();
    document.activeElement?.blur();
    setBusy(true);
    setProblem("");
    try {
      const r = await nameIt(said.trim(), who);
      if (alive.current) give(wordsFor(r.word.pull[0], who.form, used), r.word, r.line);
    } catch (err) {
      console.error("[zoo] word", err);
      if (alive.current) setProblem("I couldn't hear you just now. Tap whichever is closest.");
    }
    if (alive.current) setBusy(false);
  }

  if (word) {
    const others = list.filter((x) => x.id !== word.id).slice(0, more ? WORDS.length : 9);
    return (
      <>
        <p className="big quiet">{line || "I think this is its name."}</p>
        <div className="zoo-named" key={word.word} aria-live="polite">
          <b>{word.word}</b>
          <p className="big">{word.means}</p>
          {word.lang && <small>{word.lang}</small>}
        </div>
        <button type="button" className="zoo-go" onClick={() => onKeep({ word, line, said: said.trim() })}>Yes. That's it.</button>
        <p className="zoo-or">Or try one on</p>
        <div className="zoo-cloud">
          {others.map((x, i) => <button key={x.id} type="button" style={{ animationDelay: `${Math.min(i, 12) * 0.05}s` }} onClick={() => { setWord(x); setLine(""); }}>{x.word}</button>)}
          {!more && <button type="button" className="more" onClick={() => setMore(true)}>More words</button>}
        </div>
        <button type="button" className="zoo-quiet" onClick={() => { setWord(null); setLine(""); }}>It was something else</button>
      </>
    );
  }
  return (
    <>
      <p className="huge">What did it do to you?</p>
      <p className="big">Don't look for the word. I'll find it.</p>
      <div className="zoo-pulls">
        {PULLS.map((p) => <button key={p.id} type="button" disabled={busy} onClick={() => give(wordsFor(p.id, who.form, used))}>{p.say}</button>)}
      </div>
      <form onSubmit={tell}>
        <textarea rows="2" value={said} maxLength={500} onChange={(e) => setSaid(e.target.value)} aria-label="Tell me in any words" placeholder="Or just tell me, in any messy words" />
        {said.trim() && (
          <div className="zoo-row">
            {canLook() && <button type="submit" className="zoo-chip" disabled={busy}>{busy ? "Listening…" : "Find my word"}</button>}
            <button type="button" className="zoo-chip" disabled={busy} onClick={() => onKeep({ word: { word: said.trim(), lang: "", means: "" }, line: "", said: "" })}>Keep it as I said it</button>
          </div>
        )}
        {problem && <p role="alert">{problem}</p>}
      </form>
    </>
  );
}

/* What you take home. The rest of what Mother knows is folded away. */
function Kept({ m, who, form, onShoot, onFamily, onWrong, onDrop, onWord }) {
  const word = m.word || { word: m.felt, means: "", lang: "" };
  const [card, setCard] = useState(null); // { file, url }
  const [open, setOpen] = useState(false);
  useEffect(() => {
    let url;
    let on = true;
    keepsake({ photo: m.photo, word, who, color: form.color }).then((file) => {
      if (!on) return;
      url = URL.createObjectURL(file);
      setCard({ file, url });
    }, (e) => console.error("[zoo] keepsake", e));
    return () => { on = false; if (url) URL.revokeObjectURL(url); };
  }, [m.at, word.word, form.color]); // eslint-disable-line react-hooks/exhaustive-deps
  const canSend = Boolean(card && navigator.canShare?.({ files: [card.file] }));

  return (
    <article className="zoo-kept" style={{ "--c": form.color }}>
      <button type="button" className="zoo-back" onClick={onFamily} aria-label="Back to the family">‹</button>
      <div className="zoo-body">
        <div className="zoo-keepsake">
          {card ? <img src={card.url} alt={`${who.name}. ${word.word}: ${word.means}`} /> : <h1>{word.word}</h1>}
        </div>
        {m.line && <p className="zoo-line">{m.line}</p>}
        <div className="zoo-act">
          <button type="button" className="zoo-go" onClick={onShoot}>I've met someone else</button>
          <div className="zoo-row">
            <button type="button" className="zoo-chip" onClick={onFamily}>See my family</button>
            {canSend && <button type="button" className="zoo-chip" onClick={() => navigator.share({ files: [card.file] }).catch(() => {})}>Send it</button>}
            <button type="button" className="zoo-chip" onClick={onWord}>Change the word</button>
          </div>
          {card && !canSend && <p className="zoo-small">Press and hold the picture to save it.</p>}
          <button type="button" className="zoo-quiet" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? "That's enough for now" : "Know them more"}</button>
        </div>
      </div>
      {open && <Deep who={who} form={form} onWrong={onWrong} onDrop={onDrop} />}
    </article>
  );
}

function Deep({ who, form, onWrong, onDrop }) {
  const text = TEXTS[who.text];
  const kin = KIN[who.group];
  const [el, setEl] = useState(ELEMENTS.find((e) => who.from[e.id])?.id || "earth");
  const element = ELEMENTS.find((e) => e.id === el);
  const called = form.id === "vishnumaya" || form.id === "chetana"; // these two lines of the hymn have no "rūpeṇa"
  return (
    <>
      <Rise className="zoo-form">
        <Mandala />
        <p lang="sa" className="deva">या देवी सर्वभूतेषु<br />{form.deva}</p>
        <p lang="sa-Latn" className="roman">yā devī sarvabhūteṣu {called ? form.word : `${form.word}-rūpeṇa saṃsthitā`}</p>
        <h2>{called ? `The Mother in all beings, called ${form.meaning}` : `The Mother who lives in all beings as ${form.meaning}`}</h2>
        <p className="teach">{who.teach}</p>
      </Rise>

      <div className="zoo-body">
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
          <div className="zoo-row">
            <button type="button" className="zoo-chip" onClick={onWrong}>That's not them</button>
            <button type="button" className="zoo-chip" onClick={onDrop}>Remove this meeting</button>
          </div>
          {!who.id && <p className="zoo-small">Claude wrote this one from your photo. Check the animal's sign if something looks off.</p>}
        </div>
      </div>
    </>
  );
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
