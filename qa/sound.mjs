// The sounding staves (Hero.tsx, src/lib/strings.ts, src/lib/sound.ts): four staves, three behind the
// hero and the fourth with the figures band (through the row of tiles from 1024px, under the two rows
// below it), two bars a staff at 1280 and one at 390. Playwright cannot hear, so an
// AudioContext spy records every AudioContext created (and whether it was made synchronously inside
// the click that turned sound on, which iOS Safari needs), every oscillator started, with its
// frequency and scheduled onset on the AudioContext clock, and every oscillator stop.
// Three interactions. Hover (or a touch drag) plays single notes as each notehead is crossed. A click
// (or a tap) on a staff's band plays that staff's notes in order as music, a sixteenth apart at
// crotchet = 72 (208 ms), scheduled on the audio clock. A click on a staff's clef plays from that
// staff's first drawn bar to the end of the excerpt and its coda (clef 1: all 8 bars, 128 notes, then
// Bach's closing bars 41 and 42: 16 sixteenths over the D pedal and the final chord of three notes, 147
// in all), in one run on the same clock. The same clef or staff again stops it, another clef or staff
// takes over, and turning sound off stops it. Scrolling the score away does not stop it.
// The cadence: the last four sixteenths before the chord broaden (by at most 15 percent), a breath of
// about one sixteenth follows, and the chord is rolled from its lowest note up, 40 to 60 ms apart, its
// envelope peaks together no higher than one hovered note's. The final chord is drawn at the end of
// staff 4 after a cut, with a fermata; hovering it plays it rolled, and the playhead holds it lit.
// Checks, at 1280 with and without reduced motion: nothing is created or played before the toggle;
// hovering bar 1's first four noteheads plays G2 D3 B3 A3 one at a time, in order; a note does not
// repeat while the pointer rests on it; a click on staff 1's band schedules exactly staff 1's notes in
// score order, onsets 208 +- 5 ms apart; a second click cancels or fades every note; a click on
// another staff takes over; a click on the headline text or the Apply button plays nothing; turning
// sound off stops a line, scrolling away does not; with sound off nothing plays. Clefs, at 1280: four bands of
// two bars; hovering a clef shows the pointer and tints it; clef 1 schedules all 147 notes in score
// order, 208 +- 5 ms apart up to the cadence, and its clef stays accent; a second click cancels every
// future note, the coda's included; while it plays, a sweep across staff 2's noteheads schedules no
// notes of its own, and once it is stopped hovering plays single notes again; clef 2
// takes over from clef 1 and plays from staff 2's first drawn bar to the end (through the portrait,
// whose bubble stays shut), clefs 3 and 4 likewise; a staff band takes over from the whole run; staff
// 4, behind the figures, plays notes on hover and its line on a click. At 390: a tap on a staff plays
// its line, a second tap stops it, a drag across notes plays them singly, a tap on clef 1 plays all 8
// bars (4 drawn) and the coda, staff 4 shows the final chord after bar 4, and clef 4 plays through to
// it; a tap on staff 4 plays bar 4 and the coda, and the chord stays lit through the fermata. At 390,
// 768, 1024, 1280, 1440 and 1536 the four staves are evenly spaced and the coda stands clear of the
// figure tiles (see the check near the end). Shift and Enter on the toggle plays the whole excerpt
// and stops it, and the ?audiodebug=1 overlay names what plays; the toggle works from the keyboard,
// has a 44px target, passes contrast in both states, and at 375x667 the program line stays above the
// fold. Results go to qa/sound.json.
// Usage: QA_ORIGIN=http://localhost:4178 node qa/sound.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { ensureServer, gotoRoute, here, launch, newPage, root, settle, urlFor } from "./lib.mjs";

const stop = await ensureServer();
const browser = await launch();
const checks = [];
const check = (name, ok, detail) => {
  checks.push({ name, ok: Boolean(ok), detail });
  console.log(`${ok ? "pass" : "FAIL"}  ${name}${detail !== undefined ? `: ${typeof detail === "string" ? detail : JSON.stringify(detail)}` : ""}`);
};

const SPY = () => {
  window.__audio = { contexts: 0, ctorInClick: [], resumeInClick: [], notes: [], stops: [] };
  // Inside a click listener, synchronously: between the window capture and bubble listeners, and with
  // window.event set, which it is not in a microtask or after an await.
  let clicking = false;
  window.addEventListener("click", () => (clicking = true), true);
  window.addEventListener("click", () => (clicking = false), false);
  const inClick = () => clicking && window.event?.type === "click";
  const Orig = window.AudioContext;
  if (Orig) {
    const resume = Orig.prototype.resume;
    Orig.prototype.resume = function (...a) {
      window.__audio.resumeInClick.push(inClick());
      return resume.apply(this, a);
    };
    window.AudioContext = class extends Orig {
      constructor(...a) {
        super(...a);
        window.__audio.contexts++;
        window.__audio.ctx = this;
        window.__audio.ctorInClick.push(inClick());
      }
    };
  }
  const ids = new WeakMap();
  let next = 0;
  const idOf = (o) => (ids.has(o) ? ids.get(o) : (ids.set(o, ++next), next));
  const start = OscillatorNode.prototype.start;
  OscillatorNode.prototype.start = function (when = 0, ...a) {
    window.__audio.notes.push({ id: idOf(this), hz: Math.round(this.frequency.value * 100) / 100, when, now: this.context.currentTime, wall: performance.now() });
    return start.call(this, when, ...a);
  };
  // Envelope peaks: the synth's only linear ramps are its envelopes' attacks.
  window.__audio.ramps = [];
  const ramp = AudioParam.prototype.linearRampToValueAtTime;
  AudioParam.prototype.linearRampToValueAtTime = function (value, when) {
    window.__audio.ramps.push({ value, when });
    return ramp.call(this, value, when);
  };
  const stopFn = OscillatorNode.prototype.stop;
  OscillatorNode.prototype.stop = function (when = 0, ...a) {
    window.__audio.stops.push({ id: idOf(this), when, now: this.context.currentTime, wall: performance.now() });
    return stopFn.call(this, when, ...a);
  };
  // Links in the hero go nowhere during the test, so a click on Apply stays on the page.
  document.addEventListener("click", (e) => {
    if (e.target instanceof Element && e.target.closest("a") && window.__holdLinks) e.preventDefault();
  }, true);
};

const hz = (name) => {
  const m = /^([A-G])(#)?(\d)$/.exec(name);
  const midi = 12 * (Number(m[3]) + 1) + { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1]] + (m[2] ? 1 : 0);
  return Math.round(440 * 2 ** ((midi - 69) / 12) * 100) / 100;
};
// The excerpt, bar by bar, then the coda, from the score itself (src/content/score.ts). A chord bar
// ({ chord: [...] }) is one step of the line and sounds as its notes, lowest first.
const scoreSrc = readFileSync(join(root, "src/content/score.ts"), "utf8");
const [excerptSrc, codaSrc] = scoreSrc.split(/\bcoda\s*:/);
const barsIn = (src) =>
  [...src.matchAll(/(chord:\s*)?\[((?:\s*"[A-G]#?\d",?)+)\s*\]/g)].map((m) => ({ chord: !!m[1], hz: [...m[2].matchAll(/"([A-G]#?\d)"/g)].map((x) => hz(x[1])) }));
