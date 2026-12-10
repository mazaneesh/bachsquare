// v2 review screenshots: hero, thesis dark act, pillars mid-scroll and programs at 390x844 and 1280x800,
// plus a pointer sweep and a touch drag across the hero captured mid-pluck. Writes qa/screenshots/v2-*.png.
// Usage: node v2-shots.mjs   (QA_ORIGIN and QA_BASE as in lib.mjs)
import { join } from "node:path";
import { ensureDir, ensureServer, here, launch, settle, urlFor } from "./lib.mjs";

const out = join(here, "screenshots");
ensureDir(out);
const stop = await ensureServer();
const browser = await launch();
const only = process.argv.slice(2);
const want = (name) => only.length === 0 || only.some((o) => name.includes(o));

async function open(width, height, touch = false) {
  const context = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: 2,
    hasTouch: touch,
    isMobile: false,
    reducedMotion: "no-preference",
  });
  const page = await context.newPage();
  await page.goto(urlFor("/"));
  await settle(page, 1800);
  return page;
}

const shot = async (page, name) => {
  await page.screenshot({ path: join(out, `v2-${name}.png`) });
  console.log(`v2-${name}.png`);
};

// Scroll so that a point inside an element's scroll range is reached, then let timelines catch up.
async function scrollToFraction(page, selector, fraction) {
  await page.evaluate(
    ([sel, f]) => {
      const el = document.querySelector(sel);
      const r = el.getBoundingClientRect();
      const top = r.top + scrollY;
      const range = Math.max(0, r.height - innerHeight);
      scrollTo(0, top + range * f);
    },
    [selector, fraction],
  );
  await page.waitForTimeout(500);
}

for (const [w, h] of [
  [390, 844],
  [1280, 800],
]) {
  const tag = `${w}`;
  if (want(`hero-${tag}`)) {
    const page = await open(w, h);
    await page.waitForTimeout(1200);
    await shot(page, `hero-${tag}`);
    await page.context().close();
  }
  if (want(`thesis-${tag}`)) {
    const page = await open(w, h);
    await scrollToFraction(page, ".thesis-track", 0.0);
    await shot(page, `thesis-start-${tag}`);
    await scrollToFraction(page, ".thesis-track", 0.42);
    await shot(page, `thesis-${tag}`);
    await scrollToFraction(page, ".thesis-track", 1);
    await shot(page, `thesis-end-${tag}`);
    await page.context().close();
  }
  if (want(`pillars-${tag}`)) {
    const page = await open(w, h);
    await page.evaluate(() => {
      const el = document.querySelector(".pillars-intro");
      scrollTo(0, el.getBoundingClientRect().top + scrollY - 120);
    });
    await page.waitForTimeout(400);
    await shot(page, `pillars-intro-${tag}`);
    await scrollToFraction(page, ".pillars", 0.45);
    await shot(page, `pillars-${tag}`);
    await scrollToFraction(page, ".pillars", 0.8);
    await shot(page, `pillars-late-${tag}`);
    await page.context().close();
  }
  if (want(`programs-${tag}`)) {
    const page = await open(w, h);
    await page.evaluate(() => {
      const el = document.querySelector("#programs");
      scrollTo(0, el.getBoundingClientRect().top + scrollY);
    });
    await page.waitForTimeout(600);
    await shot(page, `programs-${tag}`);
    await page.evaluate(() => scrollBy(0, innerHeight * 0.8));
    await page.waitForTimeout(600);
    await shot(page, `programs-b-${tag}`);
    await page.evaluate(() => {
      const el = document.querySelector("#process");
      scrollTo(0, el.getBoundingClientRect().top + scrollY);
    });
    await page.waitForTimeout(600);
    await shot(page, `process-${tag}`);
    await page.context().close();
  }
}

// Team section, scrolled through first so the lazy portraits load and the reveals finish. JPEG, element crop.
for (const w of [390, 1280]) {
  if (!want(`team-${w}`)) continue;
  const page = await open(w, w < 768 ? 844 : 800);
  const team = page.locator("#team");
  await team.scrollIntoViewIfNeeded();
  await page.evaluate(async () => {
    const el = document.querySelector("#team");
    const end = el.getBoundingClientRect().bottom + scrollY;
    for (let y = el.getBoundingClientRect().top + scrollY - innerHeight; y < end; y += innerHeight / 2) {
      scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 150));
    }
    await Promise.all([...el.querySelectorAll("img")].map((i) => i.decode().catch(() => {})));
  });
  await page.waitForTimeout(600);
  // An element capture taller than the viewport is stitched, and fixed chrome lands mid-image. Hide it.
  await page.addStyleTag({ content: ".nav-shell, .skip-to-content { visibility: hidden !important; }" });
  await team.screenshot({ path: join(out, `v2-team-${w}.jpg`), type: "jpeg", quality: 80, animations: "disabled" });
  console.log(`v2-team-${w}.jpg`);
  await page.context().close();
}

// Mouse sweep across the hero at 1280, screenshot mid-pluck.
if (want("pluck-mouse")) {
  const page = await open(1280, 800);
  await page.mouse.move(300, 90);
  const steps = 14;
  for (let i = 1; i <= steps; i++) {
    await page.mouse.move(300 + i * 40, 90 + (i * 640) / steps);
    await page.waitForTimeout(16);
  }
  await shot(page, "pluck-mouse-1280");
  await page.waitForTimeout(350);
  await shot(page, "pluck-mouse-later-1280");
  await page.context().close();
}

// Touch drag on a phone: dispatch real touch events through CDP.
if (want("pluck-touch")) {
  const page = await open(390, 844, true);
  const cdp = await page.context().newCDPSession(page);
  const pt = (x, y) => [{ x, y, id: 1 }];
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: pt(40, 130) });
  for (let i = 1; i <= 16; i++) {
    await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: pt(40 + i * 19, 130 + i * 40) });
    await page.waitForTimeout(16);
  }
  await shot(page, "pluck-touch-390");
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  // A sideways drag along the middle staff.
  await page.waitForTimeout(1500);
  const y = await page.evaluate(() => document.querySelector(".hero").getBoundingClientRect().height * 0.5);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: pt(30, y) });
  for (let i = 1; i <= 14; i++) {
    await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: pt(30 + i * 22, y + Math.sin(i) * 3) });
    await page.waitForTimeout(16);
  }
  await shot(page, "pluck-touch-slide-390");
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await page.context().close();
}

await browser.close();
stop();
