/*
 * The hero background: three staves of five plucked strings on a canvas.
 * Loaded as its own chunk and started when the browser is idle (see Hero.tsx).
 *
 * Each string is a damped 1D wave on POINTS samples with fixed ends, stepped at a fixed 120 Hz.
 * A pointer or touch that crosses a string plucks it there. The pluck raises a narrow bump over a
 * few steps (fast attack), then lets go, so two half-height pulses travel to the ends, reflect and
 * die away. Near the pluck the line warms toward the accent and cools as the energy decays.
 *
 * The staves carry the opening bars of a score (src/content/score.ts), engraved by hand in bass
 * clef: clef, key signature, noteheads, stems, beams in groups, ledger lines, accidentals and bar
 * lines. Every glyph rides the displacement of the line it sits on, so a pluck moves the notes too.
 *
 * Groups that sound: the unit is a beamed group of four. Once the visitor turns sound on (Hero.tsx),
 * a pointer that enters a group's box, or a finger that taps or crosses it, calls onChord with the
 * true pitches of its four notes, which sound.ts plays as a lightly rolled chord. The box covers the
 * group's noteheads, accidentals, stems and beams, padded GROUP_PAD px (less where two groups would
 * meet, so a point is never in two boxes), and it rides the live displacement of the strings. A
 * group sounds again only after the pointer has left it, and never twice within 250 ms. Moves are
 * tested as segments, so a fast sweep across a staff still plays its groups in order, the harmony of
 * the Prelude one beat at a time. A sounding group flashes all its noteheads accent and plucks their
 * lines together, except under reduced motion, where only the sound remains.
 */
import { score } from "../content/score.ts";

const POINTS = 64;
const STEP = 1 / 120; // seconds per simulation step
const COURANT2 = 0.55; // (c dt / dx)^2, under 1 for stability. A pulse crosses the string in about 0.7 s.
const DAMPING = 0.0105; // velocity loss per step, about a 1.3 s ring
const SMOOTHING = 0.035; // extra loss on sharp bends, so high partials die first as on a real string
const ATTACK_STEPS = 4; // about 33 ms from touch to full pluck
const PLUCK_WIDTH = 26; // css px, the standard deviation of the pluck bump
const HEAT_DECAY = 0.968; // per step, how fast the accent tint cools
const SLEEP_EPSILON = 0.04; // px, below this everywhere the strings are at rest

const INK = [22, 19, 16] as const;
const ACCENT = [122, 46, 43] as const;
const BASE_ALPHA = 0.14;
const HOT_ALPHA = 0.62;
const NOTE_ALPHA = 0.18; // noteheads and beams, a touch stronger than the lines
const QUIET_ALPHA = 0.075; // behind the hero copy, so the headline stays the focus and small text keeps its contrast
const GROUP_PAD = 8; // css px around a beamed group's drawn extent, for its hit box
const RETRIGGER_MS = 250;
const FLASH_DECAY = 0.93; // per step, about a third of a second

type Wave = {
  y: number; // rest position in css px
  u: Float32Array; // displacement now
  p: Float32Array; // displacement one step ago
  heat: Float32Array; // 0 to 1, drives the tint
  cooldown: number; // steps before this string can be plucked again by the same sweep
};

type Pluck = { wave: Wave; at: number; amp: number; left: number; delay: number };

export type StringsOptions = {
  /** Draw one static frame and attach no pluck listeners (reduced motion, save data). Notes still sound. */
  still: boolean;
  /** Called with the pitches of a beamed group in Hz and a delay in seconds when the group is played. */
  onChord?: (hzs: number[], delay: number) => void;
  /** Whether notes play now (the sound toggle). Nothing is tested, flashed or plucked while false. */
  notesOn?: () => boolean;
};

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/* Score data, parsed once. */
const NONE = 0;
const SHARP = 1;
const NATURAL = 2;
const FLAT = 3;
type Note = { s: number; acc: number; hz: number };
type Placed = Note & { x: number; flash: number };
/** l and r: the hit box's rest x extent, padding included. last: when it last sounded, in ms. */
type Group = { notes: Placed[]; up: boolean; xs: number[]; y0: number; slope: number; l: number; r: number; last: number };
type System = { staff: number; left: number; notes: Placed[]; groups: Group[]; bars: number[] };