const scoreBars = barsIn(excerptSrc).map((b) => b.hz);
const codaBars = barsIn(codaSrc);
const chordHz = codaBars.find((b) => b.chord).hz;
const codaHz = codaBars.flatMap((b) => b.hz);
const fromBar = (bar) => [...scoreBars.slice(bar).flat(), ...codaHz];
const CODA_NOTES = codaHz.length; // 16 + 3
const ALL = 128 + CODA_NOTES;
const firstNames = ["G2", "D3", "B3", "A3"];
const firstFour = firstNames.map(hz); // 98, 146.83, 246.94, 220
const STEP_MS = (60 / 72 / 4) * 1000; // 208.3
const r2 = (f) => Math.round(f * 100) / 100;
const same = (a, b) => a.length === b.length && a.every((f, i) => Math.abs(f - b[i]) < 0.02);
const gapsMs = (ns) => ns.slice(1).map((n, i) => Math.round((n.when - ns[i].when) * 10000) / 10);
const steady = (ns) => ns.length > 1 && gapsMs(ns).every((g) => Math.abs(g - STEP_MS) <= 5);
/** A line ending in the final chord: steady sixteenths, then the broadening, the breath and the roll. */
function cadence(ns) {
  const n = chordHz.length;
  const chord = ns.slice(-n);
  const body = ns.slice(0, -n);
  const rit = gapsMs(body.slice(-5)); // the last four sixteenths' own lengths, but the last
  const breathGap = Math.round((chord[0].when - body.at(-1).when) * 10000) / 10;
  const roll = gapsMs(chord);
  const ok =
    steady(body.slice(0, -4)) &&
    rit.every((g, i) => g >= STEP_MS - 1 && g <= STEP_MS * 1.15 + 1 && (i === 0 || g >= rit[i - 1] - 0.5)) &&
    breathGap >= STEP_MS * 1.95 &&
    breathGap <= STEP_MS * 2.25 &&
    same(chord.map((x) => x.hz), chordHz) &&
    chord.every((x, i) => i === 0 || x.hz > chord[i - 1].hz) &&
    roll.every((g) => g >= 40 && g <= 60);
  return { ok, detail: { ritMs: rit, lastToChordMs: breathGap, breathMs: Math.round(breathGap - rit.at(-1)), rollMs: roll, chord: chord.map((x) => x.hz) } };
}
/** The run is the score's from a bar to the end, and its timing is the cadence's. */
const wholeRun = (ns, bar) => same(ns.map((n) => n.hz), fromBar(bar)) && cadence(ns).ok;

async function ready(page) {
  await page.waitForFunction(() => typeof document.querySelector(".strings")?.staffBands === "function", null, { timeout: 15000 });
  await page.waitForTimeout(300);
}
const heads = (page) => page.evaluate(() => document.querySelector(".strings").notePositions());
const bands = (page) => page.evaluate(() => document.querySelector(".strings").staffBands());
const playingStaff = (page) => page.evaluate(() => document.querySelector(".strings").playingStaff());
const playingClef = (page) => page.evaluate(() => document.querySelector(".strings").playingClef());
const clefTint = (page, staff) => page.evaluate((st) => document.querySelector(".strings").clefTint(st), staff);
const clefs = (page) => page.evaluate(() => document.querySelector(".strings").clefBoxes());
const centre = (c) => ({ x: (c.l + c.r) / 2, y: (c.t + c.b) / 2 });
const bubbleOpen = (page) => page.evaluate(() => document.querySelector(".bach-bubble").hasAttribute("data-open"));
/** Scrolls so the box is in the middle of the viewport, then returns the clef boxes again. */
async function scrollToClef(page, staff) {
  await page.evaluate((st) => {
    const c = document.querySelector(".strings").clefBoxes()[st];
    window.scrollBy(0, (c.t + c.b) / 2 - innerHeight / 2);
  }, staff);
  await page.waitForTimeout(350);
  return clefs(page);
}
const clear = (page) => page.evaluate(() => ((window.__audio.notes = []), (window.__audio.stops = [])));
/** Waits until the audio clock is running (headless Chrome takes a moment to start the device). */
const clockRuns = (page) => page.waitForFunction(() => (window.__audio.ctx?.currentTime ?? 0) > 0.4, null, { timeout: 5000 }).catch(() => {});
const audio = (page) => page.evaluate(() => ({ notes: window.__audio.notes, stops: window.__audio.stops }));

/** A point on a staff's band, on its middle line, where a click lands on the hero itself: not a control, not text. */
const spot = (page, staff) =>
  page.evaluate((staff) => {
    const band = document.querySelector(".strings").staffBands()[staff];
    const controls = "a, button, input, select, textarea, label, summary, [role=button], [contenteditable], .bach-bubble";
    const onText = (el, x, y) =>
      [...el.childNodes].some((n) => {
        if (n.nodeType !== 3 || !n.textContent.trim()) return false;
        const r = document.createRange();
        r.selectNodeContents(n);
        return [...r.getClientRects()].some((b) => x >= b.left - 4 && x <= b.right + 4 && y >= b.top - 4 && y <= b.bottom + 4);
      });
    const hero = document.querySelector(".score");
    const y = (band.t + band.b) / 2;
    for (let x = 6; x < innerWidth - 6; x += 4) {
      const el = document.elementFromPoint(x, y);
      if (el && hero.contains(el) && !el.closest(controls) && !onText(el, x, y)) return { x, y, on: el.className };
    }
    return null;
  }, staff);

/** Moves the mouse to (x, y), lets it settle, clears the spy, then clicks without moving. */
async function stillClick(page, p) {
  await page.mouse.move(p.x, p.y, { steps: 4 });
  await page.waitForTimeout(350);
  await clear(page);
  await page.mouse.down();
  await page.mouse.up();
}

/** Each line note ends (its earliest stop) by its own onset (cancelled) or within 350 ms of the stop (faded). */
function silenced(notes, stops, at) {
  return notes.every((n) => {
    const end = Math.min(...stops.filter((s) => s.id === n.id).map((s) => s.when));
    return end <= Math.max(n.when, at + 0.35);
  });
}

/** Moves the mouse through the centres of a staff's first four noteheads, from left of the first. */
async function hoverFour(page, staff = 0) {
  const of = async () => (await heads(page)).filter((h) => h.staff === staff);
  const [h0] = await of();
  await page.mouse.move(h0.x - 24, h0.y, { steps: 4 });
  await page.waitForTimeout(300);
  await clear(page);
  for (let i = 0; i < 4; i++) {
    const h = (await of())[i];
    await page.mouse.move(h.x, h.y, { steps: 3 });
    await page.waitForTimeout(140);
  }
  await page.waitForTimeout(200);
}

