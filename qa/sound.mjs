// The sounding staves (Hero.tsx, src/lib/strings.ts, src/lib/sound.ts). Playwright cannot hear, so an
// AudioContext spy records every AudioContext created (and whether it was made synchronously inside
// the click that turned sound on, which iOS Safari needs) and every oscillator started, with its
// frequency and scheduled onset. The unit is a beamed group of four, played as a rolled chord.
// Checks: nothing is created or played before the toggle is on; at 1280, crossing the first group of
// bar 1 plays G2 D3 B3 A3 together, rolled low to high 25 to 35 ms apart, within about 120 ms; the
// group does not repeat while the pointer rests inside it; a sweep across bar 1 plays four chords,
// the last two the same as the first two; all of this with and without reduced motion; turning sound
// off stops it; a 390 tap on a group plays its chord, and a second tap plays it again; Shift and
// Enter plays bar 1 group by group; the toggle works from the keyboard, has a 44px target, passes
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
  window.__audio = { contexts: 0, ctorInClick: [], resumeInClick: [], notes: [] };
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
        window.__audio.ctorInClick.push(inClick());
      }
    };
  }
  const start = OscillatorNode.prototype.start;
  OscillatorNode.prototype.start = function (when = 0, ...a) {
    window.__audio.notes.push({ hz: Math.round(this.frequency.value * 100) / 100, when, now: this.context.currentTime, wall: performance.now() });
    return start.call(this, when, ...a);
  };
};

const hz = (name) => {
  const m = /^([A-G])(#)?(\d)$/.exec(name);
  const midi = 12 * (Number(m[3]) + 1) + { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1]] + (m[2] ? 1 : 0);
  return Math.round(440 * 2 ** ((midi - 69) / 12) * 100) / 100;
};
const firstGroupNames = ["G2", "D3", "B3", "A3"];
const firstGroup = firstGroupNames.map(hz); // 98, 146.83, 246.94, 220
const secondGroup = ["B3", "D3", "B3", "D3"].map(hz);
// A chord sounds each distinct pitch once, low to high.
const voiced = (hzs) => [...new Set(hzs)].sort((a, b) => a - b);
const same = (a, b) => a.length === b.length && a.every((f, i) => Math.abs(f - b[i]) < 0.02);

/** Splits the recorded oscillator starts into chords: one chord rises in pitch, its onsets 20 to 40 ms apart. */
function chords(notes) {
  const out = [];
  let cur = null;
  for (const n of notes) {
    const prev = cur?.[cur.length - 1];
    const gap = prev ? n.when - prev.when : 0;
    if (prev && n.hz > prev.hz && gap >= 0.02 && gap <= 0.04 && n.wall - prev.wall < 5) cur.push(n);
    else out.push((cur = [n]));
  }
  return out.map((c) => ({ hz: c.map((n) => n.hz), gaps: c.slice(1).map((n, i) => Math.round((n.when - c[i].when) * 1000)), start: c[0].wall + (c[0].when - c[0].now) * 1000, end: c[c.length - 1].wall + (c[c.length - 1].when - c[c.length - 1].now) * 1000 }));
}

async function ready(page) {
  await page.waitForFunction(() => typeof document.querySelector(".strings")?.groupBoxes === "function", null, { timeout: 15000 });
  await page.waitForTimeout(300);
}
const boxes = (page) => page.evaluate(() => document.querySelector(".strings").groupBoxes());
const centre = (b) => ({ x: (b.l + b.r) / 2, y: (b.t + b.b) / 2 });
const clear = (page) => page.evaluate(() => (window.__audio.notes = []));
const notes = (page) => page.evaluate(() => window.__audio.notes);

/** From left of the first group, moves the mouse through the centres of the first n groups, re-reading the boxes before each move. */
async function sweepBar(page, n = 4) {
  const [first] = await boxes(page);
  await page.mouse.move(first.l - 20, centre(first).y);
  await page.waitForTimeout(300);
  // The approach from wherever the pointer was may cross other groups. Count from the start point.
  await clear(page);
  for (let i = 0; i < n; i++) {
    const c = centre((await boxes(page))[i]);
    await page.mouse.move(c.x, c.y, { steps: 3 });
    await page.waitForTimeout(120);
  }
  await page.waitForTimeout(400);
}

