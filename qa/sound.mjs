// The sounding staves (Hero.tsx, src/lib/strings.ts, src/lib/sound.ts). Playwright cannot hear, so an
// AudioContext spy records every AudioContext created (and whether it was made synchronously inside
// the click that turned sound on, which iOS Safari needs), every oscillator started, with its
// frequency and scheduled onset on the AudioContext clock, and every oscillator stop.
// Two interactions. Hover (or a touch drag) plays single notes as each notehead is crossed. A click
// (or a tap) on a staff's band plays that staff's notes in order as music, a sixteenth apart at
// crotchet = 72 (208 ms), scheduled on the audio clock; the same staff again stops it, another staff
// takes over, and turning sound off or scrolling the hero away stops it.
// Checks, at 1280 with and without reduced motion: nothing is created or played before the toggle;
// hovering bar 1's first four noteheads plays G2 D3 B3 A3 one at a time, in order; a note does not
// repeat while the pointer rests on it; a click on staff 1's band schedules exactly staff 1's notes in
// score order, onsets 208 +- 5 ms apart; a second click cancels or fades every note; a click on
// another staff takes over; a click on the headline text or the Apply button plays nothing; turning
// sound off and scrolling away stop a line; with sound off nothing plays. At 390: a tap on a staff
// plays its line, a second tap stops it, and a drag across notes plays them singly. Shift and Enter on
// the toggle plays staff 1's line; the toggle works from the keyboard, has a 44px target, passes
// contrast in both states, and at 375x667 the program line stays above the fold. Results go to
// qa/sound.json.
// Usage: QA_ORIGIN=http://localhost:4178 node qa/sound.mjs
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { ensureServer, gotoRoute, here, launch, newPage } from "./lib.mjs";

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
  const stopFn = OscillatorNode.prototype.stop;
  OscillatorNode.prototype.stop = function (when = 0, ...a) {
    window.__audio.stops.push({ id: idOf(this), when, now: this.context.currentTime });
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
const firstNames = ["G2", "D3", "B3", "A3"];
const firstFour = firstNames.map(hz); // 98, 146.83, 246.94, 220
const STEP_MS = (60 / 72 / 4) * 1000; // 208.3
const r2 = (f) => Math.round(f * 100) / 100;
const same = (a, b) => a.length === b.length && a.every((f, i) => Math.abs(f - b[i]) < 0.02);
const gapsMs = (ns) => ns.slice(1).map((n, i) => Math.round((n.when - ns[i].when) * 10000) / 10);
const steady = (ns) => ns.length > 1 && gapsMs(ns).every((g) => Math.abs(g - STEP_MS) <= 5);

async function ready(page) {
  await page.waitForFunction(() => typeof document.querySelector(".strings")?.staffBands === "function", null, { timeout: 15000 });
  await page.waitForTimeout(300);
}
const heads = (page) => page.evaluate(() => document.querySelector(".strings").notePositions());
const bands = (page) => page.evaluate(() => document.querySelector(".strings").staffBands());
const playingStaff = (page) => page.evaluate(() => document.querySelector(".strings").playingStaff());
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
    const hero = document.querySelector(".hero");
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

/** Moves the mouse through the centres of bar 1's first four noteheads, from left of the first. */
async function hoverFour(page) {
  const [h0] = await heads(page);
  await page.mouse.move(h0.x - 24, h0.y, { steps: 4 });
  await page.waitForTimeout(300);
  await clear(page);
  for (let i = 0; i < 4; i++) {
    const h = (await heads(page))[i];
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
  const before = await page.evaluate(() => ({ contexts: window.__audio.contexts, notes: window.__audio.notes.length }));
  check(`${tag} sound off: nothing is created or played by hover or a staff click`, before.contexts === 0 && before.notes === 0, before);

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

  // Sound off: hover and a staff click play nothing.
  await hoverFour(page);
  await stillClick(page, s0);
  await page.waitForTimeout(300);
  const offNotes = (await audio(page)).notes.length;
  check(`${tag} sound off: hover and a staff click play nothing`, offNotes === 0, offNotes);

  // Scrolling the hero away stops a line.
  await toggle.click();
  await page.waitForTimeout(300);
  await stillClick(page, s0);
  await page.waitForTimeout(400);
  const scrolled = (await audio(page)).notes;
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await page.waitForTimeout(500);
  const scrollAudio = await audio(page);
  check(
    `${tag} scrolling the hero offscreen stops the line`,
    scrolled.length > 0 && silenced(scrolled, scrollAudio.stops, Math.max(...scrollAudio.stops.map((s) => s.now))) && (await playingStaff(page)) === -1,
    { notes: scrolled.length },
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
  await page.context().close();
}

// Keyboard, target size.
{
  const page = await newPage(browser, 1280, { height: 800 });
  await page.addInitScript(SPY);
  await gotoRoute(page, "/");
  await ready(page);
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
  const [b0] = await bands(page);
  await page.keyboard.press("Shift+Enter");
  await page.waitForTimeout(300);
  const preview = (await audio(page)).notes;
  const stillOn = await page.evaluate(() => document.activeElement.getAttribute("aria-pressed"));
  check(
    "Shift and Enter plays staff 1's line, a sixteenth apart, without toggling",
    same(preview.map((n) => n.hz), b0.hz.map(r2)) && steady(preview) && stillOn === "true" && (await playingStaff(page)) === 0,
    { notes: preview.length, expected: b0.hz.length, pressed: stillOn },
  );
  await page.keyboard.press("Shift+Enter");
  await page.waitForTimeout(250);
  const halted = await audio(page);
  check("Shift and Enter again stops it", halted.notes.length === preview.length && silenced(preview, halted.stops, Math.max(...halted.stops.map((s) => s.now))) && (await playingStaff(page)) === -1);
  const box = await page.evaluate(() => {
    const r = document.querySelector(".sound-toggle").getBoundingClientRect();
    return { w: r.width, h: r.height };
  });
  check("44px target", box.w >= 44 && box.h >= 44, box);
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
