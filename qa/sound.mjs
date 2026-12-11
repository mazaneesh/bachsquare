// The sounding staves (Hero.tsx, src/lib/strings.ts, src/lib/sound.ts). Playwright cannot hear, so an
// AudioContext spy records every AudioContext created and every oscillator started, with its frequency.
// Checks: nothing is created or played before the toggle is on; a sweep through bar 1 at 1280 plays
// G2 D3 B3 A3 B3 D3 B3 D3 in order at their equal-temperament pitches, with and without reduced motion;
// turning sound off stops it; the toggle works from the keyboard, has a 44px target, passes contrast in
// both states, and at 375x667 the program line stays above the fold. Results go to qa/sound.json.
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
  window.__audio = { contexts: 0, notes: [] };
  const Orig = window.AudioContext;
  if (Orig) {
    window.AudioContext = class extends Orig {
      constructor(...a) {
        super(...a);
        window.__audio.contexts++;
      }
    };
  }
  const start = OscillatorNode.prototype.start;
  OscillatorNode.prototype.start = function (...a) {
    window.__audio.notes.push(Math.round(this.frequency.value * 100) / 100);
    return start.apply(this, a);
  };
};

const hz = (name) => {
  const m = /^([A-G])(#)?(\d)$/.exec(name);
  const midi = 12 * (Number(m[3]) + 1) + { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1]] + (m[2] ? 1 : 0);
  return Math.round(440 * 2 ** ((midi - 69) / 12) * 100) / 100;
};
const expectNames = ["G2", "D3", "B3", "A3", "B3", "D3", "B3", "D3"];
const expected = expectNames.map(hz);

async function ready(page) {
  await page.waitForFunction(() => typeof document.querySelector(".strings")?.notePositions === "function", null, { timeout: 15000 });
  await page.waitForTimeout(300);
}

/** Moves the mouse through the centres of the first n noteheads, re-reading them before each move. */
async function sweepBar(page, n = 8) {
  const first = await page.evaluate(() => document.querySelector(".strings").notePositions()[0]);
  await page.mouse.move(first.x - 40, first.y + 30);
  await page.waitForTimeout(200);
  // The approach from wherever the pointer was may cross other notes. Count from the start point.
  await page.evaluate(() => (window.__audio.notes = []));
  for (let i = 0; i < n; i++) {
    const p = await page.evaluate((k) => document.querySelector(".strings").notePositions()[k], i);
    await page.mouse.move(p.x, p.y, { steps: 3 });
    await page.waitForTimeout(90);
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
  const before = await page.evaluate(() => ({ ...window.__audio, notes: window.__audio.notes.length }));
  check(`[${motion}] nothing is created or played before the toggle`, before.contexts === 0 && before.notes === 0, before);

  await toggle.click();
  await page.waitForTimeout(300);
  const state = await page.evaluate(() => ({ pressed: document.querySelector(".sound-toggle").getAttribute("aria-pressed"), label: document.querySelector(".sound-toggle").textContent }));
  check(`[${motion}] toggle turns sound on`, state.pressed === "true" && state.label === "Sound on", state);

  await page.evaluate(() => (window.__audio.notes = []));
  await sweepBar(page);
  const played = await page.evaluate(() => window.__audio.notes);
  const ok = played.length === expected.length && played.every((f, i) => Math.abs(f - expected[i]) < 0.02);
  check(`[${motion}] sweep through bar 1 plays ${expectNames.join(" ")}`, ok, { played, expected });
  check(`[${motion}] G2 is 98.00 Hz`, Math.abs((played[0] ?? 0) - 98) < 0.01, played[0]);

  // Back over the same notes within the retrigger window, without leaving: nothing new.
  await page.evaluate(() => (window.__audio.notes = []));
  const last = await page.evaluate(() => document.querySelector(".strings").notePositions()[7]);
  await page.mouse.move(last.x + 2, last.y + 1);
  await page.waitForTimeout(200);
  const still = await page.evaluate(() => window.__audio.notes.length);
  check(`[${motion}] a note does not repeat while the pointer stays on it`, still === 0, still);

  await toggle.click();
  await page.waitForTimeout(200);
  await page.evaluate(() => (window.__audio.notes = []));
  await sweepBar(page);
  const after = await page.evaluate(() => window.__audio.notes.length);
  check(`[${motion}] toggle off: nothing plays`, after === 0, after);
  await page.context().close();
}

// Touch at 390: a tap on a notehead plays it.
{
  const page = await newPage(browser, 390, { height: 844 });
  await page.addInitScript(SPY);
  await gotoRoute(page, "/");
  await ready(page);
  await page.locator(".sound-toggle").tap();
  await page.waitForTimeout(250);
  await page.evaluate(() => (window.__audio.notes = []));
  const p = await page.evaluate(() => document.querySelector(".strings").notePositions()[0]);
  await page.touchscreen.tap(p.x, p.y);
  await page.waitForTimeout(250);
  const tapped = await page.evaluate(() => window.__audio.notes);
  check("390 touch: a tap on the first notehead plays G2", tapped.length >= 1 && Math.abs(tapped[0] - 98) < 0.01, tapped);
  await page.context().close();
}

// Keyboard, target size and contrast.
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
  await page.evaluate(() => (window.__audio.notes = []));
  await page.keyboard.press("Shift+Enter");
  await page.waitForTimeout(200);
  const preview = await page.evaluate(() => window.__audio.notes);
  check("Shift and Enter plays bar 1 (16 notes) without toggling", preview.length === 16 && Math.abs(preview[0] - 98) < 0.01, preview.length);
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