for (const motion of ["no-preference", "reduce"]) {
  const page = await newPage(browser, 1280, { height: 800, reducedMotion: motion });
  await page.addInitScript(SPY);
  await gotoRoute(page, "/");
  await ready(page);
  const toggle = page.locator(".sound-toggle");

  await sweepBar(page);
  const before = await page.evaluate(() => ({ contexts: window.__audio.contexts, notes: window.__audio.notes.length }));
  check(`[${motion}] nothing is created or played before the toggle`, before.contexts === 0 && before.notes === 0, before);

  await toggle.click();
  await page.waitForTimeout(300);
  const state = await page.evaluate(() => ({
    pressed: document.querySelector(".sound-toggle").getAttribute("aria-pressed"),
    label: document.querySelector(".sound-toggle").textContent,
    ctorInClick: window.__audio.ctorInClick,
    resumeInClick: window.__audio.resumeInClick[0],
  }));
  check(`[${motion}] toggle turns sound on`, state.pressed === "true" && state.label === "Sound on", state);
  check(`[${motion}] the AudioContext is made and resumed synchronously inside the click`, state.ctorInClick.length === 1 && state.ctorInClick[0] === true && state.resumeInClick === true, state);

  // Crossing the first group: its four pitches, rolled low to high, within about 120 ms.
  const [g0] = await boxes(page);
  check(`[${motion}] first group box holds ${firstGroupNames.join(" ")}`, same(g0.hz.map((f) => Math.round(f * 100) / 100), firstGroup), g0.hz);
  await page.mouse.move(g0.l - 20, centre(g0).y);
  await page.waitForTimeout(300);
  await clear(page);
  const t0 = await page.evaluate(() => performance.now());
  await page.mouse.move(centre(g0).x, centre(g0).y, { steps: 3 });
  await page.waitForTimeout(250);
  const crossed = await notes(page);
  const cs = chords(crossed);
  const c0 = cs[0];
  check(
    `[${motion}] crossing the first group plays ${firstGroupNames.join(" ")} as one chord`,
    cs.length === 1 && same(c0.hz, voiced(firstGroup)) && Math.abs(c0.hz[0] - 98) < 0.01,
    { chords: cs.map((c) => c.hz), expected: firstGroup },
  );
  check(`[${motion}] the chord is rolled low to high, onsets 25 to 35 ms apart`, c0 && c0.gaps.length === 3 && c0.gaps.every((g) => g >= 25 && g <= 35), c0?.gaps);
  check(`[${motion}] all four sound within about 120 ms of the crossing`, c0 && c0.end - t0 <= 140 && c0.end - c0.start <= 120, c0 && { fromMove: Math.round(c0.end - t0), span: Math.round(c0.end - c0.start) });

  // Resting inside the group, with small moves, past the 250 ms window: nothing new.
  await clear(page);
  for (let i = 0; i < 3; i++) {
    await page.mouse.move(centre(g0).x + 2 + i, centre(g0).y + 1);
    await page.waitForTimeout(200);
  }
  const rest = (await notes(page)).length;
  check(`[${motion}] a group does not repeat while the pointer stays inside it`, rest === 0, rest);

  // A sweep across bar 1: four chords, the last two duplicating the first two.
  await sweepBar(page);
  const swept = chords(await notes(page));
  const want = [firstGroup, secondGroup, firstGroup, secondGroup].map(voiced);
  check(
    `[${motion}] a sweep across bar 1 plays four chords, the last two the same as the first two`,
    swept.length === 4 && swept.every((c, i) => same(c.hz, want[i])),
    swept.map((c) => c.hz),
  );

  await toggle.click();
  await page.waitForTimeout(200);
  await sweepBar(page);
  const after = (await notes(page)).length;
  check(`[${motion}] toggle off: nothing plays`, after === 0, after);
  await page.context().close();
}

// Touch at 390: a tap on a group plays its chord, and lifting the finger counts as leaving.
{
  const page = await newPage(browser, 390, { height: 844 });
  await page.addInitScript(SPY);
  await gotoRoute(page, "/");
  await ready(page);
  await page.locator(".sound-toggle").tap();
  await page.waitForTimeout(250);
  const ctor = await page.evaluate(() => window.__audio.ctorInClick);
  check("390 touch: the AudioContext is made synchronously inside the tap's click", ctor.length === 1 && ctor[0] === true, ctor);
  await clear(page);
  const c = centre((await boxes(page))[0]);
  await page.touchscreen.tap(c.x, c.y);
  await page.waitForTimeout(250);
  const tapped = chords(await notes(page));
  check("390 touch: a tap on the first group plays G2 D3 A3 B3", tapped.length === 1 && same(tapped[0].hz, voiced(firstGroup)), tapped.map((t) => t.hz));
  await clear(page);
  await page.waitForTimeout(300);
  await page.touchscreen.tap(c.x, c.y);
  await page.waitForTimeout(250);
  const again = chords(await notes(page));
  check("390 touch: a second tap on the same group plays it again", again.length === 1 && same(again[0].hz, voiced(firstGroup)), again.map((t) => t.hz));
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
  await clear(page);
  await page.keyboard.press("Shift+Enter");
  await page.waitForTimeout(200);
  const preview = await notes(page);
  const groups = chords(preview);
  const wantBar = [firstGroup, secondGroup, firstGroup, secondGroup].map(voiced);
  const onsets = groups.map((g) => Math.round(g.start));
  const steps = onsets.slice(1).map((o, i) => o - onsets[i]);
  check(
    "Shift and Enter plays bar 1 group by group (four chords) without toggling",
    groups.length === 4 && groups.every((g, i) => same(g.hz, wantBar[i])) && steps.every((d) => d > 300),
    { chords: groups.map((g) => g.hz), steps },
  );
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
writeFileSync(join(here, "sound.json"), JSON.stringify({ passed, total: checks.length, checks }, null, 2));
console.log(`sound: ${passed}/${checks.length} pass`);
process.exitCode = passed === checks.length ? 0 : 1;