const LETTERS = "CDEFGAB";
const SHARP_ORDER = "FCGDAEB";
const SEMITONE: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
type Pitch = { letter: string; alter: number; s: number; hz: number };
function pitch(name: string): Pitch | null {
  const m = /^([A-G])(#|b)?(-?\d)$/.exec(name.trim());
  if (!m) return null;
  const letter = m[1] ?? "C";
  const alter = m[2] === "#" ? 1 : m[2] === "b" ? -1 : 0;
  // Diatonic steps above G2, the bottom line of the bass staff.
  const s = LETTERS.indexOf(letter) + 7 * Number(m[3]) - (4 + 14);
  // Equal temperament, A4 = 440 Hz, so G2 is 98.00 Hz.
  const midi = 12 * (Number(m[3]) + 1) + (SEMITONE[letter] ?? 0) + alter;
  return { letter, alter, s, hz: 440 * 2 ** ((midi - 69) / 12) };
}
const pitches = score.bars.map((bar) => bar.map(pitch).filter((p): p is Pitch => p !== null));

// Key signature: the longest run of the sharp order whose letters are sharp every time they occur.
const all = pitches.flat();
const keyLetters: string[] = [];
for (const l of SHARP_ORDER) {
  const of = all.filter((p) => p.letter === l);
  if (of.length && of.every((p) => p.alter === 1)) keyLetters.push(l);
  else break;
}
// Bass clef key signature positions for F, C, G, D, A, E, B sharps (A3 is the top line, s = 8).
const SHARP_POS: Record<string, number> = { F: 6, C: 3, G: 7, D: 4, A: 1, E: 5, B: 2 };
const keySig = keyLetters.map((l) => ({ s: SHARP_POS[l] ?? 6, acc: SHARP }));

// Accidentals against the key, remembered to the end of the bar for the same line or space.
const parsed: Note[][] = pitches.map((bar) => {
  const held = new Map<number, number>();
  return bar.map((p) => {
    const keyAlter = keyLetters.includes(p.letter) ? 1 : 0;
    const now = held.get(p.s) ?? keyAlter;
    held.set(p.s, p.alter);
    const acc = p.alter === now ? NONE : p.alter === 1 ? SHARP : p.alter === -1 ? FLAT : NATURAL;
    return { s: p.s, acc, hz: p.hz };
  });
});

/* Glyphs, drawn as paths in staff spaces (1 = the gap between lines), origin on their own line. */
const isBrowser = typeof Path2D !== "undefined";
const path = (d: string) => (isBrowser ? new Path2D(d) : (null as unknown as Path2D));
// Bass clef, origin at its left edge on the F line: the head dot, the curl, and the two dots.
const CLEF = path(
  "M0.08 -0.05 C0.12 -0.72 0.68 -1.12 1.28 -1.1 C1.98 -1.08 2.4 -0.58 2.4 0.08 C2.4 1.2 1.42 2.08 0.1 2.78 L0.03 2.64 C1.12 1.98 1.7 1.08 1.7 0.1 C1.7 -0.52 1.5 -0.94 1.08 -0.94 C0.74 -0.94 0.52 -0.76 0.48 -0.42 Z" +
    "M0.82 0 A0.37 0.37 0 1 1 0.08 0 A0.37 0.37 0 1 1 0.82 0 Z" +
    "M2.98 -0.5 A0.15 0.15 0 1 1 2.68 -0.5 A0.15 0.15 0 1 1 2.98 -0.5 Z" +
    "M2.98 0.5 A0.15 0.15 0 1 1 2.68 0.5 A0.15 0.15 0 1 1 2.98 0.5 Z",
);
const SHARP_PATH = path(
  "M-0.31 -1.15 h0.09 v2.45 h-0.09 Z M0.22 -1.35 h0.09 v2.45 h-0.09 Z" +
    "M-0.5 -0.22 L0.5 -0.48 L0.5 -0.24 L-0.5 0.02 Z M-0.5 0.48 L0.5 0.22 L0.5 0.46 L-0.5 0.72 Z",
);
const NATURAL_PATH = path(
  "M-0.33 -1.3 h0.09 v1.8 h-0.09 Z M0.24 -0.5 h0.09 v1.8 h-0.09 Z" +
    "M-0.33 -0.28 L0.33 -0.46 L0.33 -0.24 L-0.33 -0.06 Z M-0.33 0.42 L0.33 0.24 L0.33 0.46 L-0.33 0.64 Z",
);
const FLAT_PATH = path(
  "M-0.36 -1.75 h0.1 v2.3 h-0.1 Z M-0.26 0.55 C0.2 0.3 0.52 0.02 0.42 -0.22 C0.32 -0.45 -0.02 -0.36 -0.26 -0.12 L-0.26 0.06 C-0.06 -0.16 0.2 -0.24 0.24 -0.1 C0.3 0.08 0.02 0.3 -0.26 0.44 Z",
);
// Common time, centred on the middle line: a heavy open C with a ball on its upper end.
const COMMON = path(
  "M1.25 -0.62 C1.02 -0.92 0.78 -1.02 0.55 -1.02 C0.08 -1.02 -0.22 -0.56 -0.22 0 C-0.22 0.6 0.14 1.02 0.62 1.02 C0.92 1.02 1.14 0.86 1.3 0.6 L1.2 0.54 C1.06 0.74 0.9 0.84 0.7 0.84 C0.38 0.84 0.16 0.5 0.16 0 C0.16 -0.5 0.34 -0.86 0.62 -0.86 C0.78 -0.86 0.92 -0.8 1.0 -0.7 Z" +
    "M1.36 -0.5 A0.2 0.2 0 1 1 0.96 -0.5 A0.2 0.2 0 1 1 1.36 -0.5 Z",
);

export function startStrings(canvas: HTMLCanvasElement, host: HTMLElement, { still, onChord, notesOn }: StringsOptions): () => void {
  const ctx = canvas.getContext("2d", { alpha: true });
  if (!ctx) return () => {};

  const waves: Wave[] = [];
  for (let i = 0; i < 15; i++) {
    waves.push({
      y: 0,
      u: new Float32Array(POINTS),
      p: new Float32Array(POINTS),
      heat: new Float32Array(POINTS),
      cooldown: 0,
    });
  }
  const scratch = new Float32Array(POINTS);
  const queue: Pluck[] = [];

  let width = 0;
  let height = 0;
  let gap = 12; // distance between lines of a staff
  let dpr = 1;
  let sigma = 2; // pluck width in samples, from PLUCK_WIDTH and the sample spacing
  let onscreen = true;
  let visible = document.visibilityState === "visible";
  let running = false;
  let frame = 0;
  let last = 0;
  let carry = 0;

  /* Layout: staves at fixed fractions of the hero height, line gap from the viewport width. */
  function layout() {
    const rect = host.getBoundingClientRect();
    width = rect.width;
    height = rect.height;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    gap = Math.round(clamp(width * 0.011, 9, 15));
    sigma = clamp(PLUCK_WIDTH / (width / (POINTS - 1)), 1.3, 4.5);
    const wide = width >= 768;
    const centres = wide ? [0.2, 0.52, 0.84] : [0.16, 0.5, 0.86];
    waves.forEach((w, i) => {
      const staff = Math.floor(i / 5);
      const line = i % 5;
      w.y = Math.round(height * (centres[staff] ?? 0.5) + (line - 2) * gap) + 0.5;
    });
    const copy = host.querySelector(".hero-copy");
    if (copy) {
      const c = copy.getBoundingClientRect();
      quiet = { l: c.left - rect.left - 12, t: c.top - rect.top - 12, r: c.right - rect.left + 12, b: c.bottom - rect.top + 12 };
    } else quiet = null;
    engrave();
  }

  /* Score: positions at rest, computed on layout. Drawing adds the live displacement. */
  let quiet: { l: number; t: number; r: number; b: number } | null = null;
  let systems: System[] = [];

  function engrave() {
    // Music runs between the page container edges, so the clefs line up with the copy.
    const gutter = clamp(width * 0.05, 20, 48);
    const left = Math.max(0, (width - 1200) / 2) + gutter;
    const right = width - left;
    const head = 7.6 * gap; // clef, key signature and time signature
    const avail = right - left - head;
    const perSystem = clamp(Math.floor(avail / (17.2 * 1.55 * gap)), 1, 3);
    const units = parsed.map((b) => 16.6 + 0.6 * b.filter((n) => n.acc !== NONE).length);
    systems = [];
    let bar = 0;
    let unit = 0;
    for (let staff = 0; staff < 3 && bar < parsed.length; staff++) {
      const take = parsed.slice(bar, bar + perSystem);
      const sum = units.slice(bar, bar + perSystem).reduce((a, b) => a + b, 0);
      // Justify full systems. A short last system keeps the spacing of the one above it.
      const u = take.length < perSystem && unit ? unit : avail / (sum * (perSystem / take.length));
      unit = u;
      const sys: System = { staff, left, notes: [], groups: [], bars: [] };
      let x = left + head;
      take.forEach((notes) => {
        let k = x + 0.8 * u;
        const start = sys.notes.length;
        notes.forEach((n) => {
          if (n.acc !== NONE) k += 0.6 * u;
          sys.notes.push({ ...n, x: k, flash: 0 });
          k += u;
        });
        x += (16.6 + 0.6 * notes.filter((n) => n.acc !== NONE).length) * u;
        sys.bars.push(x);
        for (let g = start; g < sys.notes.length; g += score.beatsPerGroup) {
          sys.groups.push(beam(staff, sys.notes.slice(g, g + score.beatsPerGroup)));
        }
      });
      pad(sys.groups);
      systems.push(sys);
      bar += take.length;
    }
  }

  /* Hit boxes along x: the drawn extent of each group (heads, ledger lines, accidentals, stems and
     beams), padded GROUP_PAD px, but only up to halfway to the next group. */
  function pad(groups: Group[]) {
    const hw = 0.6 * gap;
    const ext = groups.map((g) => {
      let l = Infinity;
      let r = -Infinity;
      for (const p of g.notes) {
        const head = p.s <= -2 || p.s >= 10 ? hw * 1.55 : hw;
        l = Math.min(l, p.x - head, p.acc !== NONE ? p.x - hw - 1.3 * gap : Infinity);
        r = Math.max(r, p.x + head);
      }
      for (const sx of g.xs) {
        l = Math.min(l, sx - 0.55);
        r = Math.max(r, sx + 0.55);
      }
      return { l, r };
    });
    groups.forEach((g, i) => {
      const e = ext[i]!;
      const before = ext[i - 1];
      const after = ext[i + 1];
      g.l = e.l - (before ? clamp((e.l - before.r) / 2, 0, GROUP_PAD) : GROUP_PAD);
      g.r = e.r + (after ? clamp((after.l - e.r) / 2, 0, GROUP_PAD) : GROUP_PAD);
    });
  }

  /* Stem direction from the note furthest from the middle line, beam slope from the outer notes. */
  function beam(staff: number, notes: Placed[]): Group {
    const far = notes.reduce((m, n) => (Math.abs(n.s - 4) > Math.abs(m - 4) ? n.s : m), 4);
    const mean = notes.reduce((a, n) => a + n.s, 0) / notes.length;
    const up = far === 4 ? mean < 4 : far < 4 || (far - 4 === 4 - Math.min(...notes.map((n) => n.s)) && mean < 4);
    const hw = 0.6 * gap;
    const xs = notes.map((n) => n.x + (up ? hw - 0.06 * gap : -hw + 0.06 * gap));
    const ys = notes.map((n) => restY(staff, n.s));
    const first = ys[0] ?? 0;
    const last = ys[ys.length - 1] ?? 0;
    const span = Math.max(1, (xs[xs.length - 1] ?? 0) - (xs[0] ?? 0));
    const slope = clamp((last - first) * 0.4, -gap, gap) / span;
    const dir = up ? -1 : 1;
    const len = 3.3 * gap;
    // The note nearest the beam gets the shortest stem, every other stem is longer.
    let edge = up ? Infinity : -Infinity;
    ys.forEach((y, i) => {
      const at = y - slope * ((xs[i] ?? 0) - (xs[0] ?? 0)) + dir * len;
      edge = up ? Math.min(edge, at) : Math.max(edge, at);
    });
    return { notes, up, xs, y0: edge, slope, l: 0, r: 0, last: -Infinity };
  }

  /* Simulation */
  function addBump(w: Wave, at: number, amount: number) {
    const lo = Math.max(1, Math.floor(at - sigma * 4));
    const hi = Math.min(POINTS - 2, Math.ceil(at + sigma * 4));
    for (let i = lo; i <= hi; i++) {
      const d = (i - at) / sigma;
      const g = amount * Math.exp(-0.5 * d * d);
      // Raise displacement now and one step ago by the same amount: shape without added velocity.
      w.u[i] = (w.u[i] ?? 0) + g;
      w.p[i] = (w.p[i] ?? 0) + g;
    }
  }

  function step() {
    for (let k = queue.length - 1; k >= 0; k--) {
      const q = queue[k];
      if (!q) continue;
      if (q.delay > 0) {
        q.delay--;
        continue;
      }
      addBump(q.wave, q.at, q.amp / ATTACK_STEPS);
      if (--q.left <= 0) queue.splice(k, 1);
    }
    for (const w of waves) {
      const { u, p, heat } = w;
      if (w.cooldown > 0) w.cooldown--;
      for (let i = 1; i < POINTS - 1; i++) {
        const ui = u[i] ?? 0;
        const pi = p[i] ?? 0;
        const lap = (u[i - 1] ?? 0) - 2 * ui + (u[i + 1] ?? 0);
        const lapPrev = (p[i - 1] ?? 0) - 2 * pi + (p[i + 1] ?? 0);
        scratch[i] = ui + (ui - pi) * (1 - DAMPING) + COURANT2 * lap + SMOOTHING * (lap - lapPrev);
      }
      for (let i = 1; i < POINTS - 1; i++) {
        p[i] = u[i] ?? 0;
        const next = scratch[i] ?? 0;
        u[i] = next;
        const e = Math.min(1, Math.abs(next) / (gap * 0.5));
        const h = (heat[i] ?? 0) * HEAT_DECAY;
        heat[i] = e > h ? e : h;
      }
    }
    for (const sys of systems) {
      for (const n of sys.notes) if (n.flash > 0) n.flash = n.flash < 0.02 ? 0 : n.flash * FLASH_DECAY;
    }
  }

  function energetic(): boolean {
    if (queue.length) return true;
    for (const sys of systems) for (const n of sys.notes) if (n.flash > 0) return true;
    for (const w of waves) {
      for (let i = 1; i < POINTS - 1; i++) {
        if (Math.abs(w.u[i] ?? 0) > SLEEP_EPSILON || Math.abs((w.u[i] ?? 0) - (w.p[i] ?? 0)) > SLEEP_EPSILON * 0.5) return true;
        if ((w.heat[i] ?? 0) > 0.01) return true;
      }
    }
    return false;
  }

  function settleAll() {
    for (const w of waves) {
      w.u.fill(0);
      w.p.fill(0);
      w.heat.fill(0);
    }
    for (const sys of systems) for (const n of sys.notes) n.flash = 0;
  }

  /* Sampling the live strings for the score. Lines of a staff from the top are 0 to 4, and staff
     position s counts diatonic steps up from the bottom line (s = 0 is G2 in bass clef). */
  const lineOf = (staff: number, s: number) => waves[staff * 5 + 4 - clamp(Math.round(s / 2), 0, 4)];
  const restY = (staff: number, s: number) => (waves[staff * 5 + 4]?.y ?? 0) - (s * gap) / 2;
  const at = (arr: Float32Array, x: number) => {
    const f = clamp((x / width) * (POINTS - 1), 0, POINTS - 1);
    const i = Math.floor(f);
    const t = f - i;
    return (arr[i] ?? 0) * (1 - t) + (arr[Math.min(POINTS - 1, i + 1)] ?? 0) * t;
  };
  /** Displacement at x for a glyph at staff position s: its line, or the mean of the two lines around a space. */
  function shift(staff: number, s: number, x: number): number {
    const lo = lineOf(staff, Math.floor(s / 2) * 2);
    const hi = lineOf(staff, Math.ceil(s / 2) * 2);
    if (!lo || !hi) return 0;
    return lo === hi ? at(lo.u, x) : (at(lo.u, x) + at(hi.u, x)) / 2;
  }
  const heatAt = (staff: number, s: number, x: number) => {
    const w = lineOf(staff, s);
    return w ? at(w.heat, x) : 0;
  };

  /* Drawing */
  const colour = (t: number) => {
    const r = Math.round(INK[0] + (ACCENT[0] - INK[0]) * t);
    const g = Math.round(INK[1] + (ACCENT[1] - INK[1]) * t);
    const b = Math.round(INK[2] + (ACCENT[2] - INK[2]) * t);
    const a = BASE_ALPHA + (HOT_ALPHA - BASE_ALPHA) * t;
    return `rgba(${r},${g},${b},${a.toFixed(3)})`;
  };
  const restColour = colour(0);

  function draw() {
    ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx!.clearRect(0, 0, width, height);
    const dx = width / (POINTS - 1);
    for (const w of waves) {
      let hottest = 0;
      for (let i = 0; i < POINTS; i++) hottest = Math.max(hottest, w.heat[i] ?? 0);
      ctx!.beginPath();
      ctx!.moveTo(0, w.y);
      // Quadratic curves through the midpoints keep the line smooth between samples.
      for (let i = 1; i < POINTS - 1; i++) {
        const x = i * dx;
        const y = w.y + (w.u[i] ?? 0);
        const nx = (i + 1) * dx;
        const ny = w.y + (w.u[i + 1] ?? 0);
        ctx!.quadraticCurveTo(x, y, (x + nx) / 2, (y + ny) / 2);
      }
      ctx!.lineTo(width, w.y);
      if (hottest > 0.01) {
        const grad = ctx!.createLinearGradient(0, 0, width, 0);
        for (let i = 0; i < POINTS; i += 2) grad.addColorStop(i / (POINTS - 1), colour(w.heat[i] ?? 0));
        grad.addColorStop(1, colour(w.heat[POINTS - 1] ?? 0));
        ctx!.strokeStyle = grad;
        ctx!.lineWidth = 1 + 0.4 * hottest;
      } else {
        ctx!.strokeStyle = restColour;
        ctx!.lineWidth = 1;
      }
      ctx!.stroke();
    }
    drawScore();
  }

  const inQuiet = (x: number, y: number) => !!quiet && x > quiet.l && x < quiet.r && y > quiet.t && y < quiet.b;
  const inkAt = (t: number, q: boolean) => {
    const base = q ? QUIET_ALPHA : NOTE_ALPHA;
    const r = Math.round(INK[0] + (ACCENT[0] - INK[0]) * t);
    const g = Math.round(INK[1] + (ACCENT[1] - INK[1]) * t);
    const b = Math.round(INK[2] + (ACCENT[2] - INK[2]) * t);
    return `rgba(${r},${g},${b},${(base + (HOT_ALPHA - base) * t).toFixed(3)})`;
  };
  // Most glyphs are cold on most frames. Reusing the two rest colours keeps the frame loop from
  // building a fresh colour string for every glyph, which would feed the garbage collector.
  const noteRest = inkAt(0, false);
  const quietRest = inkAt(0, true);
  const ink = (t: number, q: boolean) => (t < 0.004 ? (q ? quietRest : noteRest) : inkAt(t, q));

  /** Fills a glyph path given in staff spaces, placed at (x, y). */
  function glyph(path: Path2D, x: number, y: number, fill: string) {
    ctx!.setTransform(dpr * gap, 0, 0, dpr * gap, dpr * x, dpr * y);
    ctx!.fillStyle = fill;
    ctx!.fill(path);
    ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function drawScore() {
    const c = ctx!;
    const hw = 0.6 * gap;
    for (const sys of systems) {
      const st = sys.staff;
      const fy = restY(st, 6);
      const cx = sys.left + 0.1 * gap;
      const q0 = inQuiet(cx, fy);
      glyph(CLEF, cx, fy + shift(st, 6, cx + gap), ink(heatAt(st, 6, cx + gap), q0));
      keySig.forEach((k, i) => {
        const kx = sys.left + (3.7 + i * 0.9) * gap;
        glyph(k.acc === SHARP ? SHARP_PATH : FLAT_PATH, kx, restY(st, k.s) + shift(st, k.s, kx), ink(heatAt(st, k.s, kx), inQuiet(kx, fy)));
      });
      if (st === 0) {
        const tx = sys.left + (4.6 + keySig.length * 0.9) * gap;
        glyph(COMMON, tx, restY(st, 4) + shift(st, 4, tx), ink(heatAt(st, 4, tx), inQuiet(tx, fy)));
      }

      // Bar lines
      for (const bx of sys.bars) {
        const top = restY(st, 8) + shift(st, 8, bx);
        const bottom = restY(st, 0) + shift(st, 0, bx);
        c.fillStyle = ink(Math.max(heatAt(st, 8, bx), heatAt(st, 0, bx)), inQuiet(bx, fy));
        c.fillRect(bx - 0.6, top, 1.2, bottom - top);
      }

      for (const g of sys.groups) {
        const n = g.notes.length;
        if (!n) continue;
        const first = g.notes[0]!;
        const lastN = g.notes[n - 1]!;
        const x0 = g.xs[0] ?? 0;
        const x1 = g.xs[n - 1] ?? x0;
        const b0 = g.y0 + shift(st, first.s, first.x);
        const b1 = g.y0 + g.slope * (x1 - x0) + shift(st, lastN.s, lastN.x);
        const q = g.notes.some((p) => inQuiet(p.x, restY(st, p.s)));
        let hot = 0;
        for (const p of g.notes) hot = Math.max(hot, heatAt(st, p.s, p.x));
        const fill = ink(hot, q);
        const k = x1 === x0 ? 0 : (b1 - b0) / (x1 - x0);
        const dir = g.up ? 1 : -1; // from the beam toward the heads
        const thick = 0.46 * gap;

        // Heads, ledger lines, accidentals and stems
        c.fillStyle = fill;
        c.strokeStyle = fill;
        g.notes.forEach((p, i) => {
          const y = restY(st, p.s) + shift(st, p.s, p.x);
          c.beginPath();
          c.ellipse(p.x, y, hw, 0.43 * gap, -0.36, 0, Math.PI * 2);
          c.fill();
          if (p.s <= -2 || p.s >= 10) {
            const from = p.s <= -2 ? -2 : 10;
            const step = p.s <= -2 ? -2 : 2;
            for (let l = from; step < 0 ? l >= p.s : l <= p.s; l += step) {
              c.fillRect(p.x - hw * 1.55, y + ((p.s - l) * gap) / 2 - 0.6, hw * 3.1, 1.2);
            }
          }
          if (p.acc !== NONE) glyph(p.acc === SHARP ? SHARP_PATH : p.acc === FLAT ? FLAT_PATH : NATURAL_PATH, p.x - hw - 0.75 * gap, y, fill);
          const sx = g.xs[i] ?? p.x;
          const end = b0 + k * (sx - x0);
          const from = y - dir * 0.15 * gap;
          c.fillRect(sx - 0.55, Math.min(from, end), 1.1, Math.abs(from - end));
        });

        // Two beams for sixteenths, the outer one on the stem ends.
        for (let bm = 0; bm < 2; bm++) {
          const off = dir * bm * 0.78 * gap;
          c.beginPath();
          c.moveTo(x0 - 0.55, b0 + off);
          c.lineTo(x1 + 0.55, b1 + off);
          c.lineTo(x1 + 0.55, b1 + off + dir * thick);
          c.lineTo(x0 - 0.55, b0 + off + dir * thick);
          c.closePath();
          c.fill();
        }

        // The heads of a group that just sounded flash accent.
        for (const p of g.notes) {
          if (p.flash <= 0) continue;
          const y = restY(st, p.s) + shift(st, p.s, p.x);
          const a = (inQuiet(p.x, y) ? 0.4 : 0.8) * p.flash;
          c.fillStyle = `rgba(${ACCENT[0]},${ACCENT[1]},${ACCENT[2]},${a.toFixed(3)})`;
          c.beginPath();
          c.ellipse(p.x, y, hw * 1.08, 0.5 * gap, -0.36, 0, Math.PI * 2);
          c.fill();
        }
      }
    }
  }

  /* Loop: runs only while on screen, the tab is visible and there is energy to show. */
  function tick(now: number) {
    frame = 0;
    if (!onscreen || !visible) {
      running = false;
      return;
    }
    const elapsed = Math.min(0.1, (now - last) / 1000);
    last = now;
    carry += elapsed;
    let n = 0;
    while (carry >= STEP && n < 6) {
      step();
      carry -= STEP;
      n++;
    }
    if (n === 6) carry = 0;
    draw();
    if (energetic()) {
      frame = requestAnimationFrame(tick);
    } else {
      settleAll();
      draw();
      running = false;
    }
  }

  function wake() {
    if (running || still || !onscreen || !visible) return;
    running = true;
    last = performance.now();
    carry = 0;
    frame = requestAnimationFrame(tick);
  }

  function pluck(w: Wave, x: number, amp: number, delay = 0) {
    // Nothing steps the queue while the hero is off screen or the tab is hidden, so drop the pluck
    // rather than let a long drag pile up bumps that would all land at once on return.
    if (width <= 0 || !onscreen || !visible) return;
    const at = clamp((x / width) * (POINTS - 1), 2, POINTS - 3);
    queue.push({ wave: w, at, amp, left: ATTACK_STEPS, delay });
    wake();
  }

  layout();
  draw();
  canvas.setAttribute("data-ready", "");

  const ro = new ResizeObserver(() => {
    const rect = host.getBoundingClientRect();
    if (Math.abs(rect.width - width) < 0.5 && Math.abs(rect.height - height) < 0.5) return;
    layout();
    draw();
  });
  ro.observe(host);

  // A DPR change with no CSS size change (a window moved to another display) needs a new backing store.
  let dprQuery: MediaQueryList | null = null;
  const onDpr = () => {
    layout();
    draw();
    watchDpr();
  };
  function watchDpr() {
    dprQuery?.removeEventListener("change", onDpr);
    dprQuery = window.matchMedia(`(resolution: ${window.devicePixelRatio || 1}dppx)`);
    dprQuery.addEventListener("change", onDpr);
  }
  watchDpr();

  /* Input. Listeners sit on window so the content above the canvas keeps every event. */
  const maxAmp = () => Math.min(gap * 1.4, 18);
  const toLocal = (cx: number, cy: number) => {
    const r = canvas.getBoundingClientRect();
    return { x: cx - r.left, y: cy - r.top, inside: cy >= r.top && cy <= r.bottom };
  };

  /* Groups that sound. Each move is a segment; every group box the segment enters, that the same
     pointer or finger was not already inside, plays, in the order the segment reaches them. */
  const headY = (st: number, p: Placed) => restY(st, p.s) + (still ? 0 : shift(st, p.s, p.x));
  type Box = { l: number; t: number; r: number; b: number };
  /** A group's hit box now: rest x extent, and y from the live heads, accidentals and beam ends. */
  function box(st: number, g: Group): Box {
    let top = Infinity;
    let bottom = -Infinity;
    for (const p of g.notes) {
      const y = headY(st, p);
      const reach = p.acc !== NONE ? 1.4 * gap : 0.5 * gap;
      top = Math.min(top, y - reach);
      bottom = Math.max(bottom, y + reach);
    }
    const first = g.notes[0];
    const lastN = g.notes[g.notes.length - 1];
    if (first && lastN) {
      const x0 = g.xs[0] ?? first.x;
      const x1 = g.xs[g.notes.length - 1] ?? x0;
      const b0 = g.y0 + (still ? 0 : shift(st, first.s, first.x));
      const b1 = g.y0 + g.slope * (x1 - x0) + (still ? 0 : shift(st, lastN.s, lastN.x));
      top = Math.min(top, b0, b1);
      bottom = Math.max(bottom, b0, b1);
    }
    return { l: g.l, t: top - GROUP_PAD, r: g.r, b: bottom + GROUP_PAD };
  }
  /** Where the segment from (x0, y0) to (x1, y1) first enters the box, as a fraction 0 to 1, or -1. */
  function entry(x0: number, y0: number, x1: number, y1: number, b: Box): number {
    const dx = x1 - x0;
    const dy = y1 - y0;
    let t0 = 0;
    let t1 = 1;
    // Liang and Barsky: clip the segment against each edge in turn.
    const edges: [number, number][] = [
      [-dx, x0 - b.l],
      [dx, b.r - x0],
      [-dy, y0 - b.t],
      [dy, b.b - y0],
    ];
    for (const [p, q] of edges) {
      if (p === 0) {
        if (q < 0) return -1;
        continue;
      }
      const r = q / p;
      if (p < 0) {
        if (r > t1) return -1;
        if (r > t0) t0 = r;
      } else {
        if (r < t0) return -1;
        if (r < t1) t1 = r;
      }
    }
    return t0;
  }
  // The groups each pointer or finger is inside now, by source: "m" for a mouse or pen, then touches.
  const overBy = new Map<string, Set<Group>>();
  function playGroups(key: string, x0: number, y0: number, x1: number, y1: number, ms: number, now: number) {
    if (!onChord || !notesOn?.() || !onscreen) {
      overBy.delete(key);
      return;
    }
    const was = overBy.get(key);
    const next = new Set<Group>();
    const hits: { t: number; g: Group; st: number }[] = [];
    for (const sys of systems) {
      for (const g of sys.groups) {
        const b = box(sys.staff, g);
        const t = entry(x0, y0, x1, y1, b);
        if (t < 0) continue;
        if (x1 >= b.l && x1 <= b.r && y1 >= b.t && y1 <= b.b) next.add(g);
        if (!was?.has(g)) hits.push({ t, g, st: sys.staff });
      }
    }
    overBy.set(key, next);
    hits.sort((a, b) => a.t - b.t);
    // The first group a move reaches sounds at once; any after it in the same move follow at their
    // place along it, so a fast sweep keeps its order without lagging behind the pointer.
    const spread = Math.min(Math.max(0, ms), 120);
    const t0 = hits[0]?.t ?? 0;
    for (const { t, g, st } of hits) {
      if (now - g.last < RETRIGGER_MS) continue;
      g.last = now;
      const delay = ((t - t0) * spread) / 1000;
      onChord(
        g.notes.map((p) => p.hz),
        delay,
      );
      if (!still) {
        for (const p of g.notes) {
          p.flash = 1;
          const w = lineOf(st, p.s);
          if (w) pluck(w, p.x, maxAmp() * 0.25, Math.round(delay / STEP));
        }
        wake();
      }
    }
  }
  // For QA (qa/sound.mjs): the noteheads' centres and the groups' hit boxes in viewport coordinates,
  // with their pitches.
  Object.defineProperty(canvas, "notePositions", {
    configurable: true,
    value: () => {
      const r = canvas.getBoundingClientRect();
      return systems.flatMap((sys) => sys.notes.map((p) => ({ x: r.left + p.x, y: r.top + headY(sys.staff, p), hz: p.hz })));
    },
  });
  Object.defineProperty(canvas, "groupBoxes", {
    configurable: true,
    value: () => {
      const r = canvas.getBoundingClientRect();
      return systems.flatMap((sys) =>
        sys.groups.map((g) => {
          const b = box(sys.staff, g);
          return { staff: sys.staff, l: r.left + b.l, t: r.top + b.t, r: r.left + b.r, b: r.top + b.b, hz: g.notes.map((p) => p.hz) };
        }),
      );
    },
  });

  // Touch, shared by both modes: a finger that taps or crosses a group plays it, and lifting the
  // finger counts as leaving, so a second tap on the same group plays it again.
  const fingers = new Map<number, { x: number; y: number; t: number; slide: number }>();
  const tapGroups = (e: TouchEvent) => {
    if (!onscreen) return;
    for (const t of Array.from(e.changedTouches)) {
      const { x, y, inside } = toLocal(t.clientX, t.clientY);
      if (!inside) continue;
      fingers.set(t.identifier, { x, y, t: e.timeStamp, slide: 0 });
      playGroups(`t${t.identifier}`, x, y, x, y, 0, e.timeStamp);
    }
  };
  const crossGroups = (t: Touch, ms: number, now: number) => {
    const prev = fingers.get(t.identifier);
    if (!prev) return;
    const { x, y } = toLocal(t.clientX, t.clientY);
    playGroups(`t${t.identifier}`, prev.x, prev.y, x, y, ms, now);
  };
  const liftFingers = (e: TouchEvent) => {
    for (const t of Array.from(e.changedTouches)) {
      fingers.delete(t.identifier);
      overBy.delete(`t${t.identifier}`);
    }
  };

  let mouse: { x: number; y: number; t: number } | null = null;
  const onPointerMove = (e: PointerEvent) => {
    if (e.pointerType === "touch") return;
    if (!onscreen) {
      mouse = null;
      return;
    }
    const { x, y, inside } = toLocal(e.clientX, e.clientY);
    const near = mouse && (inside || (mouse.y >= 0 && mouse.y <= height));
    if (near && mouse && !still) sweep(mouse.x, mouse.y, x, y, e.timeStamp - mouse.t);
    if (inside || near) playGroups("m", mouse?.x ?? x, mouse?.y ?? y, x, y, mouse ? e.timeStamp - mouse.t : 0, e.timeStamp);
    else overBy.delete("m");
    mouse = { x, y, t: e.timeStamp };
  };
  const onPointerOut = (e: PointerEvent) => {
    if (!e.relatedTarget) {
      mouse = null;
      overBy.delete("m");
    }
  };

  if (still) {
    // Reduced motion or save data: no plucks and no flash, but groups still sound when turned on.
    const onTouchMoveStill = (e: TouchEvent) => {
      for (const t of Array.from(e.changedTouches)) {
        const prev = fingers.get(t.identifier);
        if (!prev) continue;
        crossGroups(t, e.timeStamp - prev.t, e.timeStamp);
        const { x, y } = toLocal(t.clientX, t.clientY);
        fingers.set(t.identifier, { x, y, t: e.timeStamp, slide: 0 });
      }
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerout", onPointerOut, { passive: true });
    window.addEventListener("touchstart", tapGroups, { passive: true });
    window.addEventListener("touchmove", onTouchMoveStill, { passive: true });
    window.addEventListener("touchend", liftFingers, { passive: true });
    window.addEventListener("touchcancel", liftFingers, { passive: true });
    return () => {
      ro.disconnect();
      dprQuery?.removeEventListener("change", onDpr);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerout", onPointerOut);
      window.removeEventListener("touchstart", tapGroups);
      window.removeEventListener("touchmove", onTouchMoveStill);
      window.removeEventListener("touchend", liftFingers);
      window.removeEventListener("touchcancel", liftFingers);
    };
  }

  // Crossing test between two points in canvas space. Plucks every string the segment crosses,
  // later crossings slightly later, so a fast sweep strums instead of striking all at once.
  function sweep(x0: number, y0: number, x1: number, y1: number, ms: number) {
    const dy = y1 - y0;
    if (dy === 0) return;
    const speed = Math.abs(dy) / Math.max(8, ms); // px per ms
    const strength = 1 - Math.exp(-speed / 0.7);
    const amp = Math.max(2, maxAmp() * strength) * Math.sign(dy);
    for (const w of waves) {
      if (w.cooldown > 0) continue;
      const a = y0 - w.y;
      const b = y1 - w.y;
      if ((a < 0 && b >= 0) || (a > 0 && b <= 0)) {
        const t = a / (a - b);
        const x = x0 + (x1 - x0) * t;
        if (x < 0 || x > width) continue;
        w.cooldown = 10;
        // The first move after a pause can span seconds. Cap the strum spread so a crossing never
        // waits (and keeps the loop running) for longer than a fast sweep would.
        pluck(w, x, amp, Math.round((t * Math.min(ms, 120)) / (STEP * 1000)));
      }
    }
  }


  // Touch: a tap plucks the nearest string, a drag strums whatever it crosses, and a sideways
  // drag along a staff keeps exciting the line under the finger.
  const nearest = (y: number) => {
    let best: Wave | null = null;
    let d = Infinity;
    for (const w of waves) {
      const dd = Math.abs(y - w.y);
      if (dd < d) {
        d = dd;
        best = w;
      }
    }
    return { w: best, d };
  };
  const onTouchStart = (e: TouchEvent) => {
    if (!onscreen) return;
    tapGroups(e);
    for (const t of Array.from(e.changedTouches)) {
      const { x, y, inside } = toLocal(t.clientX, t.clientY);
      if (!inside) continue;
      const { w, d } = nearest(y);
      const reach = Math.max(14, gap * 1.2);
      if (w && d < reach) pluck(w, x, maxAmp() * 0.7 * (1 - d / (reach * 1.5)) * (y >= w.y ? 1 : -1));
    }
  };
  const onTouchMove = (e: TouchEvent) => {
    for (const t of Array.from(e.changedTouches)) {
      const prev = fingers.get(t.identifier);
      if (!prev) continue;
      const { x, y } = toLocal(t.clientX, t.clientY);
      const ms = e.timeStamp - prev.t;
      sweep(prev.x, prev.y, x, y, ms);
      crossGroups(t, ms, e.timeStamp);
      const dx = x - prev.x;
      if (Math.abs(dx) > 3) {
        const { w, d } = nearest(y);
        if (w && d < gap * 0.6 && e.timeStamp - prev.slide > 45) {
          const amp = Math.min(maxAmp() * 0.55, Math.abs(dx) * 0.35 + 1.5) * (y >= w.y ? 1 : -1);
          pluck(w, x, amp);
          prev.slide = e.timeStamp;
        }
      }
      prev.x = x;
      prev.y = y;
      prev.t = e.timeStamp;
    }
  };

  window.addEventListener("pointermove", onPointerMove, { passive: true });
  window.addEventListener("pointerout", onPointerOut, { passive: true });
  window.addEventListener("touchstart", onTouchStart, { passive: true });
  window.addEventListener("touchmove", onTouchMove, { passive: true });
  window.addEventListener("touchend", liftFingers, { passive: true });
  window.addEventListener("touchcancel", liftFingers, { passive: true });

  const io = new IntersectionObserver(([entry]) => {
    onscreen = !!entry?.isIntersecting;
    if (onscreen) wake();
  });
  io.observe(host);
  const onVisibility = () => {
    visible = document.visibilityState === "visible";
    if (visible) wake();
  };
  document.addEventListener("visibilitychange", onVisibility);

  return () => {
    cancelAnimationFrame(frame);
    ro.disconnect();
    dprQuery?.removeEventListener("change", onDpr);
    io.disconnect();
    document.removeEventListener("visibilitychange", onVisibility);
    window.removeEventListener("pointermove", onPointerMove);
    window.removeEventListener("pointerout", onPointerOut);
    window.removeEventListener("touchstart", onTouchStart);
    window.removeEventListener("touchmove", onTouchMove);
    window.removeEventListener("touchend", liftFingers);
    window.removeEventListener("touchcancel", liftFingers);
  };
}
