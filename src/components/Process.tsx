import type { CSSProperties, ReactNode } from "react";
import { processContent } from "../content/process.ts";
import type { StepArt } from "../content/types";

/*
 * How admission works, as four bars of one staff. Each step's card opens with a plate: a small ink
 * drawing above a five-line bass staff, with the step's note in its bar (G2, B2, D3, G3, the G major
 * arpeggio that opens the Cello Suite prelude on the hero staves). A slur runs from note to note
 * and draws itself as the steps scroll into view (process.css). In a row of four the plates sit
 * edge to edge, so the staff and the slur carry on from card to card; stacked, each plate shows its
 * own bar. Every plate is aria-hidden: the list, its headings and its text carry the steps.
 *
 * Plate geometry, in viewBox units (240 by 160, the 3 to 2 of the Writing covers). The slurs
 * are worked out once along the whole row, and each plate draws the ones that cross it, shifted by
 * its bar, so the line meets itself across the gaps. PITCH is the bar's width plus the 24px grid
 * gap, close enough at every width where the cards share a row.
 */
const W = 240;
const H = 160;
const PITCH = W + 24;
const STAFF_TOP = 104; // A3
const F_LINE = 112; // F3, where the bass clef sits
const STAFF_BOTTOM = 136; // G2
const STAFF_D = [104, 112, 120, 128, 136].map((y) => `M0 ${y} H${W}`).join(" ");
const NOTE_X = 64;
const NOTE_Y = [136, 128, 120, 108]; // G2 on the bottom line, B2, D3, G3 in the top space
const BARS = NOTE_Y.length;

type Pt = [number, number];
type Cubic = [Pt, Pt, Pt, Pt];

const at = ([a, c1, c2, b]: Cubic, t: number): Pt => {
  const u = 1 - t;
  const k0 = u * u * u;
  const k1 = 3 * u * u * t;
  const k2 = 3 * u * t * t;
  const k3 = t * t * t;
  return [k0 * a[0] + k1 * c1[0] + k2 * c2[0] + k3 * b[0], k0 * a[1] + k1 * c1[1] + k2 * c2[1] + k3 * b[1]];
};
const round = (n: number) => Math.round(n * 1000) / 1000;