const timing = {};

for (const motion of ["no-preference", "reduce"]) {
  const page = await newPage(browser, 1280, { height: 800, reducedMotion: motion });
  await page.addInitScript(SPY);
  await gotoRoute(page, "/");
  await ready(page);
  const toggle = page.locator(".sound-toggle");
  const tag = `[${motion}]`;

  // Before the toggle: hover and a staff click do nothing at all.
  await hoverFour(page);
  const s0 = await spot(page, 0);
  await stillClick(page, s0);
  await page.waitForTimeout(300);
  await page.mouse.move(centre((await clefs(page))[0]).x, centre((await clefs(page))[0]).y, { steps: 4 });
  await page.waitForTimeout(200);
  const offCursor = await page.evaluate(() => document.querySelector(".score").style.cursor);
  await page.mouse.down();
  await page.mouse.up();
  await page.waitForTimeout(300);
  const before = await page.evaluate(() => ({ contexts: window.__audio.contexts, notes: window.__audio.notes.length }));
  check(`${tag} sound off: nothing is created or played by hover, a staff click or a clef click, and no pointer over a clef`, before.contexts === 0 && before.notes === 0 && offCursor === "", { ...before, cursor: offCursor });

  await toggle.click();
  await page.waitForTimeout(300);
  const state = await page.evaluate(() => ({
    pressed: document.querySelector(".sound-toggle").getAttribute("aria-pressed"),
    label: document.querySelector(".sound-toggle").textContent,
    ctorInClick: window.__audio.ctorInClick,
    resumeInClick: window.__audio.resumeInClick[0],
  }));
  await clockRuns(page);
  check(`${tag} toggle turns sound on`, state.pressed === "true" && state.label === "Sound on", state);
  check(`${tag} the AudioContext is made and resumed synchronously inside the click`, state.ctorInClick.length === 1 && state.ctorInClick[0] === true && state.resumeInClick === true, state);

  // Hover: single notes, one at a time, in order.
  await hoverFour(page);
  const hovered = (await audio(page)).notes;
  const hoverGaps = gapsMs(hovered);
  check(
    `${tag} hovering bar 1's first four noteheads plays ${firstNames.join(" ")} one at a time, in order`,
    same(hovered.map((n) => n.hz), firstFour) && hoverGaps.every((g) => g >= 60),
    { hz: hovered.map((n) => n.hz), onsetGapsMs: hoverGaps, clock: hovered.map((n) => Math.round(n.now * 1000)) },
  );
  if (motion === "no-preference") timing.hoverGapsMs = hoverGaps;
  check(`${tag} G2 is 98.00 Hz`, Math.abs((hovered[0]?.hz ?? 0) - 98) < 0.01, hovered[0]?.hz);

  // Resting on the last of them, with small moves past the 150 ms window: nothing new.
  const h3 = (await heads(page))[3];
  await clear(page);
  for (let i = 0; i < 3; i++) {
    await page.mouse.move(h3.x + 1 + i, h3.y + 1);
    await page.waitForTimeout(200);
  }
  const rest = (await audio(page)).notes.length;
  check(`${tag} a note does not repeat while the pointer stays on it`, rest === 0, rest);

  // A click on staff 1's band: exactly its notes, in score order, a sixteenth apart.
  const [b0, b1] = await bands(page);
  await stillClick(page, s0);
  await page.waitForTimeout(400);
  const line1 = (await audio(page)).notes;
  const gaps1 = gapsMs(line1);
  check(
    `${tag} a click on staff 1's band schedules exactly staff 1's ${b0.hz.length} notes in score order`,
    same(line1.map((n) => n.hz), b0.hz.map(r2)),
    { played: line1.length, expected: b0.hz.length, first: line1.slice(0, 4).map((n) => n.hz), at: s0 },
  );
  check(`${tag} onsets are ${STEP_MS.toFixed(1)} +- 5 ms apart on the AudioContext clock`, steady(line1), { min: Math.min(...gaps1), max: Math.max(...gaps1) });
  if (motion === "no-preference") timing.lineGapsMs = { min: Math.min(...gaps1), max: Math.max(...gaps1), notes: line1.length, leadMs: Math.round((line1[0].when - line1[0].now) * 1000) };
  check(`${tag} staff 1 is playing`, (await playingStaff(page)) === 0, await playingStaff(page));

  // The same staff again stops it: nothing new is scheduled, the rest is cancelled or faded.
  await page.waitForTimeout(500);
  await page.mouse.down();
  await page.mouse.up();
  await page.waitForTimeout(250);
  const after = await audio(page);
  const stopAt = Math.max(...after.stops.map((s) => s.now));
  const fresh = after.notes.length - line1.length;
  check(
    `${tag} a second click stops it: no new notes, every scheduled note cancelled or faded`,
    fresh === 0 && silenced(line1, after.stops, stopAt) && (await playingStaff(page)) === -1,
    { newNotes: fresh, cancelled: line1.filter((n) => after.stops.some((s) => s.id === n.id && s.when <= n.when)).length, of: line1.length },
  );

  // Another staff takes over.
  await page.waitForTimeout(300);
  await stillClick(page, s0);
  await page.waitForTimeout(400);
  const first = (await audio(page)).notes;
  const s1 = await spot(page, 1);
  await stillClick(page, s1);
  await page.waitForTimeout(400);
  const over = await audio(page);
  const tookOver = silenced(first, over.stops, Math.max(...over.stops.map((s) => s.now)));
  check(
    `${tag} a click on staff 2 stops staff 1 and plays staff 2`,
    tookOver && same(over.notes.map((n) => n.hz), b1.hz.map(r2)) && (await playingStaff(page)) === 1,
    { staff2: over.notes.length, expected: b1.hz.length, playing: await playingStaff(page) },
  );
  await page.mouse.down();
  await page.mouse.up();
  await page.waitForTimeout(300);

  // The headline text and the Apply button play nothing, even inside a band.
  const text = await page.evaluate(() => {
    const bs = document.querySelector(".strings").staffBands();
    const walker = document.createTreeWalker(document.querySelector(".hero-hook [aria-hidden]"), NodeFilter.SHOW_TEXT);
    let fallback = null;
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      if (!n.textContent.trim()) continue;
      const r = document.createRange();
      r.selectNodeContents(n);
      for (const b of r.getClientRects()) {
        const p = { x: b.left + Math.min(b.width / 2, 30), y: (b.top + b.bottom) / 2 };
        fallback ??= p;
        if (b.width > 10 && bs.some((s) => p.y >= s.t && p.y <= s.b)) return { ...p, inBand: true };
      }
    }
    return { ...fallback, inBand: false };
  });
  await stillClick(page, text);
  await page.waitForTimeout(400);
  const onText = (await audio(page)).notes.length;
  check(`${tag} a click on the headline text plays nothing`, onText === 0 && (await playingStaff(page)) === -1, { notes: onText, inBand: text.inBand });

  await page.evaluate(() => (window.__holdLinks = true));
  const apply = await page.evaluate(() => {
    const a = [...document.querySelectorAll(".hero-actions a")].find((e) => /apply/i.test(e.textContent));
    const r = a.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  });
  await stillClick(page, apply);
  await page.waitForTimeout(400);
  const onApply = (await audio(page)).notes.length;
  const url = page.url();
  check(`${tag} a click on the Apply button plays nothing`, onApply === 0 && (await playingStaff(page)) === -1 && !/apply/.test(url), { notes: onApply, url });

  // Clefs. Four staves of two bars each, staff 4 behind the figures.
  const bs4 = await bands(page);
  check(
    `${tag} four staves, two bars each: bars 1-2, 3-4, 5-6, 7-8, and the final chord after the cut on staff 4 only`,
    bs4.length === 4 && bs4.every((b, i) => b.bars[0] === 2 * i && b.bars[1] === 2 * i + 2 && b.coda === (i === 3) && b.hz.length === 32 + (i === 3 ? CODA_NOTES : 0)),
    bs4.map((b) => [...b.bars, b.coda]),
  );
  let cs = await clefs(page);
  check(`${tag} every clef's hit box is at least 44 x 44`, cs.length === 4 && cs.every((c) => c.r - c.l >= 44 && c.b - c.t >= 44), cs.map((c) => [Math.round(c.r - c.l), Math.round(c.b - c.t)]));
  await page.mouse.move(centre(cs[0]).x, centre(cs[0]).y, { steps: 4 });
  await page.waitForTimeout(250);
  const hov = await page.evaluate(() => ({ cursor: document.querySelector(".score").style.cursor, tint: document.querySelector(".strings").clefTint(0) }));
  check(`${tag} hovering clef 1 shows the pointer cursor and tints the clef toward accent`, hov.cursor === "pointer" && hov.tint > 0 && hov.tint < 1, hov);

  await stillClick(page, centre(cs[0]));
  await page.waitForTimeout(400);
  const all = (await audio(page)).notes;
  const allGaps = gapsMs(all);
  check(
    `${tag} a click on clef 1 schedules all ${ALL} notes, the excerpt then the coda, in score order`,
    all.length === ALL && same(all.map((n) => n.hz), fromBar(0)),
    { played: all.length, first: all.slice(0, 4).map((n) => n.hz), last: all.slice(-4).map((n) => n.hz) },
  );
  const bodyGaps = gapsMs(all.slice(0, -(chordHz.length + 4)));
  check(`${tag} the whole run's onsets are ${STEP_MS.toFixed(1)} +- 5 ms apart on the AudioContext clock up to the cadence`, steady(all.slice(0, -(chordHz.length + 4))), { min: Math.min(...bodyGaps), max: Math.max(...bodyGaps), spanS: Math.round((all.at(-1).when - all[0].when) * 100) / 100 });
  const cad = cadence(all);
  check(
    `${tag} the run ends with the dominant bar, a gentle broadening, a breath of about a sixteenth, then the final chord (${chordHz.join(" ")}) rolled low to high, 40 to 60 ms apart`,
    cad.ok && same(all.slice(-CODA_NOTES).map((n) => n.hz), codaHz),
    cad.detail,
  );
  const chordStarts = all.slice(-chordHz.length).map((n) => n.when);
  const peaksOf = (whens) =>
    whens.map((w) => Math.max(0, ...window_ramps.filter((r) => r.when > w && r.when < w + 0.1).map((r) => r.value)));
  const window_ramps = await page.evaluate(() => window.__audio.ramps);
  const chordPeaks = peaksOf(chordStarts);
  const notePeak = Math.max(...peaksOf(hovered.map((n) => n.when)));
  const chordSum = chordPeaks.reduce((a, b) => a + b, 0);
  check(`${tag} the final chord's envelope peaks together are no higher than one hovered note's`, chordPeaks.every((p) => p > 0) && chordSum <= notePeak + 1e-6, { chordPeaks: chordPeaks.map((p) => Math.round(p * 1000) / 1000), sum: Math.round(chordSum * 1000) / 1000, notePeak });
  if (motion === "no-preference") {
    timing.runGapsMs = { min: Math.min(...bodyGaps), max: Math.max(...bodyGaps), notes: all.length };
    timing.cadence = cad.detail;
    timing.chordPeaks = { each: chordPeaks, sum: chordSum, notePeak };
  }
  const runState = { clef: await playingClef(page), staff: await playingStaff(page), tint: await clefTint(page, 0) };
  check(`${tag} clef 1 is playing and stays accent`, runState.clef === 0 && runState.staff === -1 && runState.tint === 1, runState);

  // While the run plays, a sweep across staff 2's noteheads plays nothing of its own: only the
  // playhead sounds. Then back to clef 1, still, for the click that stops the run.
  const heads2 = (await heads(page)).filter((h) => h.staff === 1).slice(0, 8);
  await page.mouse.move(heads2[0].x - 24, heads2[0].y, { steps: 6 });
  for (const h of heads2) await page.mouse.move(h.x, h.y, { steps: 3 });
  await page.waitForTimeout(250);
  const swept = (await audio(page)).notes.length;
  check(`${tag} during clef 1's run, a sweep across 8 of staff 2's noteheads schedules no notes beyond the run's own`, swept === all.length && (await playingClef(page)) === 0, { notes: swept, run: all.length });
  await page.mouse.move(centre(cs[0]).x, centre(cs[0]).y, { steps: 6 });
  await page.waitForTimeout(300);
  const pressAt = await page.evaluate(() => performance.now());
  await page.mouse.down();
  await page.mouse.up();
  await page.waitForTimeout(250);
  const allAfter = await audio(page);
  const allStopAt = Math.max(...allAfter.stops.map((s) => s.now));
  const future = all.filter((n) => n.when > allStopAt);
  const cancelledFuture = future.filter((n) => allAfter.stops.some((s) => s.id === n.id && s.when <= n.when)).length;
  const codaRun = all.slice(-CODA_NOTES);
  const codaCancelled = codaRun.filter((n) => allAfter.stops.some((s) => s.id === n.id && s.when <= n.when)).length;
  // From just before the press to the last note cancelled, in wall time.
  const stopSpreadMs = Math.round(Math.max(...allAfter.stops.filter((s) => s.wall >= pressAt).map((s) => s.wall)) - pressAt);
  check(
    `${tag} a second click on clef 1 stops the run: no new notes, every future note cancelled at once`,
    allAfter.notes.length === all.length && future.length > 100 && cancelledFuture === future.length && codaCancelled === CODA_NOTES && stopSpreadMs < 100 && silenced(all, allAfter.stops, allStopAt) && (await playingClef(page)) === -1 && (await clefTint(page, 0)) < 1,
    { newNotes: allAfter.notes.length - all.length, future: future.length, cancelled: cancelledFuture, codaCancelled, stopSpreadMs },
  );
  if (motion === "no-preference") timing.runStopSpreadMs = stopSpreadMs;
  // Stopped, hover plays single notes again.
  await hoverFour(page, 1);
  const rehovered = (await audio(page)).notes;
  check(`${tag} once the run is stopped, hovering staff 2's first four noteheads plays them again`, same(rehovered.map((n) => n.hz), scoreBars[2].slice(0, 4)), rehovered.map((n) => n.hz));

  // Clef 2 takes over from clef 1 and plays from staff 2's first drawn bar to the end. At 1280 it
  // shows through the portrait, which must not open its bubble.
  await page.waitForTimeout(300);
  await stillClick(page, centre(cs[0]));
  await page.waitForTimeout(400);
  const run1 = (await audio(page)).notes;
  const underPortrait = await page.evaluate((p) => !!document.elementFromPoint(p.x, p.y)?.closest(".hero-portrait"), centre(cs[1]));
  await stillClick(page, centre(cs[1]));
  await page.waitForTimeout(400);
  const run2 = await audio(page);
  check(
    `${tag} a click on clef 2 stops clef 1's run and plays bar ${bs4[1].bars[0] + 1} to the end (${fromBar(bs4[1].bars[0]).length} notes)`,
    silenced(run1, run2.stops, Math.max(...run2.stops.map((s) => s.now))) &&
      wholeRun(run2.notes, bs4[1].bars[0]) &&
      (await playingClef(page)) === 1 &&
      (await clefTint(page, 0)) === 0 &&
      (await clefTint(page, 1)) === 1,
    { played: run2.notes.length, expected: fromBar(bs4[1].bars[0]).length, first: run2.notes.slice(0, 2).map((n) => n.hz) },
  );
  check(`${tag} clef 2 plays through the portrait, and the portrait's bubble stays shut`, !(await bubbleOpen(page)), { underPortrait });
  await page.waitForTimeout(300);
  await page.mouse.down();
  await page.mouse.up();
  await page.waitForTimeout(250);
  const run2After = await audio(page);
  check(
    `${tag} a second click on clef 2 stops it`,
    run2After.notes.length === run2.notes.length && silenced(run2.notes, run2After.stops, Math.max(...run2After.stops.map((s) => s.now))) && (await playingClef(page)) === -1,
    { newNotes: run2After.notes.length - run2.notes.length },
  );

  // Clefs 3 and 4 (staff 4 is behind the figures, below the fold).
  for (const st of [2, 3]) {
    cs = await scrollToClef(page, st);
    await stillClick(page, centre(cs[st]));
    await page.waitForTimeout(400);
    const run = (await audio(page)).notes;
    const want = fromBar(bs4[st].bars[0]);
    check(
      `${tag} a click on clef ${st + 1} plays bar ${bs4[st].bars[0] + 1} to the end (${want.length} notes)`,
      same(run.map((n) => n.hz), want) && cadence(run).ok && (await playingClef(page)) === st,
      { played: run.length, expected: want.length, at: centre(cs[st]) },
    );
    await page.waitForTimeout(200);
    await page.mouse.down();
    await page.mouse.up();
    await page.waitForTimeout(250);
    const after = await audio(page);
    check(`${tag} a second click on clef ${st + 1} stops it`, after.notes.length === run.length && silenced(run, after.stops, Math.max(...after.stops.map((s) => s.now))) && (await playingClef(page)) === -1);
  }

  // Staff 4 behind the figures: hover plays its notes, a click on its band plays its line.
  const names4 = scoreBars[6].slice(0, 4);
  await hoverFour(page, 3);
  const hovered4 = (await audio(page)).notes;
  check(`${tag} hovering staff 4's first four noteheads (behind the figures) plays them one at a time`, same(hovered4.map((n) => n.hz), names4), hovered4.map((n) => n.hz));
  const s3 = await spot(page, 3);
  await stillClick(page, s3);
  await page.waitForTimeout(400);
  const line4 = (await audio(page)).notes;
  check(
    `${tag} a click on staff 4's band plays bars 7 and 8, then the coda (${bs4[3].hz.length} notes), ending in the rolled chord`,
    same(line4.map((n) => n.hz), [...scoreBars[6], ...scoreBars[7], ...codaHz]) && same(bs4[3].hz.map(r2), [...scoreBars[6], ...scoreBars[7], ...codaHz]) && cadence(line4).ok && (await playingStaff(page)) === 3,
    { played: line4.length, at: s3, cadence: cadence(line4).detail },
  );
  await page.mouse.down();
  await page.mouse.up();
  await page.waitForTimeout(250);

  // The final chord, drawn at the end of staff 4 with a fermata and a final bar line: hovering it
  // plays it once, rolled from the lowest note, as one written chord.
  const coda = await page.evaluate(() => document.querySelector(".strings").coda());
  const ch = coda.heads;
  await page.mouse.move(ch[0].x - 30, ch[1].y, { steps: 3 });
  await page.waitForTimeout(300);
  await clear(page);
  await page.mouse.move(ch[0].x, ch[1].y, { steps: 4 });
  await page.waitForTimeout(250);
  await page.mouse.move(ch[0].x + 2, ch[2].y, { steps: 6 });
  await page.waitForTimeout(250);
  const rolled = (await audio(page)).notes;
  check(
    `${tag} hovering the final chord plays it once, ${chordHz.join(" ")}, rolled low to high 40 to 60 ms apart`,
    coda.staff === 3 && same(ch.map((h) => r2(h.hz)), chordHz) && same(rolled.map((n) => n.hz), chordHz) && gapsMs(rolled).every((g) => g >= 40 && g <= 60),
    { hz: rolled.map((n) => n.hz), gaps: gapsMs(rolled) },
  );
  check(
    `${tag} staff 4 ends with a cut, the chord's heads on one column, the fermata above it and the final bar line`,
    coda.cut && coda.cut[0] < ch[0].x && ch.every((h) => Math.abs(h.x - ch[0].x) < 0.5) && coda.fermata.y < Math.min(...ch.map((h) => h.y)) && coda.end > ch[0].x,
    { cut: coda.cut, x: ch[0].x, fermata: coda.fermata, end: coda.end },
  );
  await page.mouse.move(ch[0].x + 60, ch[2].y - 60);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(400);

  // A staff band takes over from the whole run.
  cs = await clefs(page);
  await stillClick(page, centre(cs[0]));
  await page.waitForTimeout(400);
  const whole = (await audio(page)).notes;
  await stillClick(page, s1);
  await page.waitForTimeout(400);
  const band = await audio(page);
  check(
    `${tag} a click on staff 2's band while the whole run plays takes over`,
    whole.length === ALL &&
      silenced(whole, band.stops, Math.max(...band.stops.map((s) => s.now))) &&
      same(band.notes.map((n) => n.hz), b1.hz.map(r2)) &&
      (await playingStaff(page)) === 1 &&
      (await playingClef(page)) === -1,
    { run: whole.length, band: band.notes.length, expected: b1.hz.length },
  );
  await page.mouse.down();
  await page.mouse.up();
  await page.waitForTimeout(300);

  // Turning sound off stops a line.
  await stillClick(page, s0);
  await page.waitForTimeout(400);
  const playingBeforeOff = (await audio(page)).notes;
  await toggle.click();
  await page.waitForTimeout(300);
  const offAudio = await audio(page);
  check(
    `${tag} turning sound off stops the line`,
    playingBeforeOff.length > 0 && silenced(playingBeforeOff, offAudio.stops, Math.max(...offAudio.stops.map((s) => s.now))) && (await playingStaff(page)) === -1,
    { notes: playingBeforeOff.length },
  );

  // Sound off: hover, a staff click and a clef click play nothing.
  await hoverFour(page);
  let offNotes = (await audio(page)).notes.length;
  await stillClick(page, s0);
  await page.waitForTimeout(300);
  offNotes += (await audio(page)).notes.length;
  await stillClick(page, centre((await clefs(page))[0]));
  await page.waitForTimeout(300);
  offNotes += (await audio(page)).notes.length;
  check(`${tag} sound off: hover, a staff click and a clef click play nothing`, offNotes === 0 && (await playingClef(page)) === -1, offNotes);

  // Scrolling the hero away keeps a line playing: no note is cancelled, it is still the playing staff,
  // and its playhead picks up the note sounding now on the way back.
  await toggle.click();
  await page.waitForTimeout(300);
  await stillClick(page, s0);
  await page.waitForTimeout(400);
  const preScroll = await audio(page);
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await page.waitForTimeout(800);
  const away = await audio(page);
  const awayStaff = await playingStaff(page);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(400);
  const backStaff = await playingStaff(page);
  check(
    `${tag} scrolling the hero offscreen keeps the line playing`,
    preScroll.notes.length > 0 && away.stops.length === preScroll.stops.length && awayStaff === 0 && backStaff === 0,
    { notes: preScroll.notes.length, stops: away.stops.length - preScroll.stops.length, awayStaff, backStaff },
  );
  await page.context().close();
}

