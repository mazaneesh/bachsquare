/*
 * The score behind the hero and the figures band: four staves of five plucked strings on one canvas.
 * Loaded as its own chunk and started when the browser is idle (see Hero.tsx). The staves keep one
 * rhythm: their middle lines are one pitch apart (--staff-pitch), staff 3 a lift (--staff-lift) above
 * the hero's bottom edge, so staves 1 to 3 run behind the hero and staff 4 one pitch lower, inside the
 * figures band (FiguresBand.tsx), which lays itself out around it in CSS from first paint: from
 * 1024px the row of tiles is centred on staff 4, its clef and key signature in a lane before the tiles
 * and its coda in a lane after them; below 1024px staff 4 runs on clear paper and the two rows of
 * tiles follow under it. The pitch, the lift and the line gap (--score-gap) are read from the
 * stylesheet (site.css), so the drawing and the band agree.
 *
 * Each string is a damped 1D wave on POINTS samples with fixed ends, stepped at a fixed 120 Hz.
 * A pointer or touch that crosses a string plucks it there. The pluck raises a narrow bump over a
 * few steps (fast attack), then lets go, so two half-height pulses travel to the ends, reflect and
 * die away. Near the pluck the line warms toward the accent and cools as the energy decays.
 *
 * The staves carry the opening bars of a score (src/content/score.ts), engraved by hand in bass
 * clef: clef, key signature, noteheads, stems, beams in groups, ledger lines, accidentals and bar
 * lines. Every glyph rides the displacement of the line it sits on, so a pluck moves the notes too.
 * Two bars to a staff when they fit (bars 1 to 8 from 768px), else one (bars 1 to 4 on phones).
 * The last staff ends with Bach's own close: a thin double bar for the cut, then the final chord as
 * whole notes on one column with its ledger lines and a fermata, then the final bar line (thin and
 * thick). The coda's dominant bar is never drawn: a third bar of sixteenths does not fit a staff at
 * the spacing the others keep, so it sounds behind the cut, as bars 5 to 8 do on phones.
 * Glyphs behind the hero copy and the figures are drawn fainter, so the text keeps its contrast.
 *
 * Notes that sound, once the visitor turns sound on (Hero.tsx). One at a time: a mouse or pen within
 * HIT_RADIUS px of a notehead's drawn centre (it rides the displacement), or a finger dragged within
 * TOUCH_RADIUS px of it, calls onNote with the note's true pitch. A note sounds again only after the
 * pointer has left it, and never twice within RETRIGGER_MS. Moves are tested as segments, so a fast
 * sweep across a bar still plays its notes in order. A sounding note flashes accent and plucks its
 * line a little. While a line or a run plays (below), hover and drag play and light no notes: only the
 * playhead does, and single notes come back when it stops or ends.
 *
 * And as music: a click, or a tap (a touch of under TAP_MS and TAP_MOVE px), on a staff's band (top
 * line to bottom line, padded BAND_PAD px, riding the displacement, across the full width) calls
 * onLine with that staff's pitches in score order. sound.ts schedules them a sixteenth apart on the
 * AudioContext clock; here a playhead, driven by requestAnimationFrame from the same clock (clock)
 * and the onsets the synth returns, flashes and plucks each note as it sounds.
 *
 * The final chord is one hover target (its column, padded by the radius): crossing it calls onChord
 * once, and the synth rolls it. The last staff's band plays its drawn bars and the whole coda.
 *
 * And from a clef: a click or tap on a staff's bass clef (the glyph's bounds riding its line, padded
 * to CLEF_TARGET px each way) calls onLine with every bar from that staff's first drawn bar to the end
 * of the coda, in one run on the same clock. Clef 1 plays all eight bars and the coda. The playhead
 * moves from staff to staff; bars not drawn at this width still sound, and no notehead lights while
 * they do, since lighting other noteheads would show the wrong pitches; the cut glows instead. The
 * final chord lights whole and stays lit through its fermata (until the line's end), then fades. A
 * clef wins over its staff's band. With a mouse and sound on, a clef under the pointer turns the cursor to a pointer and
 * tints toward accent; the clef that started a run stays accent while it plays.
 *
 * One rule for both: while something plays, a click on the clef or band that started it stops it,
 * and a click on any other clef or band takes over at once. Leaving the screen or turning sound off
 * stops it too. Clicks on links, buttons, form fields and their labels, on text, at the end of a text
 * selection, or after a drag of more than CLICK_MOVE px never play. A clef is the one exception to
 * the buttons and text: one drawn under the portrait or the headline still plays (Hero.tsx then
 * keeps the portrait's bubble shut), as its glyph shows through them.
 *
 * Under reduced motion nothing flashes or plucks; only the sound remains.
 */
import { isChord, score } from "../content/score.ts";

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
const HIT_RADIUS = 10; // css px from a notehead's centre, for a mouse or pen
const TOUCH_RADIUS = 14; // a fingertip is less precise
const RETRIGGER_MS = 150;
const BAND_PAD = 12; // css px above the top line and below the bottom line of a staff's click band
const CLICK_MOVE = 8; // css px a mouse may move between press and release and still click a staff
const TAP_MS = 250; // a touch this short and this still is a tap, longer or further is a drag
const TAP_MOVE = 10;
const FLASH_DECAY = 0.93; // per step, about a third of a second
const STAVES = 4;
const BARS_PER_STAFF = 2; // at most; one when two do not fit
const CLEF_TARGET = 44; // css px, the smallest clef hit box each way
// The clef glyph's bounds in staff spaces, from its origin (see CLEF).
const CLEF_BOX = { l: 0.03, r: 2.98, t: -1.12, b: 2.78 } as const;
const CLEF_HOVER = 0.55; // tint of a clef under the pointer; 1 while its run plays
const CLEF_QUIET_ALPHA = 0.2; // a fully tinted clef behind text: accent at 20%, so small ink-soft text keeps 4.5 to 1

type Wave = {
  y: number; // rest position in css px
  u: Float32Array; // displacement now
  p: Float32Array; // displacement one step ago
  heat: Float32Array; // 0 to 1, drives the tint
  cooldown: number; // steps before this string can be plucked again by the same sweep
};

type Pluck = { wave: Wave; at: number; amp: number; left: number; delay: number };

/** A staff's line as the synth schedules it: each step's onset on the audio clock, in seconds, and
    when it is over (a sixteenth after its last note, or the end of its final chord's fermata). */
export type LineHandle = { t0: number; onsets: number[]; end: number; count: number; stop: () => void; done: () => boolean };
/** A step of a line: a note's pitch in Hz, or a chord's pitches from the lowest. */
export type Step = number | number[];

