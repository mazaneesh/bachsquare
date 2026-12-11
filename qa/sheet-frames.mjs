// Sheet first-open frame check (apple-design H1). At 390 x 844, samples the bottom sheet's translateY on
// every animation frame of the first presentation in a fresh page, on / (Menu) and on /apply and /scouts
// (confirmation sheet), cold and with the Sheet chunk preloaded 2 s ahead. Fails if any frame sits more
// than 2 px outside the travel range [0, sheet height + 40], or if the sheet does not come to rest at 0.
// Usage: QA_ORIGIN=http://localhost:4176 node qa/sheet-frames.mjs
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { ensureServer, fillForm, gotoRoute, here, launch, newPage } from "./lib.mjs";

const TOL = 2;
const BELOW_EDGE = 40; // Sheet.tsx
const stop = await ensureServer();
const browser = await launch();
const results = [];

/** Starts a rAF loop in the page that logs the dialog's translateY and height each frame. */
async function startSampling(page) {
  await page.evaluate(() => {
    const log = [];
    window.__sheetFrames = log;
    let t0 = 0;
    const tick = (now) => {
      const el = document.querySelector('[role="dialog"]');
      if (el) {
        if (!t0) t0 = now;
        const transform = getComputedStyle(el).transform;
        const m = new DOMMatrixReadOnly(transform === "none" ? undefined : transform);
        log.push({ t: Math.round(now - t0), y: m.m42, h: el.offsetHeight });
      }
      // Runs until 1.2 s after the dialog first appears (a fresh loop per page, so no cap is needed before it).
      if (!t0 || now - t0 < 1200) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
}

async function check(label, route, open, preload) {
  const page = await newPage(browser, 390, { height: 844 });
  await gotoRoute(page, route);
  if (preload) await preload(page);
  await startSampling(page);
  await open(page);
  await page.getByRole("dialog").waitFor();
  await page.waitForTimeout(1500);
  const frames = await page.evaluate(() => window.__sheetFrames);
  await page.context().close();
  const travel = Math.max(...frames.map((f) => f.h)) + BELOW_EDGE;
  const bad = frames.filter((f) => f.y < -TOL || f.y > travel + TOL);
  const last = frames.at(-1);
  const rested = last && Math.abs(last.y) <= 1;
  const minY = Math.min(...frames.map((f) => f.y));
  const maxY = Math.max(...frames.map((f) => f.y));
  const ok = frames.length > 10 && bad.length === 0 && rested;
  results.push({
    label,
    ok,
    frames: frames.length,
    travel,
    minY: Math.round(minY * 10) / 10,
    maxY: Math.round(maxY * 10) / 10,
    restY: last ? Math.round(last.y * 10) / 10 : null,
    firstFrames: frames.slice(0, 8).map((f) => Math.round(f.y)),
    outOfRange: bad.slice(0, 10),
  });
  console.log(`${ok ? "pass" : "FAIL"}  ${label}: ${frames.length} frames, y ${minY.toFixed(1)} to ${maxY.toFixed(1)} (travel ${travel}), first ${frames.slice(0, 6).map((f) => Math.round(f.y)).join(" ")}, rest ${last?.y.toFixed(1)}`);
}

const openMenu = (page) => page.getByRole("button", { name: "Menu" }).click();
const preloadMenu = async (page) => {
  await page.getByRole("button", { name: "Menu" }).hover();
  await page.waitForTimeout(2000);
};
const submitForm = async (page) => {
  await fillForm(page);
  await page.locator(".submit-bar button[type=submit]").click();
};
// fillForm focuses the form, which preloads the chunk. "cold" submits at once, "preloaded" waits 2 s first.
const fillThenWait = async (page) => {
  await fillForm(page);
  await page.waitForTimeout(2000);
};
const submitOnly = (page) => page.locator(".submit-bar button[type=submit]").click();

await check("home menu, cold", "/", openMenu);
await check("home menu, preloaded", "/", openMenu, preloadMenu);
for (const route of ["/apply", "/scouts"]) {
  await check(`${route} confirmation, cold`, route, submitForm);
  await check(`${route} confirmation, preloaded`, route, submitOnly, fillThenWait);
}

await browser.close();
stop();
const failed = results.filter((r) => !r.ok);
writeFileSync(join(here, "sheet-frames.json"), JSON.stringify({ tolerance: TOL, failed: failed.length, results }, null, 2));
console.log(`sheet-frames: ${results.length - failed.length}/${results.length} pass`);
process.exit(failed.length ? 1 : 0);