// Touch at 390: a tap on a staff plays its line, a second tap stops it, a drag plays single notes.
{
  const page = await newPage(browser, 390, { height: 844 });
  await page.addInitScript(SPY);
  await gotoRoute(page, "/");
  await ready(page);
  await page.locator(".sound-toggle").tap();
  await page.waitForTimeout(250);
  const ctor = await page.evaluate(() => window.__audio.ctorInClick);
  check("390 touch: the AudioContext is made synchronously inside the tap's click", ctor.length === 1 && ctor[0] === true, ctor);
  await clockRuns(page);

  const bs = await bands(page);
  let staff = 0;
  let at = null;
  for (; staff < bs.length && !at; staff++) at = await spot(page, staff);
  staff--;
  await clear(page);
  await page.touchscreen.tap(at.x, at.y);
  await page.waitForTimeout(400);
  const tapped = (await audio(page)).notes;
  check(
    `390 touch: a tap on staff ${staff + 1} plays its ${bs[staff].hz.length} notes in order, a sixteenth apart`,
    same(tapped.map((n) => n.hz), bs[staff].hz.map(r2)) && steady(tapped) && (await playingStaff(page)) === staff,
    { played: tapped.length, expected: bs[staff].hz.length, gaps: [Math.min(...gapsMs(tapped)), Math.max(...gapsMs(tapped))], at },
  );
  await page.waitForTimeout(400);
  await page.touchscreen.tap(at.x, at.y);
  await page.waitForTimeout(300);
  const stopped = await audio(page);
  check(
    "390 touch: a second tap stops it",
    stopped.notes.length === tapped.length && silenced(tapped, stopped.stops, Math.max(...stopped.stops.map((s) => s.now))) && (await playingStaff(page)) === -1,
    { newNotes: stopped.notes.length - tapped.length },
  );

  // A drag through bar 1's first four noteheads, as raw touch events.
  const cdp = await page.context().newCDPSession(page);
  const hs = (await heads(page)).slice(0, 4);
  const path = [{ x: hs[0].x - 30, y: hs[0].y }, ...hs];
  const touch = (type, p) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: p ? [{ x: p.x, y: p.y, id: 1 }] : [] });
  await page.waitForTimeout(300);
  await clear(page);
  await touch("touchStart", path[0]);
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1];
    const b = path[i];
    for (let k = 1; k <= 4; k++) {
      await touch("touchMove", { x: a.x + ((b.x - a.x) * k) / 4, y: a.y + ((b.y - a.y) * k) / 4 });
      await page.waitForTimeout(30);
    }
  }
  await touch("touchEnd");
  await page.waitForTimeout(400);
  const dragged = (await audio(page)).notes;
  check(
    `390 touch: a drag across the first four noteheads plays ${firstNames.join(" ")} singly, and no line`,
    same(dragged.map((n) => n.hz), firstFour) && gapsMs(dragged).every((g) => g >= 40) && (await playingStaff(page)) === -1,
    { hz: dragged.map((n) => n.hz), gaps: gapsMs(dragged) },
  );

  // Clefs at 390: four staves of one bar, so bars 1 to 4 are drawn and 5 to 8 sound unseen.
  const bs390 = await bands(page);
  check("390: four staves, one bar each: bars 1 to 4", bs390.length === 4 && bs390.every((b, i) => b.bars[0] === i && b.bars[1] === i + 1), bs390.map((b) => b.bars));
  const coda390 = await page.evaluate(() => document.querySelector(".strings").coda());
  const hd390 = (await heads(page)).filter((h) => h.staff === 3);
  check(
    `390: staff 4 shows the final chord (${chordHz.join(" ")}) after bar 4 and a cut, with its fermata, on staff 4 only`,
    coda390?.staff === 3 &&
      bs390.every((b, i) => b.coda === (i === 3)) &&
      same(coda390.heads.map((h) => r2(h.hz)), chordHz) &&
      same(hd390.filter((h) => h.chord).map((h) => r2(h.hz)), chordHz) &&
      Math.max(...hd390.filter((h) => !h.chord).map((h) => h.x)) < coda390.cut[0] &&
      coda390.cut[1] < coda390.heads[0].x &&
      !!coda390.fermata &&
      coda390.end <= 390,
    { cut: coda390?.cut, chordX: coda390?.heads[0].x, end: coda390?.end },
  );
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(400);
  let c390 = await clefs(page);
  const clef1 = centre(c390[0]);
  const underPortrait390 = await page.evaluate((p) => !!document.elementFromPoint(p.x, p.y)?.closest(".hero-portrait"), clef1);
  await clear(page);
  await page.touchscreen.tap(clef1.x, clef1.y);
  await page.waitForTimeout(400);
  const all390 = (await audio(page)).notes;
  check(
    `390 touch: a tap on clef 1 plays all 8 bars and the coda (${ALL} notes) in score order, a sixteenth apart up to the cadence`,
    all390.length === ALL && wholeRun(all390, 0) && (await playingClef(page)) === 0,
    { played: all390.length, gaps: all390.length > 1 ? [Math.min(...gapsMs(all390)), Math.max(...gapsMs(all390))] : null, at: clef1 },
  );
  check("390 touch: the tap on clef 1 does not open the portrait's bubble", !(await bubbleOpen(page)), { underPortrait: underPortrait390 });
  await page.waitForTimeout(400);
  await page.touchscreen.tap(clef1.x, clef1.y);
  await page.waitForTimeout(300);
  const all390After = await audio(page);
  check(
    "390 touch: a second tap on clef 1 stops it",
    all390After.notes.length === all390.length && silenced(all390, all390After.stops, Math.max(...all390After.stops.map((s) => s.now))) && (await playingClef(page)) === -1,
    { newNotes: all390After.notes.length - all390.length },
  );

  c390 = await scrollToClef(page, 3);
  await clear(page);
  await page.touchscreen.tap(centre(c390[3]).x, centre(c390[3]).y);
  await page.waitForTimeout(400);
  const run4 = (await audio(page)).notes;
  check(`390 touch: a tap on clef 4, under the figures, plays bar 4 to the end and through the coda to the final chord (${fromBar(3).length} notes)`, wholeRun(run4, 3) && (await playingClef(page)) === 3, { played: run4.length, cadence: cadence(run4).detail });
  await page.touchscreen.tap(centre(c390[3]).x, centre(c390[3]).y);
  await page.waitForTimeout(300);
  const s4 = await spot(page, 3);
  await page.waitForTimeout(200);
  await clear(page);
  await page.touchscreen.tap(s4.x, s4.y);
  await page.waitForTimeout(400);
  const line4t = (await audio(page)).notes;
  check(
    "390 touch: a tap on staff 4's band takes over from nothing and plays bar 4, then the coda behind the cut and the final chord",
    same(line4t.map((n) => n.hz), [...scoreBars[3], ...codaHz]) && same(bs390[3].hz.map(r2), [...scoreBars[3], ...codaHz]) && cadence(line4t).ok && (await playingStaff(page)) === 3 && (await playingClef(page)) === -1,
    { played: line4t.length, at: s4 },
  );
  // The playhead: the cut glows while the dominant bar plays unseen, then the whole chord lights and
  // stays lit through the fermata, then fades.
  const t4 = line4t.map((n) => n.when);
  const chordAt = t4[t4.length - chordHz.length];
  const clockNow = () => page.evaluate(() => window.__audio.ctx.currentTime - (window.__audio.ctx.outputLatency || 0));
  const waitClock = async (t) => {
    for (let k = 0; k < 400 && (await clockNow()) < t; k++) await page.waitForTimeout(25);
  };
  const lit = () => page.evaluate(() => document.querySelector(".strings").coda());
  await waitClock(t4[16] + 1.0);
  const duringCut = await lit();
  await waitClock(chordAt + 0.4);
  const early = await lit();
  await waitClock(chordAt + 2.2);
  const late = await lit();
  await waitClock(chordAt + 3.4);
  const after = await lit();
  check(
    "390: the cut glows while the dominant bar plays unseen, the whole chord lights, stays lit through the fermata, then fades",
    duringCut.cutLit > 0.8 && early.lit > 0.8 && late.lit > 0.8 && after.lit < 0.3,
    { cut: duringCut.cutLit, at04s: early.lit, at22s: late.lit, at34s: after.lit, playing: await playingStaff(page) },
  );
  await page.context().close();
}