/** Splits a cubic at t (de Casteljau). */
function split(c: Cubic, t: number): [Cubic, Cubic] {
  const lerp = (p: Pt, q: Pt): Pt => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  const [a, c1, c2, b] = c;
  const ab = lerp(a, c1);
  const bc = lerp(c1, c2);
  const cd = lerp(c2, b);
  const abc = lerp(ab, bc);
  const bcd = lerp(bc, cd);
  const m = lerp(abc, bcd);
  return [
    [a, ab, abc, m],
    [m, bcd, cd, b],
  ];
}
/** The t where a cubic that runs left to right crosses x. */
function tAtX(c: Cubic, x: number) {
  let lo = 0;
  let hi = 1;
  for (let n = 0; n < 40; n++) {
    const mid = (lo + hi) / 2;
    if (at(c, mid)[0] < x) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}
function arcLength(c: Cubic) {
  let len = 0;
  let prev = c[0];
  for (let s = 1; s <= 96; s++) {
    const p = at(c, s / 96);
    len += Math.hypot(p[0] - prev[0], p[1] - prev[1]);
    prev = p;
  }
  return len;
}
const pathOf = (c: Cubic, dx: number) => {
  const [a, c1, c2, b] = c.map(([x, y]) => `${round(x - dx)} ${round(y)}`);
  return `M${a} C${c1} ${c2} ${b}`;
};

/*
 * One slur from each note to the next, leaving and landing just above the heads. It is cut at the
 * plate edges into the piece that leaves its bar and the piece that lands in the next, each in its
 * own plate's coordinates, so nothing is drawn past a plate.
 *
 * When each piece draws, as percentages of a view timeline's cover range (process.css). In the
 * row, one timeline on the list: the slurs draw one after another, left to right, each piece in
 * the part of its slur's window that its length takes (the stretch over the gap is not drawn).
 * Stacked, each plate's own timeline: the piece coming in, then the piece going out, in
 * proportion to their lengths.
 */
const ROW: [number, number] = [8, 36];
const PLATE: [number, number] = [10, 40];
type Piece = { d: string; len: number; row: [number, number] };
const outPieces: Piece[] = [];
const inPieces: Piece[] = [];
NOTE_Y.slice(1).forEach((y1, k) => {
  const y0 = NOTE_Y.at(k) ?? y1;
  const a: Pt = [k * PITCH + NOTE_X + 3, y0 - 6];
  const b: Pt = [(k + 1) * PITCH + NOTE_X - 3, y1 - 6];
  const c: Cubic = [a, [a[0] + 70, a[1] - 36], [b[0] - 70, b[1] - 36], b];
  const [leave] = split(c, tAtX(c, k * PITCH + W));
  const [, land] = split(c, tAtX(c, (k + 1) * PITCH));
  const total = arcLength(c);
  const win = (ROW[1] - ROW[0]) / (NOTE_Y.length - 1);
  const r0 = ROW[0] + k * win;
  const leaveLen = arcLength(leave);
  const landLen = arcLength(land);
  outPieces.push({ d: pathOf(leave, k * PITCH), len: leaveLen, row: [r0, r0 + (win * leaveLen) / total] });
  inPieces.push({ d: pathOf(land, (k + 1) * PITCH), len: landLen, row: [r0 + (win * (total - landLen)) / total, r0 + win] });
});

/** The slur pieces in plate i, with the custom properties for their draw. */
function platePieces(i: number) {
  const pieces = [i > 0 ? inPieces.at(i - 1) : undefined, outPieces.at(i)];
  const len = pieces.reduce((m, p) => m + (p?.len ?? 0), 0) || 1;
  let start = PLATE[0];
  const out: { key: string; d: string; style: CSSProperties }[] = [];
  pieces.forEach((p, n) => {
    if (!p) return;
    const end = start + ((PLATE[1] - PLATE[0]) * p.len) / len;
    out.push({
      key: n === 0 ? "in" : "out",
      d: p.d,
      style: {
        "--plate-start": round(start),
        "--plate-end": round(end),
        "--row-start": round(p.row[0]),
        "--row-end": round(p.row[1]),
      } as CSSProperties,
    });
    start = end;
  });
  return out;
}

// Bass clef, from src/lib/strings.ts, in staff spaces with its origin on the F line.
const CLEF_D =
  "M0.08 -0.05 C0.12 -0.72 0.68 -1.12 1.28 -1.1 C1.98 -1.08 2.4 -0.58 2.4 0.08 C2.4 1.2 1.42 2.08 0.1 2.78 L0.03 2.64 C1.12 1.98 1.7 1.08 1.7 0.1 C1.7 -0.52 1.5 -0.94 1.08 -0.94 C0.74 -0.94 0.52 -0.76 0.48 -0.42 Z" +
  "M0.82 0 A0.37 0.37 0 1 1 0.08 0 A0.37 0.37 0 1 1 0.82 0 Z" +
  "M2.98 -0.5 A0.15 0.15 0 1 1 2.68 -0.5 A0.15 0.15 0 1 1 2.98 -0.5 Z" +
  "M2.98 0.5 A0.15 0.15 0 1 1 2.68 0.5 A0.15 0.15 0 1 1 2.98 0.5 Z";
// A whole note: an open oval with its hole set at an angle, as engraved.
const WHOLE_D =
  "M-6.6 0 A6.6 4.4 0 1 0 6.6 0 A6.6 4.4 0 1 0 -6.6 0 Z M2.12 3.03 A3.7 2.3 55 1 0 -2.12 -3.03 A3.7 2.3 55 1 0 2.12 3.03 Z";

/* The drawings. Ink line at 1.5 units, the accent only where the thing is red in life. */

function FormArt() {
  return (
    <g className="pa-line">
      <path d="M78 16 H128 L142 30 V90 H78 Z" className="pa-fill" />
      <path d="M128 16 V30 H142" />
      <path d="M88 30 H116" className="pa-bold" />
      <path d="M88 44 H132 M88 56 H132 M88 68 H120" className="pa-soft" />
      <rect x="88" y="76" width="8" height="8" rx="1.5" />
      <path d="M89.5 80 L92.5 83 L98.5 74.5" />
      <path d="M190 10 C174 12 156 28 148 58 C160 48 180 32 190 10 Z" className="pa-fill" />
      <path d="M190 10 L140 80 M140 80 L137.5 86" />
      <path d="M181 20 L172 22 M174 30 L165 31.5 M167 40 L159 41" className="pa-soft" />
    </g>
  );
}

// Footprints along a route that ends at a marked spot. Positions from one cubic, worked out here.
const ROUTE: Cubic = [
  [34, 86],
  [96, 92],
  [100, 34],
  [178, 34],
];
const STEPS = Array.from({ length: 6 }, (_, k) => {
  const t = 0.03 + k * 0.17;
  const p = at(ROUTE, t);
  const q = at(ROUTE, t + 0.01);
  const ang = Math.atan2(q[1] - p[1], q[0] - p[0]);
  const side = k % 2 === 0 ? 1 : -1;
  const x = p[0] - Math.sin(ang) * 7 * side;
  const y = p[1] + Math.cos(ang) * 7 * side;
  return { x: round(x), y: round(y), deg: round((ang * 180) / Math.PI + 90) };
});

function WalkArt() {
  return (
    <g className="pa-line">
      {STEPS.map((s, k) => (
        <g key={k} transform={`translate(${s.x} ${s.y}) rotate(${s.deg}) scale(1.35)`} className="pa-print">
          <path d="M0 -9 C3.4 -9 4 -5 3.4 -1.5 C3 0.8 2.2 1.6 2.2 3 C2.2 5.6 1.6 7.6 0 7.6 C-1.6 7.6 -2.2 5.6 -2.2 3 C-2.2 1.6 -3 0.8 -3.4 -1.5 C-4 -5 -3.4 -9 0 -9 Z" />
        </g>
      ))}
      <circle cx="196" cy="34" r="8" />
      <circle cx="196" cy="34" r="2.6" className="pa-ink" />
    </g>
  );
}

function SandwichArt() {
  return (
    <g className="pa-line" transform="translate(-8 -3)">
      <ellipse cx="118" cy="76" rx="68" ry="12.5" className="pa-fill" />
      <ellipse cx="118" cy="75" rx="52" ry="7.5" className="pa-soft" />
      {/* One sandwich cut corner to corner, the halves drawn a little apart. The far half shows
          its cut face: bread, jelly, peanut butter, bread. */}
      <path d="M58 52 L84 30 L168 30 Z M58 52 L168 30 V43 L58 65 Z" className="pa-fill" />
      <path d="M58 56.5 L168 34.5" className="pa-jam" />
      <path d="M58 59.5 L168 37.5" className="pa-soft" />
      <path d="M66 58 L152 58 L176 36 Z" className="pa-fill" />
      <path d="M66 58 H152 V71 H66 Z M152 58 L176 36 V49 L152 71 Z" className="pa-fill" />
      <path d="M67 62.5 H151 M153 62.5 L175 42.4" className="pa-jam" />
      <path d="M67 65.5 H151 M153 65.5 L175 45.4" className="pa-soft" />
    </g>
  );
}

function CatalogueArt({ number, stamp }: { number: string; stamp: string }) {
  return (
    <g className="pa-line">
      <rect x="56" y="18" width="128" height="72" rx="3" className="pa-fill" />
      <path d="M56 32 H184" className="pa-soft" />
      <circle cx="120" cy="82" r="3" />
      <text x="66" y="28.8" className="pa-type">
        {number}
      </text>
      <path d="M66 46 H132 M66 56 H150 M66 66 H120" className="pa-soft" />
      <g transform="rotate(-9 152 62)" className="pa-stamp">
        <circle cx="152" cy="62" r="17" />
        <circle cx="152" cy="62" r="13.5" />
        <text x="152" y="66.5" textAnchor="middle" className="pa-stamp-type">
          {stamp}
        </text>
      </g>
    </g>
  );
}

function Art({ art }: { art: StepArt }): ReactNode {
  if (art === "form") return <FormArt />;
  if (art === "walk") return <WalkArt />;
  if (art === "sandwich") return <SandwichArt />;
  return <CatalogueArt {...processContent.catalogue} />;
}

function Plate({ i, art }: { i: number; art: StepArt }) {
  const last = i === BARS - 1;
  return (
    <div className="process-plate" aria-hidden="true">
      <svg viewBox={`0 0 ${W} ${H}`} focusable="false" className="process-svg">
        <Art art={art} />
        <path d={STAFF_D} className="process-staff" />
        {i === 0 && <path d={CLEF_D} transform={`translate(12 ${F_LINE}) scale(8)`} className="process-ink" />}
        {last && (
          <g className="process-ink">
            <rect x="222" y={STAFF_TOP} width="1.4" height={STAFF_BOTTOM - STAFF_TOP} />
            <rect x="226.5" y={STAFF_TOP} width="4.5" height={STAFF_BOTTOM - STAFF_TOP} />
          </g>
        )}
        <text x={i === 0 ? 14 : 10} y="96" className="process-bar">
          {i + 1}
        </text>
        {platePieces(i).map(({ key, d, style }) => (
          <path key={key} d={d} pathLength={1} className="process-slur" style={style} />
        ))}
        <path d={WHOLE_D} transform={`translate(${NOTE_X} ${NOTE_Y.at(i) ?? STAFF_BOTTOM})`} className="process-note" />
      </svg>
    </div>
  );
}

export default function Process() {
  return (
    <section id="process" aria-labelledby="process-heading" tabIndex={-1} className="section">
      <div className="page-container">
        <h2 id="process-heading" className="reveal text-section">
          {processContent.heading}
        </h2>
        <ol role="list" className="process-steps mt-10 grid gap-5 md:mt-16 md:grid-cols-2 lg:grid-cols-4 lg:gap-6">
          {processContent.steps.map((step, i) => (
            <li key={step.title} className="reveal surface-card process-card">
              <Plate i={i} art={step.art} />
              <div className="process-text">
                <h3 className="text-h3">{step.title}</h3>
                <p className="mt-2 text-ink-soft">{step.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