export type StringsOptions = {
  /** Draw one static frame, no plucks or flashes (reduced motion, save data). Notes still sound. */
  still: boolean;
  /** Called with a note's pitch in Hz and a delay in seconds when a notehead is played. */
  onNote?: (hz: number, delay: number) => void;
  /** Called with the final chord's pitches, lowest first, and a delay in seconds when it is played. */
  onChord?: (hzs: number[], delay: number) => void;
  /** Called with the steps to play in order: a staff's (clef false) or, from its clef, every bar
      from that staff's first drawn bar to the end of the coda (clef true). Returns the line, or null. */
  onLine?: (steps: Step[], from: { staff: number; clef: boolean }) => LineHandle | null;
  /** The audio clock the line is scheduled on, in seconds, as heard. */
  clock?: () => number;
  /** Whether notes play now (the sound toggle). Nothing is tested, flashed or plucked while false. */
  notesOn?: () => boolean;
};

export type Strings = {
  stop: () => void;
  /** Plays a staff's line, or stops it if it is the one playing. */
  playStaff: (staff: number) => void;
  /** Plays from a staff's clef to the end, or stops it if it is the one playing (clef 0 on Shift and Enter). */
  playClef: (staff: number) => void;
  /** Whether a click at viewport (cx, cy) would play a clef now (sound on, a clef there). */
  clefAt: (cx: number, cy: number) => boolean;
};

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/* Score data, parsed once. */
const NONE = 0;
const SHARP = 1;
const NATURAL = 2;
const FLAT = 3;
type Note = { s: number; acc: number; hz: number };
/** A bar of the excerpt or the coda: sixteenths, or one written chord (its notes from the lowest). */
type Bar = { notes: Note[]; chord: boolean; fermata: boolean };
/** last: when it last sounded from a pointer, in ms. */
type Placed = Note & { x: number; flash: number; last: number };
type Group = { notes: Placed[]; up: boolean; xs: number[]; y0: number; slope: number };
/** The final chord as drawn: its score bar, its heads from the lowest on one stemless column at x. */
type ChordGlyph = { bar: number; x: number; heads: Placed[]; fermata: boolean };
/** bar0: the score bar of its first bar; starts: each bar's first note in notes; bars: the x of each
    single bar line. On the last staff, cut: the double bar after the excerpt (it glows while bars
    not drawn play), chord: the final chord after it, and end: the right edge of the final bar line. */
type System = {
  staff: number;
  left: number;
  bar0: number;
  starts: number[];
  notes: Placed[];
  groups: Group[];
  bars: number[];
  cut: { x: number; flash: number } | null;
  chord: ChordGlyph | null;
  end: number;
};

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
// The excerpt (bars 1 to 8), then the coda: Bach's closing bars, after a cut (src/content/score.ts).
const source = [...score.bars, ...score.coda.bars];
const EXCERPT = score.bars.length;
const pitches = source.map((bar) => (isChord(bar) ? bar.chord : bar).map(pitch).filter((p): p is Pitch => p !== null));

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
const parsed: Bar[] = pitches.map((bar, b) => {
  const held = new Map<number, number>();
  const at = source[b];
  const notes = bar.map((p) => {
    const keyAlter = keyLetters.includes(p.letter) ? 1 : 0;
    const now = held.get(p.s) ?? keyAlter;
    held.set(p.s, p.alter);
    const acc = p.alter === now ? NONE : p.alter === 1 ? SHARP : p.alter === -1 ? FLAT : NATURAL;
    return { s: p.s, acc, hz: p.hz };
  });
  return at && isChord(at) ? { notes, chord: true, fermata: at.fermata } : { notes, chord: false, fermata: false };
});
/** The final chord's bar, or -1. */
const CHORD_BAR = parsed.findIndex((b) => b.chord);
/** Bars [from, to) of the score as steps for the synth, each with the bar and note it lights. */
function stepsOf(bars: number[]) {
  const steps: Step[] = [];
  const order: { bar: number; j: number }[] = [];
  for (const bar of bars) {
    const b = parsed[bar];
    if (!b) continue;
    if (b.chord) {
      steps.push(b.notes.map((n) => n.hz));
      order.push({ bar, j: -1 });
    } else
      b.notes.forEach((n, j) => {
        steps.push(n.hz);
        order.push({ bar, j });
      });
  }
  return { steps, order };
}
const range = (from: number, to: number) => Array.from({ length: Math.max(0, to - from) }, (_, i) => from + i);
const flat = (steps: Step[]) => steps.flatMap((s) => s);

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

// A whole notehead, centred on its line or space: a wide oval with a tilted counter.
function wholeHead(): Path2D {
  if (!isBrowser) return null as unknown as Path2D;
  const p = new Path2D();
  p.ellipse(0, 0, 0.74, 0.47, 0, 0, Math.PI * 2);
  const hole = new Path2D();
  hole.ellipse(0, 0, 0.4, 0.25, WHOLE_TILT, 0, Math.PI * 2, true);
  p.addPath(hole);
  return p;
}
const WHOLE_TILT = 0.87; // radians, the counter leans back (as in engraved whole notes) so the oval is thick at lower left and upper right
const WHOLE = wholeHead();
// Fermata, origin at the middle of its open side: an arc thickest at its crown, and the dot inside.
const FERMATA = path(
  "M-1.15 0 A1.15 1.08 0 0 1 1.15 0 L1.02 0 A1.02 0.86 0 0 0 -1.02 0 Z" +
    "M0.21 -0.3 A0.21 0.21 0 1 1 -0.21 -0.3 A0.21 0.21 0 1 1 0.21 -0.3 Z",
);
// The fermata's crown above its origin, and a whole head's half height, in staff spaces.
const FERMATA_RISE = 1.08;
const WHOLE_HALF = 0.47;
// The last staff ends with the coda, in staff spaces from the cut's first thin line: the cut's second
// thin line, the chord's column, the final bar line's thin line and its thick line (CODA_W wide).
// The cut stands CODA_LEAD after the end of the excerpt's last drawn bar, so the coda's lane is
// CODA_LANE wide. From 1024px the row of tiles ends where the excerpt does and leaves the lane on
// clear paper: site.css pads .figures by the same 6.6 staff spaces on the right (and by the head's
// 7.6 on the left, for the clef and key signature). qa/sound.mjs checks the two agree.
const CUT_GAP = 0.5;
const CHORD_AT = 2.7;
const FINAL_THIN = 4.75;
const FINAL_THICK = 0.5;
const CODA_W = 5.6;
const CODA_LEAD = 1;
const CODA_LANE = CODA_LEAD + CODA_W;
const HEAD_W = 7.6; // clef, key signature and time signature