// Keyboard, the ?audiodebug=1 overlay, target size.
{
  const page = await newPage(browser, 1280, { height: 800 });
  await page.addInitScript(SPY);
  await page.goto(`${urlFor("/")}?audiodebug=1`);
  await settle(page);
  await ready(page);
  const overlay = () => page.evaluate(() => [...document.querySelectorAll("pre")].map((p) => p.textContent).join("\n"));
  let found = false;
  for (let i = 0; i < 20 && !found; i++) {
    await page.keyboard.press("Tab");
    found = await page.evaluate(() => document.activeElement?.classList.contains("sound-toggle"));
  }
  check("toggle is reachable by Tab", found);
  await page.keyboard.press("Space");
  await page.waitForTimeout(250);
  const pressed = await page.evaluate(() => document.activeElement.getAttribute("aria-pressed"));
  check("Space turns it on", pressed === "true", pressed);
  await clockRuns(page);
  await clear(page);
  await page.keyboard.press("Shift+Enter");
  await page.waitForTimeout(400);
  const preview = (await audio(page)).notes;
  const stillOn = await page.evaluate(() => document.activeElement.getAttribute("aria-pressed"));
  check(
    `Shift and Enter plays the whole excerpt and the coda (${ALL} notes, as clef 1 does), ending in the rolled chord, without toggling`,
    preview.length === ALL && wholeRun(preview, 0) && stillOn === "true" && (await playingClef(page)) === 0,
    { notes: preview.length, pressed: stillOn },
  );
  const dbgAll = await overlay();
  check("the ?audiodebug=1 overlay says playing all", /playing all/.test(dbgAll), dbgAll.split("\n").pop());
  await page.keyboard.press("Shift+Enter");
  await page.waitForTimeout(400);
  const halted = await audio(page);
  const haltAt = Math.max(...halted.stops.map((s) => s.now));
  check(
    "Shift and Enter again stops it, cancelling every future note",
    halted.notes.length === preview.length && silenced(preview, halted.stops, haltAt) && preview.filter((n) => n.when > haltAt).every((n) => halted.stops.some((s) => s.id === n.id && s.when <= n.when)) && (await playingClef(page)) === -1,
    { newNotes: halted.notes.length - preview.length },
  );
  const dbgNone = await overlay();
  const c2 = centre((await clefs(page))[1]);
  await stillClick(page, c2);
  await page.waitForTimeout(400);
  const dbgFrom = await overlay();
  check("the ?audiodebug=1 overlay says playing none, then playing from staff 2", /playing none/.test(dbgNone) && /playing from staff 2/.test(dbgFrom), { stopped: dbgNone.split("\n").pop(), clef2: dbgFrom.split("\n").pop() });
  await page.mouse.down();
  await page.mouse.up();
  await page.waitForTimeout(250);
  const box = await page.evaluate(() => {
    const r = document.querySelector(".sound-toggle").getBoundingClientRect();
    return { w: r.width, h: r.height };
  });
  check("44px target", box.w >= 44 && box.h >= 44, box);
  await page.context().close();
}

