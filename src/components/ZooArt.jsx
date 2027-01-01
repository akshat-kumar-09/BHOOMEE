/* Everything drawn for the zoo mission. Plain SVG; motion is in zoo.css. */
import { ELEMENTS } from "../data/zoo.js";

export function Penguin({ delay = 0, size = 40 }) {
  return (
    <svg className="zoo-penguin" style={{ animationDelay: `${delay}s` }} width={size * 0.7} height={size} viewBox="0 0 42 60" aria-hidden="true">
      <path d="M12 56h9M22 56h9" stroke="#E08A2E" strokeWidth="5" strokeLinecap="round" />
      <path d="M21 3c7 0 10 5 10 11 5 7 7 15 7 23 0 12-7 18-17 18S4 49 4 37c0-8 2-16 7-23C11 8 14 3 21 3Z" fill="#23221D" />
      <path d="M22 20c7 2 10 10 10 18 0 10-5 15-11 15s-11-5-11-15c0-8 4-17 12-18Z" fill="#FBF6EA" />
      <path d="M30 11l9 3-9 3Z" fill="#E08A2E" />
      <path d="M17 6c4-2 8-1 10 1" stroke="#FBF6EA" strokeWidth="2.6" strokeLinecap="round" fill="none" />
      <circle cx="25" cy="11.5" r="1.7" fill="#FBF6EA" />
      <path className="zoo-flipper" d="M7 22C1 29 0 37 3 43c4-4 6-12 7-19Z" fill="#23221D" />
    </svg>
  );
}

// Corstorphine Hill, where the zoo stands, with the sun coming up as Mother.
export function Hill() {
  return (
    <div className="zoo-scene" aria-hidden="true">
      <div className="zoo-sun"><i /><i /><i /></div>
      <svg className="zoo-birds" viewBox="0 0 120 40">
        {[[8, 20], [30, 9], [52, 24]].map(([x, y]) => (
          <path key={x} d={`M${x} ${y}q6-8 11 0q5-8 11 0`} fill="none" stroke="#4A3A2A" strokeWidth="2" strokeLinecap="round" />
        ))}
      </svg>
      <svg className="zoo-hills" viewBox="0 0 400 190" preserveAspectRatio="none">
        <path d="M0 92C70 40 130 52 200 78s130-50 200-18v130H0Z" fill="#9DB08A" />
        <path d="M0 126c60-34 150-30 220-6s120-22 180-10v80H0Z" fill="#5F7F55" />
      </svg>
      <svg className="zoo-trees" viewBox="0 0 400 90" preserveAspectRatio="xMidYMax slice">
        {[[26, 1], [52, 0.72], [300, 0.8], [338, 1.15], [376, 0.9]].map(([x, s], i) => (
          <g key={x} transform={`translate(${x} 84) scale(${s})`}>
            <g className="zoo-tree" style={{ animationDelay: `${i * -1.3}s` }}>
              <path d="M0 0v-30" stroke="#4B3524" strokeWidth="4" strokeLinecap="round" />
              <path d="M0-74c9 10 8 16 15 24 6 9 3 20-15 20s-21-11-15-20c7-8 6-14 15-24Z" fill={i % 2 ? "#2F5A35" : "#3C6A3C"} />
            </g>
          </g>
        ))}
      </svg>
      <svg className="zoo-ground" viewBox="0 0 400 70" preserveAspectRatio="none"><path d="M0 16C90-4 190 22 270 12s90-10 130-2v60H0Z" fill="#2F5233" /></svg>
      <div className="zoo-parade">{[44, 40, 46, 28, 42].map((s, i) => <Penguin key={i} size={s} delay={i * -0.31} />)}</div>
    </div>
  );
}

// Roots reaching out of the photo while Mother looks.
export function Roots() {
  const arms = Array.from({ length: 12 }, (_, i) => i * 30);
  return (
    <svg className="zoo-roots" viewBox="-200 -200 400 400" aria-hidden="true">
      {arms.map((a, i) => (
        <g key={a} transform={`rotate(${a})`}>
          <path pathLength="1" style={{ animationDelay: `${i * 0.13}s` }} d="M0-92C10-112-12-126 2-146S-8-176 4-196" />
          <path pathLength="1" style={{ animationDelay: `${0.6 + i * 0.13}s` }} d="M0-128C14-136 20-148 30-160" />
        </g>
      ))}
      <g className="zoo-orbit">{ELEMENTS.map((e, i) => <circle key={e.id} r="9" cx="0" cy="-118" fill={["#C98B5C", "#7DB6DD", "#F08A55", "#A9D3C6", "#B7A6E0"][i]} transform={`rotate(${i * 72})`} />)}</g>
    </svg>
  );
}

export function Mandala() {
  return (
    <svg className="zoo-mandala" viewBox="-100 -100 200 200" aria-hidden="true">
      {[[16, 92, 15], [12, 66, 13], [8, 40, 11]].map(([n, r, w], ring) => (
        <g key={r} className={ring % 2 ? "back" : ""}>
          {Array.from({ length: n }, (_, i) => (
            <path key={i} transform={`rotate(${(i * 360) / n})`} d={`M0 ${-r * 0.35}C${w} ${-r * 0.6} ${w} ${-r * 0.82} 0 ${-r}C${-w} ${-r * 0.82} ${-w} ${-r * 0.6} 0 ${-r * 0.35}Z`} />
          ))}
        </g>
      ))}
      <circle r="7" />
    </svg>
  );
}

// Two lines of life, yours and theirs, running back to one mother.
export function Threads({ color }) {
  return (
    <svg className="zoo-threads" viewBox="0 0 320 190" aria-hidden="true">
      <path pathLength="1" d="M52 24C52 96 160 84 160 160" stroke="#1C1710" />
      <path pathLength="1" d="M268 24C268 96 160 84 160 160" stroke={color} />
      <circle className="end" cx="160" cy="164" r="13" fill="#E5A15B" />
      <circle className="halo" cx="160" cy="164" r="13" fill="none" stroke="#E5A15B" strokeWidth="2" />
    </svg>
  );
}