export function startStrings(canvas: HTMLCanvasElement, host: HTMLElement, { still, onNote, onChord, onLine, clock, notesOn }: StringsOptions): Strings {
  const ctx = canvas.getContext("2d", { alpha: true });
  if (!ctx) return { stop: () => {}, playStaff: () => {}, playClef: () => {}, clefAt: () => false };

  const waves: Wave[] = [];
  for (let i = 0; i < STAVES * 5; i++) {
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
  /** What is playing: from a staff's band or its clef, the score bar and note of each pitch in order,
      and the index of the last note the playhead lit. */
  type Playhead = { staff: number; clef: boolean; order: { bar: number; j: number }[]; line: LineHandle; idx: number };
  /** Every head on a staff: its sixteenths, then its chord's, if any. */
  const headsOf = (sys: System) => (sys.chord ? [...sys.notes, ...sys.chord.heads] : sys.notes);
  let playing: Playhead | null = null;
  let endTimer = 0; // still only: redraws the clef tint when a run ends
  let hoverClef = -1;

  /** An element's layout top inside the host, in css px. Layout offsets, so a reveal's transform does not count. */
  const pageTop = (el: HTMLElement) => {
    let y = 0;
    for (let e: Element | null = el; e instanceof HTMLElement; e = e.offsetParent) y += e.offsetTop;
    return y;
  };
  const topIn = (el: HTMLElement) => pageTop(el) - pageTop(host);

  /** An element's layout box inside the host, in css px (layout offsets, as topIn). */
  const pageLeft = (el: HTMLElement) => {
    let x = 0;
    for (let e: Element | null = el; e instanceof HTMLElement; e = e.offsetParent) x += e.offsetLeft;
    return x;
  };
  const boxIn = (el: HTMLElement) => {
    const l = pageLeft(el) - pageLeft(host);
    const t = topIn(el);
    return { l, t, r: l + el.offsetWidth, b: t + el.offsetHeight };
  };
  const tiles = () => Array.from(host.querySelectorAll<HTMLElement>(".figures > li"));

  /** A length custom property of the host as the stylesheet resolves it (site.css registers them), or NaN. */
  const cssPx = (name: string) => parseFloat(getComputedStyle(host).getPropertyValue(name));

  /** The line gap: --score-gap (site.css), so the drawing and the tiles' lanes use one number; the same
      formula where it does not resolve. */
  function gapNow(): number {
    const css = cssPx("--score-gap");
    return css >= 6 && css <= 24 ? css : Math.round(clamp(width * 0.011, 9, 15));
  }
  /** The staff pitch (middle line to middle line) and staff 3's lift above the hero's bottom edge:
      --staff-pitch and --staff-lift (site.css), which the figures band also lays itself out by; the
      same values where they do not resolve. */
  function rhythmNow(): { pitch: number; lift: number } {
    const pitch = cssPx("--staff-pitch");
    const lift = cssPx("--staff-lift");
    if (pitch > 0 && lift > 0) return { pitch, lift };
    const vh = window.innerHeight;
    if (width >= 768) {
      const h = Math.max(640, vh);
      return { pitch: Math.round(0.32 * h), lift: Math.round(0.16 * h) };
    }
    return vh <= 800 ? { pitch: 286, lift: 120 } : { pitch: 310, lift: 128 };
  }

  /** Sets each staff's five lines about its middle line. */
  function placeLines(centres: number[]) {
    waves.forEach((w, i) => {
      const staff = Math.floor(i / 5);
      const line = i % 5;
      w.y = Math.round((centres[staff] ?? height / 2) + (line - 2) * gap) + 0.5;
    });
  }

  /* Layout: four staves one pitch apart from staff 3, which sits a lift above the hero's bottom edge;
     line gap from the viewport width. All three from the stylesheet. */
  function layout() {
    const rect = host.getBoundingClientRect();
    width = rect.width;
    height = rect.height;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    gap = gapNow();
    sigma = clamp(PLUCK_WIDTH / (width / (POINTS - 1)), 1.3, 4.5);
    // The staves keep one rhythm: four middle lines one pitch apart, staff 3 lifted above the hero's
    // bottom edge, so staff 4 falls one pitch lower, inside the figures band, at a place the band's CSS
    // knows from first paint (pitch less lift below its top edge).
    const hero = host.querySelector<HTMLElement>(".hero");
    const bottom = hero ? topIn(hero) + hero.offsetHeight : height - 4 * gap;
    const { pitch, lift } = rhythmNow();
    const third = bottom - lift;
    const centres = [third - 2 * pitch, third - pitch, third, third + pitch];
    placeLines(centres);
    // Glyphs behind the hero copy and the tiles are drawn quiet. For the figures, the box of the tiles
    // themselves, not the list's padding box, so the clef and the coda in the lanes beside the row of
    // tiles stand on clear paper at full ink.
    quiets = [];
    const copy = host.querySelector(".hero-copy");
    if (copy) {
      const c = copy.getBoundingClientRect();
      quiets.push({ l: c.left - rect.left - 12, t: c.top - rect.top - 12, r: c.right - rect.left + 12, b: c.bottom - rect.top + 12 });
    }
    const boxes = tiles().map(boxIn);
    if (boxes.length)
      quiets.push({
        l: Math.min(...boxes.map((b) => b.l)),
        t: Math.min(...boxes.map((b) => b.t)),
        r: Math.max(...boxes.map((b) => b.r)),
        b: Math.max(...boxes.map((b) => b.b)),
      });
    engrave();
  }

  /* Score: positions at rest, computed on layout. Drawing adds the live displacement. */
  let quiets: { l: number; t: number; r: number; b: number }[] = [];
  let systems: System[] = [];
  /** Where each score bar is drawn: its staff and first note there. Undefined for bars not drawn. */
  let barAt: ({ staff: number; start: number } | undefined)[] = [];

  function engrave() {
    // Music runs between the page container edges, so the clefs line up with the copy.
    const gutter = clamp(width * 0.05, 20, 48);
    const left = Math.max(0, (width - 1200) / 2) + gutter;
    const right = width - left;
    const head = HEAD_W * gap;
    const avail = right - left - head;
    const perSystem = clamp(Math.floor(avail / (17.2 * 1.55 * gap)), 1, BARS_PER_STAFF);
    const units = parsed.map((b) => 16.6 + 0.6 * b.notes.filter((n) => n.acc !== NONE).length);
    systems = [];
    barAt = [];
    let bar = 0;
    let unit = 0;
    for (let staff = 0; staff < STAVES && bar < EXCERPT; staff++) {
      const take = parsed.slice(bar, Math.min(EXCERPT, bar + perSystem));
      const sum = units.slice(bar, bar + take.length).reduce((a, b) => a + b, 0);
      // The last staff ends with the cut and the final chord. Bars that do not fit, here the rest of
      // the excerpt and the coda's dominant bar, still sound when a clef plays (and the cut glows).
      const coda = (staff === STAVES - 1 || bar + take.length >= EXCERPT) && CHORD_BAR >= 0;
      const room = avail - (coda ? CODA_LANE * gap : 0);
      // Justify full systems. A short last system keeps the spacing of the one above it.
      const full = room / (sum * (perSystem / take.length));
      const u = take.length < perSystem && unit ? Math.min(unit, room / sum) : full;
      unit = u;
      const sys: System = { staff, left, bar0: bar, starts: [], notes: [], groups: [], bars: [], cut: null, chord: null, end: right };
      let x = left + head;
      take.forEach((b, i) => {
        let k = x + 0.8 * u;
        const start = sys.notes.length;
        sys.starts.push(start);
        barAt[bar + i] = { staff, start };
        b.notes.forEach((n) => {
          if (n.acc !== NONE) k += 0.6 * u;
          sys.notes.push({ ...n, x: k, flash: 0, last: -Infinity });
          k += u;
        });
        x += (units[bar + i] ?? 16.6) * u;
        if (coda && i === take.length - 1) sys.cut = { x: x + CODA_LEAD * gap, flash: 0 };
        else sys.bars.push(x);
        for (let g = start; g < sys.notes.length; g += score.beatsPerGroup) {
          sys.groups.push(beam(staff, sys.notes.slice(g, g + score.beatsPerGroup)));
        }
      });
      const chord = parsed[CHORD_BAR];
      if (coda && chord) {
        const cut = x + CODA_LEAD * gap;
        const cx = cut + CHORD_AT * gap;
        sys.chord = { bar: CHORD_BAR, x: cx, fermata: chord.fermata, heads: chord.notes.map((n) => ({ ...n, x: cx, flash: 0, last: -Infinity })) };
        sys.end = cut + CODA_W * gap;
        barAt[CHORD_BAR] = { staff, start: -1 };
      }
      systems.push(sys);
      bar += take.length;
    }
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
    return { notes, up, xs, y0: edge, slope };
  }

  /** Where the fermata sits: over the highest head or the top line, whichever is higher, with a space of air. */
  const fermataS = (ch: ChordGlyph) => Math.max(8, ...ch.heads.map((p) => p.s)) + 2.3;
  const ACC_BOX: Record<number, [number, number]> = { [SHARP]: [-1.35, 1.3], [NATURAL]: [-1.3, 1.3], [FLAT]: [-1.75, 0.55] };
  /** The final chord as drawn at rest, in canvas px: its heads, accidentals, ledger lines and fermata. */
  function chordBox(sys: System) {
    const ch = sys.chord;
    if (!ch) return null;
    const st = sys.staff;
    const ss = ch.heads.map((p) => p.s);
    const ledgers = Math.max(...ss) >= 10 || Math.min(...ss) <= -2;
    let half = Math.max(0.74, ledgers ? 1.18 : 0, ch.fermata ? 1.15 : 0) * gap;
    let t = Infinity;
    let b = -Infinity;
    for (const p of ch.heads) {
      const y = restY(st, p.s);
      const acc = ACC_BOX[p.acc];
      t = Math.min(t, y - (acc ? Math.max(WHOLE_HALF, -acc[0]) : WHOLE_HALF) * gap);
      b = Math.max(b, y + (acc ? Math.max(WHOLE_HALF, acc[1]) : WHOLE_HALF) * gap);
      if (acc) half = Math.max(half, 2 * gap);
    }
    if (ch.fermata) t = Math.min(t, restY(st, fermataS(ch)) - FERMATA_RISE * gap);
    return { l: ch.x - half, t, r: ch.x + half, b };
  }
  /** A staff's whole drawing at rest, in canvas px: lines, clef, key signature, heads and their
      accidentals, stems and beams, and the coda. */
  function systemBox(sys: System) {
    const st = sys.staff;
    let t = Math.min(restY(st, 8), restY(st, 6) + CLEF_BOX.t * gap);
    let b = Math.max(restY(st, 0), restY(st, 6) + CLEF_BOX.b * gap);
    const ext = (s: number, acc: number, half: number) => {
      const y = restY(st, s);
      const a = ACC_BOX[acc];
      t = Math.min(t, y - Math.max(half, a ? -a[0] : 0) * gap);
      b = Math.max(b, y + Math.max(half, a ? a[1] : 0) * gap);
    };
    for (const k of keySig) ext(k.s, k.acc, 0);
    for (const p of sys.notes) ext(p.s, p.acc, 0.5);
    for (const g of sys.groups) {
      const x0 = g.xs[0] ?? 0;
      const ends = [g.y0, g.y0 + g.slope * ((g.xs[g.xs.length - 1] ?? x0) - x0)];
      t = Math.min(t, ...ends);
      b = Math.max(b, ...ends);
    }
    const cb = chordBox(sys);
    if (cb) {
      t = Math.min(t, cb.t);
      b = Math.max(b, cb.b);
    }
    return { l: sys.left, t, r: sys.end, b };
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
    const decay = (n: { flash: number }) => {
      if (n.flash > 0) n.flash = n.flash < 0.02 ? 0 : n.flash * FLASH_DECAY;
    };
    for (const sys of systems) {
      sys.notes.forEach(decay);
      sys.chord?.heads.forEach(decay);
      if (sys.cut) decay(sys.cut);
    }
  }

  function energetic(): boolean {
    if (queue.length || playing) return true;
    for (const sys of systems) {
      for (const n of headsOf(sys)) if (n.flash > 0) return true;
      if (sys.cut && sys.cut.flash > 0) return true;
    }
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
    for (const sys of systems) {
      for (const n of headsOf(sys)) n.flash = 0;
      if (sys.cut) sys.cut.flash = 0;
    }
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

  const inQuiet = (x: number, y: number) => quiets.some((q) => x > q.l && x < q.r && y > q.t && y < q.b);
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
  /** A clef's fill: its line's heat, or its tint (hover, playing). Behind text the tint stays faint. */
  const clefInk = (heat: number, tint: number, q: boolean) => {
    if (!q || tint <= heat) return ink(Math.max(heat, tint), q);
    const r = Math.round(INK[0] + (ACCENT[0] - INK[0]) * tint);
    const g = Math.round(INK[1] + (ACCENT[1] - INK[1]) * tint);
    const b = Math.round(INK[2] + (ACCENT[2] - INK[2]) * tint);
    return `rgba(${r},${g},${b},${(QUIET_ALPHA + (CLEF_QUIET_ALPHA - QUIET_ALPHA) * tint).toFixed(3)})`;
  };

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
      glyph(CLEF, cx, fy + shift(st, 6, cx + gap), clefInk(heatAt(st, 6, cx + gap), clefTint(st), q0));
      keySig.forEach((k, i) => {
        const kx = sys.left + (3.7 + i * 0.9) * gap;
        glyph(k.acc === SHARP ? SHARP_PATH : FLAT_PATH, kx, restY(st, k.s) + shift(st, k.s, kx), ink(heatAt(st, k.s, kx), inQuiet(kx, fy)));
      });
      if (st === 0) {
        const tx = sys.left + (4.6 + keySig.length * 0.9) * gap;
        glyph(COMMON, tx, restY(st, 4) + shift(st, 4, tx), ink(heatAt(st, 4, tx), inQuiet(tx, fy)));
      }

      // Bar lines, each from the top line to the bottom line as both ride. x is the line's left edge.
      const barLine = (x: number, w: number, glow = 0) => {
        const mx = x + w / 2;
        const top = restY(st, 8) + shift(st, 8, mx);
        const bottom = restY(st, 0) + shift(st, 0, mx);
        c.fillStyle = ink(Math.max(heatAt(st, 8, mx), heatAt(st, 0, mx), glow), inQuiet(mx, fy));
        c.fillRect(x, top, w, bottom - top);
      };
      for (const bx of sys.bars) barLine(bx - 0.6, 1.2);
      // The cut after the excerpt: a thin double bar, lit while bars not drawn here play.
      if (sys.cut) {
        barLine(sys.cut.x - 0.6, 1.2, sys.cut.flash);
        barLine(sys.cut.x + CUT_GAP * gap - 0.6, 1.2, sys.cut.flash);
      }
      if (sys.chord) {
        const from = sys.chord.x - CHORD_AT * gap;
        barLine(from + FINAL_THIN * gap - 0.6, 1.2);
        barLine(sys.end - FINAL_THICK * gap, FINAL_THICK * gap);
        drawChord(st, sys.chord, fy);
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

        // A head that just sounded flashes accent.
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

  /** The final chord: whole heads on one column, one set of ledger lines above, the fermata over it. */
  function drawChord(st: number, ch: ChordGlyph, fy: number) {
    const c = ctx!;
    const q = ch.heads.some((p) => inQuiet(p.x, restY(st, p.s))) || inQuiet(ch.x, fy);
    let hot = 0;
    for (const p of ch.heads) hot = Math.max(hot, heatAt(st, p.s, p.x));
    const fill = ink(hot, q);
    c.fillStyle = fill;
    const top = ch.heads.reduce((m, p) => Math.max(m, p.s), 8);
    const low = ch.heads.reduce((m, p) => Math.min(m, p.s), 0);
    const lw = 1.18 * gap; // half the ledger line's width, a little wider than a black head's
    for (let l = 10; l <= top; l += 2) {
      const y = restY(st, l) + shift(st, l, ch.x);
      c.fillRect(ch.x - lw, y - 0.6, lw * 2, 1.2);
    }
    for (let l = -2; l >= low; l -= 2) {
      const y = restY(st, l) + shift(st, l, ch.x);
      c.fillRect(ch.x - lw, y - 0.6, lw * 2, 1.2);
    }
    for (const p of ch.heads) {
      const y = restY(st, p.s) + shift(st, p.s, p.x);
      glyph(WHOLE, p.x, y, fill);
      if (p.acc !== NONE) glyph(p.acc === SHARP ? SHARP_PATH : p.acc === FLAT ? FLAT_PATH : NATURAL_PATH, p.x - 1.5 * gap, y, fill);
    }
    if (ch.fermata) {
      const fs = fermataS(ch);
      glyph(FERMATA, ch.x, restY(st, fs) + shift(st, fs, ch.x), fill);
    }
    // Heads that sound turn accent (still open heads); the whole chord stays lit through its fermata.
    for (const p of ch.heads) {
      if (p.flash <= 0) continue;
      const y = restY(st, p.s) + shift(st, p.s, p.x);
      const a = (inQuiet(p.x, y) ? 0.4 : 0.8) * p.flash;
      glyph(WHOLE, p.x, y, `rgba(${ACCENT[0]},${ACCENT[1]},${ACCENT[2]},${a.toFixed(3)})`);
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
    advance();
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

  /* Notes that sound one at a time. Each move is a segment; every head within the radius of it
     that the same pointer or finger was not already over plays, in the order the segment reaches
     them. The final chord is one target, the column from its lowest head to its highest: crossing
     it anywhere plays the chord once, rolled. Sources: "m" for a mouse or pen, then one per finger. */
  const headY = (st: number, p: Placed) => restY(st, p.s) + (still ? 0 : shift(st, p.s, p.x));
  const overBy = new Map<string, Set<Placed>>();
  /** The nearest point of segment a-b to (px, py): its place t along the segment and the squared distance. */
  const nearest2 = (ax: number, ay: number, bx: number, by: number, px: number, py: number) => {
    const dx = bx - ax;
    const dy = by - ay;
    const l2 = dx * dx + dy * dy;
    const t = l2 ? clamp(((px - ax) * dx + (py - ay) * dy) / l2, 0, 1) : 0;
    return { t, d2: (ax + dx * t - px) ** 2 + (ay + dy * t - py) ** 2 };
  };
  /** How close the move (x0, y0) to (x1, y1) comes to the chord's column, and where along the move. */
  function nearChord(st: number, ch: ChordGlyph, x0: number, y0: number, x1: number, y1: number) {
    const ys = ch.heads.map((p) => headY(st, p));
    const top = Math.min(...ys);
    const bottom = Math.max(...ys);
    // Two segments that cross are at distance 0; otherwise the nearest pair has an end point in it.
    if ((x0 - ch.x) * (x1 - ch.x) <= 0 && x0 !== x1) {
      const t = (ch.x - x0) / (x1 - x0);
      const y = y0 + (y1 - y0) * t;
      if (y >= top && y <= bottom) return { t, d2: 0 };
    }
    const a = nearest2(ch.x, top, ch.x, bottom, x0, y0);
    const b = nearest2(ch.x, top, ch.x, bottom, x1, y1);
    const c = nearest2(x0, y0, x1, y1, ch.x, top);
    const d = nearest2(x0, y0, x1, y1, ch.x, bottom);
    return [
      { t: 0, d2: a.d2 },
      { t: 1, d2: b.d2 },
      c,
      d,
    ].reduce((m, v) => (v.d2 < m.d2 ? v : m));
  }
  function playNotes(key: string, x0: number, y0: number, x1: number, y1: number, ms: number, radius: number, now: number) {
    if (!onNote || !notesOn?.() || !onscreen) {
      overBy.delete(key);
      return;
    }
    const was = overBy.get(key);
    const dx = x1 - x0;
    const dy = y1 - y0;
    const len2 = dx * dx + dy * dy;
    const hits: { t: number; p: Placed; st: number; chord?: ChordGlyph }[] = [];
    const next = new Set<Placed>();
    const r2 = radius * radius;
    for (const sys of systems) {
      const ch = sys.chord;
      // The chord is remembered by its lowest head.
      const key0 = ch?.heads[0];
      if (ch && key0) {
        const near = nearChord(sys.staff, ch, x0, y0, x1, y1);
        if (near.d2 <= r2 && !was?.has(key0)) hits.push({ t: near.t, p: key0, st: sys.staff, chord: ch });
        if (nearChord(sys.staff, ch, x1, y1, x1, y1).d2 <= r2) next.add(key0);
      }
      for (const p of sys.notes) {
        const hy = headY(sys.staff, p);
        const t = len2 ? clamp(((p.x - x0) * dx + (hy - y0) * dy) / len2, 0, 1) : 1;
        const ex = x0 + dx * t - p.x;
        const ey = y0 + dy * t - hy;
        if (ex * ex + ey * ey <= r2 && !was?.has(p)) hits.push({ t, p, st: sys.staff });
        if ((x1 - p.x) ** 2 + (y1 - hy) ** 2 <= r2) next.add(p);
      }
    }
    overBy.set(key, next);
    // While a line or a run plays, only its playhead sounds and lights notes. The heads under the
    // pointer are still remembered, so when it ends a head already under the pointer waits to be left.
    if (playing && !finished(playing)) return;
    hits.sort((a, b) => a.t - b.t);
    // Notes reached later along one move follow at their place along it, so a fast sweep keeps its order.
    const spread = Math.min(Math.max(0, ms), 120);
    for (const { t, p, st, chord } of hits) {
      if (now - p.last < RETRIGGER_MS) continue;
      p.last = now;
      const delay = (t * spread) / 1000;
      const sounding = chord ? chord.heads : [p];
      if (chord) onChord?.(chord.heads.map((h) => h.hz), delay);
      else onNote(p.hz, delay);
      if (!still) {
        for (const h of sounding) {
          h.flash = 1;
          const w = lineOf(st, h.s);
          if (w) pluck(w, h.x, maxAmp() * 0.3, Math.round(delay / STEP));
        }
      }
    }
  }

  /* Lines: a staff, or a run from a clef, played as music. The synth holds the schedule; the playhead
     here only follows the same clock each frame and lights the note that is sounding. */
  const now = () => clock?.() ?? performance.now() / 1000;
  /** Whether the line has played its last note, or held its final chord through the fermata (its tail may still ring). */
  const finished = (pl: Playhead) => pl.line.done() || now() >= pl.line.end;
  /** The staff whose band holds the canvas point, or -1. The band rides the outer lines' displacement. */
  function bandAt(x: number, y: number): number {
    for (const sys of systems) {
      const top = waves[sys.staff * 5];
      const bottom = waves[sys.staff * 5 + 4];
      if (!top || !bottom) continue;
      const t = top.y + (still ? 0 : at(top.u, x)) - BAND_PAD;
      const b = bottom.y + (still ? 0 : at(bottom.u, x)) + BAND_PAD;
      if (y >= t && y <= b) return sys.staff;
    }
    return -1;
  }
  /** A staff's clef hit box in canvas px: the glyph's bounds riding its line, padded to CLEF_TARGET. */
  function clefBox(sys: System) {
    const cx = sys.left + 0.1 * gap;
    const fy = restY(sys.staff, 6) + (still ? 0 : shift(sys.staff, 6, cx + gap));
    const l = cx + CLEF_BOX.l * gap;
    const r = cx + CLEF_BOX.r * gap;
    const t = fy + CLEF_BOX.t * gap;
    const b = fy + CLEF_BOX.b * gap;
    const px = Math.max(0, (CLEF_TARGET - (r - l)) / 2);
    const py = Math.max(0, (CLEF_TARGET - (b - t)) / 2);
    return { l: l - px, r: r + px, t: t - py, b: b + py };
  }
  /** The staff whose clef holds the canvas point, or -1. */
  function clefHit(x: number, y: number): number {
    for (const sys of systems) {
      const c = clefBox(sys);
      if (x >= c.l && x <= c.r && y >= c.t && y <= c.b) return sys.staff;
    }
    return -1;
  }
  /** The clef's tint toward accent: full while its run plays, part way under the pointer. */
  function clefTint(st: number): number {
    if (playing?.clef && playing.staff === st && !finished(playing)) return 1;
    return hoverClef === st ? CLEF_HOVER : 0;
  }
  /** Redraws now when the loop is not running (a tint changed); a running loop draws next frame. */
  function refresh() {
    if (!running) draw();
  }
  function stopLine() {
    clearTimeout(endTimer);
    const was = playing;
    playing?.line.stop();
    playing = null;
    if (was?.clef) refresh();
  }
  /** Plays a staff's bars for its band (clef false): the bars drawn on it, and on the last staff the
      whole coda (its dominant bar sounds behind the cut). Or from its clef: every bar from its first to
      the end of the coda. The same source again stops it; another takes over. */
  function play(st: number, clef: boolean) {
    if (!onLine || !notesOn?.() || !onscreen) return;
    const was = playing && !finished(playing) ? playing : null;
    stopLine();
    if (was && was.staff === st && was.clef === clef) return;
    const sys = systems[st];
    if (!sys?.notes.length) return;
    const { steps, order } = stepsOf(barsOf(sys, clef));
    const line = onLine(steps, { staff: st, clef });
    if (!line) return;
    playing = { staff: st, clef, order, line, idx: -1 };
    if (clef) {
      refresh();
      // Under reduced motion no frame loop runs, so one redraw takes the tint off at the end.
      if (still) endTimer = window.setTimeout(refresh, Math.max(0, line.end - now()) * 1000 + 50);
    }
    wake();
  }
  /** The score bars a staff's band or its clef plays, in order. */
  function barsOf(sys: System, clef: boolean): number[] {
    if (clef) return range(sys.bar0, parsed.length);
    return [...range(sys.bar0, sys.bar0 + sys.starts.length), ...(sys.chord ? range(EXCERPT, parsed.length) : [])];
  }
  const playStaff = (st: number) => play(st, false);
  const playClef = (st: number) => play(st, true);
  /** Called each frame: flashes and plucks the note of the line that is sounding now, if it is drawn.
      A chord lights every head and holds them lit through its fermata. While a bar that is not drawn
      plays, the cut before the final chord stays lit instead. */
  function advance() {
    if (!playing) return;
    if (!notesOn?.()) {
      stopLine();
      return;
    }
    const { line, order } = playing;
    const t = now();
    if (line.done() || t >= line.end) {
      playing = null;
      return;
    }
    let i = playing.idx;
    while (i + 1 < line.onsets.length && (line.onsets[i + 1] ?? Infinity) <= t + 1e-6) i++;
    if (i < 0) return;
    const fresh = i > playing.idx;
    playing.idx = i;
    const o = order[i];
    const where = o ? barAt[o.bar] : undefined;
    const sys = where ? systems[where.staff] : undefined;
    if (!o || !where || !sys) {
      for (const s of systems) if (s.cut) s.cut.flash = 1;
      return;
    }
    const lit = o.j < 0 ? (sys.chord?.heads ?? []) : [sys.notes[where.start + o.j]];
    for (const p of lit) {
      if (!p) continue;
      p.flash = 1;
      const w = lineOf(where.staff, p.s);
      if (w && fresh) pluck(w, p.x, maxAmp() * 0.22);
    }
  }

  /* What a click or tap may land on to play: something in the hero or the figures that is not a
     control, not inside one, and not text (the headline, the program line, a figure), and not the end
     of a selection. A clef also plays through text and through the portrait, where it shows. */
  const CONTROLS = "a, button, input, select, textarea, label, summary, [role=button], [contenteditable], .bach-bubble";
  const UNDER_CLEF = ".hero-portrait";
  function overText(el: Element, cx: number, cy: number): boolean {
    for (const n of Array.from(el.childNodes)) {
      if (n.nodeType !== Node.TEXT_NODE || !n.textContent?.trim()) continue;
      const range = document.createRange();
      range.selectNodeContents(n);
      for (const b of Array.from(range.getClientRects())) {
        if (cx >= b.left - 2 && cx <= b.right + 2 && cy >= b.top - 2 && cy <= b.bottom + 2) return true;
      }
    }
    return false;
  }
  function playable(target: EventTarget | null, cx: number, cy: number, clef = false): boolean {
    if (!(target instanceof Element) || !host.contains(target)) return false;
    const control = target.closest(CONTROLS);
    if (control && !(clef && control.matches(UNDER_CLEF))) return false;
    if (!clef && overText(target, cx, cy)) return false;
    const sel = window.getSelection();
    return !sel || sel.isCollapsed || !sel.toString().trim();
  }
  /** The clef a click at viewport (cx, cy) on target would play, or -1. */
  function clefUnder(target: EventTarget | null, cx: number, cy: number): number {
    if (!onLine || !notesOn?.() || !onscreen) return -1;
    const { x, y, inside } = toLocal(cx, cy);
    const st = inside ? clefHit(x, y) : -1;
    return st >= 0 && playable(target, cx, cy, true) ? st : -1;
  }
  /** Plays the clef or else the staff under a click or tap at viewport (cx, cy), if the target allows it. */
  function playAt(target: EventTarget | null, cx: number, cy: number) {
    if (!onLine || !notesOn?.() || !onscreen) return;
    const c = clefUnder(target, cx, cy);
    if (c >= 0) return playClef(c);
    if (!playable(target, cx, cy)) return;
    const { x, y, inside } = toLocal(cx, cy);
    const st = inside ? bandAt(x, y) : -1;
    if (st >= 0) playStaff(st);
  }
  const clefAt = (cx: number, cy: number) => clefUnder(document.elementFromPoint(cx, cy), cx, cy) >= 0;

  // For QA (qa/sound.mjs): the noteheads' centres, each staff's click band and pitches, each clef's
  // hit box and the pitches it plays, in viewport coordinates; and what is playing.
  Object.defineProperty(canvas, "notePositions", {
    configurable: true,
    value: () => {
      const r = canvas.getBoundingClientRect();
      return systems.flatMap((sys) =>
        headsOf(sys).map((p) => ({ staff: sys.staff, x: r.left + p.x, y: r.top + headY(sys.staff, p), hz: p.hz, chord: !!sys.chord?.heads.includes(p) })),
      );
    },
  });
  Object.defineProperty(canvas, "staffBands", {
    configurable: true,
    value: () => {
      const r = canvas.getBoundingClientRect();
      return systems.map((sys) => ({
        staff: sys.staff,
        t: r.top + (waves[sys.staff * 5]?.y ?? 0) - BAND_PAD,
        b: r.top + (waves[sys.staff * 5 + 4]?.y ?? 0) + BAND_PAD,
        bars: [sys.bar0, sys.bar0 + sys.starts.length],
        coda: !!sys.chord,
        hz: flat(stepsOf(barsOf(sys, false)).steps),
      }));
    },
  });
  Object.defineProperty(canvas, "clefBoxes", {
    configurable: true,
    value: () => {
      const r = canvas.getBoundingClientRect();
      return systems.map((sys) => {
        const c = clefBox(sys);
        return {
          staff: sys.staff,
          l: r.left + c.l,
          t: r.top + c.t,
          r: r.left + c.r,
          b: r.top + c.b,
          bar0: sys.bar0,
          hz: flat(stepsOf(barsOf(sys, true)).steps),
        };
      });
    },
  });
  Object.defineProperty(canvas, "playingStaff", {
    configurable: true,
    value: () => (playing && !playing.clef && !finished(playing) ? playing.staff : -1),
  });
  Object.defineProperty(canvas, "playingClef", {
    configurable: true,
    value: () => (playing && playing.clef && !finished(playing) ? playing.staff : -1),
  });
  // The coda as drawn, in viewport coordinates: the cut, the chord's heads, the fermata's centre and
  // the final bar line; the chord's box at rest (heads, ledger lines and fermata) and the lane from the
  // cut to the final bar line, top line to bottom line; how lit the chord's heads and the cut are now (0 to 1).
  Object.defineProperty(canvas, "coda", {
    configurable: true,
    value: () => {
      const r = canvas.getBoundingClientRect();
      const sys = systems.find((s) => s.chord);
      const ch = sys?.chord;
      if (!sys || !ch) return null;
      const st = sys.staff;
      const box = chordBox(sys);
      const cut = sys.cut?.x ?? ch.x;
      return {
        staff: st,
        cut: sys.cut ? [r.left + sys.cut.x, r.left + sys.cut.x + CUT_GAP * gap] : null,
        heads: ch.heads.map((p) => ({ x: r.left + p.x, y: r.top + headY(st, p), hz: p.hz, s: p.s })),
        fermata: ch.fermata ? { x: r.left + ch.x, y: r.top + restY(st, fermataS(ch)) - 0.5 * gap } : null,
        end: r.left + sys.end,
        topLine: r.top + restY(st, 8),
        box: box && { l: r.left + box.l, t: r.top + box.t, r: r.left + box.r, b: r.top + box.b },
        lane: { l: r.left + cut - 0.6, t: r.top + restY(st, 8), r: r.left + sys.end, b: r.top + restY(st, 0) },
        gap,
        lit: Math.min(...ch.heads.map((p) => p.flash)),
        cutLit: sys.cut?.flash ?? 0,
      };
    },
  });
  // Each staff's whole drawing at rest, in viewport coordinates (systemBox).
  Object.defineProperty(canvas, "staffBoxes", {
    configurable: true,
    value: () => {
      const r = canvas.getBoundingClientRect();
      return systems.map((sys) => {
        const b = systemBox(sys);
        return { staff: sys.staff, l: r.left + b.l, t: r.top + b.t, r: r.left + b.r, b: r.top + b.b };
      });
    },
  });
  Object.defineProperty(canvas, "clefTint", {
    configurable: true,
    value: (st: number) => clefTint(st),
  });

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

  /* Mouse and pen: hover plays notes and strums, a click on a clef or a staff plays. With a mouse
     and sound on, the cursor becomes a pointer over a clef or band that would play, and a clef under
     it tints. */
  let mouse: { x: number; y: number; t: number } | null = null;
  let press: { x: number; y: number } | null = null;
  let pointing = false;
  const point = (on: boolean) => {
    if (on === pointing) return;
    pointing = on;
    host.style.cursor = on ? "pointer" : "";
  };
  const hover = (st: number) => {
    if (st === hoverClef) return;
    hoverClef = st;
    refresh();
  };
  const onPointerMove = (e: PointerEvent) => {
    if (e.pointerType === "touch") return;
    if (!onscreen) {
      mouse = null;
      return;
    }
    const { x, y, inside } = toLocal(e.clientX, e.clientY);
    const near = mouse && (inside || (mouse.y >= 0 && mouse.y <= height));
    if (near && mouse && !still) sweep(mouse.x, mouse.y, x, y, e.timeStamp - mouse.t);
    if (inside || near) playNotes("m", mouse?.x ?? x, mouse?.y ?? y, x, y, mouse ? e.timeStamp - mouse.t : 0, HIT_RADIUS, e.timeStamp);
    else overBy.delete("m");
    mouse = { x, y, t: e.timeStamp };
    const mouseOn = e.pointerType === "mouse" && inside;
    const clef = mouseOn ? clefUnder(e.target, e.clientX, e.clientY) : -1;
    hover(clef);
    point(clef >= 0 || (mouseOn && !!onLine && !!notesOn?.() && bandAt(x, y) >= 0 && playable(e.target, e.clientX, e.clientY)));
  };
  const onPointerOut = (e: PointerEvent) => {
    if (!e.relatedTarget) {
      mouse = null;
      overBy.delete("m");
      point(false);
      hover(-1);
    }
  };
  const onPointerDown = (e: PointerEvent) => {
    press = e.pointerType === "touch" ? null : { x: e.clientX, y: e.clientY };
  };
  let lastTouch = -Infinity;
  const onClick = (e: MouseEvent) => {
    // Touch plays lines from its own tap test below; the click a tap synthesises is not a second one.
    if ((e as PointerEvent).pointerType === "touch" || e.timeStamp - lastTouch < 800) return;
    const p = press;
    press = null;
    if (e.button !== 0 || !p || Math.hypot(e.clientX - p.x, e.clientY - p.y) > CLICK_MOVE) return;
    playAt(e.target, e.clientX, e.clientY);
  };

  /* Touch: a tap plucks the nearest string and plays the staff under it; a drag strums whatever it
     crosses, plays the notes it passes, and a sideways drag along a staff keeps exciting the line
     under the finger. A touch turns into a drag once it has moved TAP_MOVE px. */
  type Finger = { x: number; y: number; t: number; slide: number; x0: number; y0: number; t0: number; target: EventTarget | null; drag: boolean };
  const fingers = new Map<number, Finger>();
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
    for (const t of Array.from(e.changedTouches)) {
      const { x, y, inside } = toLocal(t.clientX, t.clientY);
      if (!inside) continue;
      fingers.set(t.identifier, { x, y, t: e.timeStamp, slide: 0, x0: x, y0: y, t0: e.timeStamp, target: t.target, drag: false });
      if (still) continue;
      const { w, d } = nearest(y);
      const reach = Math.max(14, gap * 1.2);
      if (w && d < reach) pluck(w, x, maxAmp() * 0.7 * (1 - d / (reach * 1.5)) * (y >= w.y ? 1 : -1));
    }
  };
  const onTouchMove = (e: TouchEvent) => {
    for (const t of Array.from(e.changedTouches)) {
      const f = fingers.get(t.identifier);
      if (!f) continue;
      const { x, y } = toLocal(t.clientX, t.clientY);
      const ms = e.timeStamp - f.t;
      if (!still) sweep(f.x, f.y, x, y, ms);
      if (f.drag) playNotes(`t${t.identifier}`, f.x, f.y, x, y, ms, TOUCH_RADIUS, e.timeStamp);
      else if (Math.hypot(x - f.x0, y - f.y0) >= TAP_MOVE) {
        // Now a drag: the notes from where the finger came down to here play, in order.
        f.drag = true;
        playNotes(`t${t.identifier}`, f.x0, f.y0, x, y, e.timeStamp - f.t0, TOUCH_RADIUS, e.timeStamp);
      }
      const dx = x - f.x;
      if (!still && Math.abs(dx) > 3) {
        const { w, d } = nearest(y);
        if (w && d < gap * 0.6 && e.timeStamp - f.slide > 45) {
          const amp = Math.min(maxAmp() * 0.55, Math.abs(dx) * 0.35 + 1.5) * (y >= w.y ? 1 : -1);
          pluck(w, x, amp);
          f.slide = e.timeStamp;
        }
      }
      f.x = x;
      f.y = y;
      f.t = e.timeStamp;
    }
  };
  const onTouchEnd = (e: TouchEvent) => {
    lastTouch = e.timeStamp;
    for (const t of Array.from(e.changedTouches)) {
      const f = fingers.get(t.identifier);
      fingers.delete(t.identifier);
      overBy.delete(`t${t.identifier}`);
      if (!f || f.drag || e.type !== "touchend" || e.timeStamp - f.t0 > TAP_MS) continue;
      const { x, y } = toLocal(t.clientX, t.clientY);
      if (Math.hypot(x - f.x0, y - f.y0) >= TAP_MOVE) continue;
      playAt(f.target, t.clientX, t.clientY);
    }
  };

  const passive = { passive: true } as const;
  window.addEventListener("pointermove", onPointerMove, passive);
  window.addEventListener("pointerout", onPointerOut, passive);
  window.addEventListener("pointerdown", onPointerDown, passive);
  window.addEventListener("click", onClick, passive);
  window.addEventListener("touchstart", onTouchStart, passive);
  window.addEventListener("touchmove", onTouchMove, passive);
  window.addEventListener("touchend", onTouchEnd, passive);
  window.addEventListener("touchcancel", onTouchEnd, passive);

  const io = new IntersectionObserver(([entry]) => {
    onscreen = !!entry?.isIntersecting;
    if (onscreen) wake();
    else {
      // Scrolled away: a line keeps playing (it is scheduled on the audio clock, and advance() catches
      // the playhead up on return), but no pointer is over anything any more.
      overBy.clear();
      point(false);
      hover(-1);
    }
  });
  io.observe(host);
  const onVisibility = () => {
    visible = document.visibilityState === "visible";
    if (visible) wake();
  };
  document.addEventListener("visibilitychange", onVisibility);

  return {
    playStaff,
    playClef,
    clefAt,
    stop: () => {
      stopLine();
      cancelAnimationFrame(frame);
      ro.disconnect();
      dprQuery?.removeEventListener("change", onDpr);
      io.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerout", onPointerOut);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("click", onClick);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("touchcancel", onTouchEnd);
      point(false);
    },
  };
}