// The staves keep one rhythm, and the coda stands on clear paper. At each size, with the band scrolled
// fully into view (so the tiles' scroll-driven reveal is done): the four staves' middle lines are evenly
// spaced (the three distances within 1px), at the stylesheet's --staff-pitch, and staff 4 lies a drop
// (--staff-pitch less --staff-lift) below the band's top edge, as the band's CSS expects; the strings
// draw with the stylesheet's line gap; the final chord's box at rest (heads, ledger lines, fermata)
// meets no tile. From 1024px, one row of tiles centred on staff 4 (within 1px): the whole coda lane,
// the cut to the final bar line, clears every tile by 8px or more, and the row ends where the drawing's
// excerpt does (tile 4's right edge within 1px of 6.6 staff spaces before the music's right edge,
// site.css and strings.ts CODA_LANE). Below 1024px, two rows: staff 4's whole drawing, its fermata to
// its lowest beam, lies inside the band above the tiles, clear of every tile by 24px or more.
for (const [width, height] of [
  [375, 667],
  [390, 844],
  [768, 900],
  [1024, 900],
  [1280, 800],
  [1280, 900],
  [1440, 900],
  [1536, 900],
]) {
  const size = `${width}x${height}`;
  const page = await newPage(browser, width, { height });
  await gotoRoute(page, "/");
  await ready(page);
  await page.evaluate(() => {
    const b = document.querySelector(".figures-band").getBoundingClientRect();
    window.scrollBy(0, b.bottom - innerHeight + 4);
  });
  await page.waitForTimeout(700);
  const g = await page.evaluate(() => {
    const s = document.querySelector(".strings");
    const rect = (el) => {
      const r = el.getBoundingClientRect();
      return { l: r.left, t: r.top, r: r.right, b: r.bottom };
    };
    const score = getComputedStyle(document.querySelector(".score"));
    const px = (name) => parseFloat(score.getPropertyValue(name));
    return {
      coda: s.coda(),
      mids: s.staffBands().map((b) => (b.t + b.b) / 2),
      staff: s.staffBoxes().find((b) => b.staff === 3),
      tiles: [...document.querySelectorAll(".figures > li")].map(rect),
      band: rect(document.querySelector(".figures-band")),
      cssGap: px("--score-gap"),
      pitch: px("--staff-pitch"),
      lift: px("--staff-lift"),
      musicRight: s.staffBoxes()[0].r,
    };
  });
  const meets = (a, b, pad = 0) => a.l < b.r + pad && a.r > b.l - pad && a.t < b.b + pad && a.b > b.t - pad;
  const clearance = (a) => Math.min(...g.tiles.map((t) => Math.max(t.l - a.r, a.l - t.r, t.t - a.b, a.t - t.b)));
  const box = g.coda?.box;
  const oneRow = g.tiles.every((t) => Math.abs(t.t - g.tiles[0].t) < 2);
  const r1 = (v) => Math.round(v * 10) / 10;
  const pitches = g.mids.slice(1).map((m, i) => m - g.mids[i]);
  const drop = g.mids[3] - g.band.t;
  check(
    `${size}: the four staves are evenly spaced (within 1px), one --staff-pitch apart, staff 4 a drop below the band's top edge`,
    pitches.length === 3 && Math.max(...pitches) - Math.min(...pitches) <= 1 && pitches.every((p) => Math.abs(p - g.pitch) <= 1) && Math.abs(drop - (g.pitch - g.lift)) <= 1,
    { pitches: pitches.map(r1), css: g.pitch, drop: r1(drop), cssDrop: g.pitch - g.lift },
  );
  check(`${size}: the strings draw with the stylesheet's line gap (--score-gap)`, g.coda?.gap === g.cssGap && Number.isInteger(g.cssGap), { drawn: g.coda?.gap, css: g.cssGap });
  check(
    `${size}: the final chord (heads, ledger lines, fermata) meets no figure tile`,
    !!box && g.tiles.length === 4 && g.tiles.every((t) => !meets(box, t)),
    { chord: box && Object.fromEntries(Object.entries(box).map(([k, v]) => [k, r1(v)])), clearance: box && r1(clearance(box)) },
  );
  if (width >= 1024) {
    const last = g.tiles[3];
    const lane = g.coda.lane;
    const centre = (g.tiles[0].t + g.tiles[0].b) / 2;
    check(
      `${size}: one row of tiles centred on staff 4, ending where the excerpt does; the coda's lane (cut to final bar line) clears every tile by 8px or more`,
      oneRow && Math.abs(centre - g.mids[3]) <= 1 && g.tiles.every((t) => !meets(lane, t, 8)) && Math.abs(g.musicRight - 6.6 * g.coda.gap - last.r) <= 1,
      { tileCentre: r1(centre), staff4: r1(g.mids[3]), laneLeft: r1(lane.l), tile4Right: r1(last.r), clearance: r1(clearance(lane)), lane: r1(g.musicRight - last.r) },
    );
  } else {
    const st = g.staff;
    const gridTop = Math.min(...g.tiles.map((t) => t.t));
    check(
      `${size}: two rows of tiles under staff 4; the staff, its fermata to its lowest beam, lies whole in the band above them, clear by 24px or more`,
      !oneRow && st.t > g.band.t && g.tiles.every((t) => !meets(st, t, 24)) && st.b < gridTop,
      { staff: [r1(st.t), r1(st.b)], bandTop: r1(g.band.t), gridTop: r1(gridTop), air: r1(gridTop - st.b) },
    );
  }
  await page.context().close();
}

// Contrast of the label in both states, and the 375x667 fold.
{
  const page = await newPage(browser, 375, { height: 667 });
  await gotoRoute(page, "/");
  const lum = (rgb) => rgb.map((v) => v / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
  const ratio = (a, b) => {
    const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
    return (x + 0.05) / (y + 0.05);
  };
  const read = () =>
    page.evaluate(() => {
      const el = document.querySelector(".sound-toggle");
      const cs = getComputedStyle(el);
      const nums = (c) => c.match(/[\d.]+/g).slice(0, 4).map(Number);
      return { color: nums(cs.color), bg: nums(cs.backgroundColor), note: document.querySelector(".hero-note").getBoundingClientRect().bottom, toggle: el.getBoundingClientRect().bottom, vh: innerHeight };
    });
  const off = await read();
  // The off state is paper at 70 percent over paper, so it is paper.
  const offRatio = ratio(off.color.slice(0, 3), [244, 239, 230]);
  check("contrast, Sound off label", offRatio >= 4.5, offRatio.toFixed(2));
  check("375x667: the program line stays above the fold", off.note <= off.vh, off);
  await page.locator(".sound-toggle").click();
  await page.waitForTimeout(250);
  const on = await read();
  const onRatio = ratio(on.color.slice(0, 3), on.bg.slice(0, 3));
  check("contrast, Sound on label", onRatio >= 4.5, onRatio.toFixed(2));
  await page.context().close();
}

await browser.close();
stop();
const passed = checks.filter((c) => c.ok).length;
writeFileSync(join(here, "sound.json"), JSON.stringify({ passed, total: checks.length, timing, checks }, null, 2));
console.log(`sound: ${passed}/${checks.length} pass`, JSON.stringify(timing));
process.exitCode = passed === checks.length ? 0 : 1;
