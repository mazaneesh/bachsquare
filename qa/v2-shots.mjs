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

async function open(width, height, touch = width < 768) {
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

// v3 sections at 390x844 and 1280x800.
async function toSection(page, selector, offset = 0) {
  await page.evaluate(
    ([sel, off]) => {
      const el = document.querySelector(sel);
      scrollTo(0, el.getBoundingClientRect().top + scrollY - off);
    },
    [selector, offset],
  );
  await page.waitForTimeout(700);
}
for (const [w, h] of [
  [390, 844],
  [1280, 800],
]) {
  const tag = `${w}`;
  if (want(`figures-${tag}`)) {
    const page = await open(w, h);
    await toSection(page, ".figures-band", w < 768 ? 300 : 260);
    await page.waitForTimeout(1300);
    await shot(page, `figures-${tag}`);
    await page.context().close();
  }
  if (want(`timeline-${tag}`)) {
    const page = await open(w, h);
    if (w >= 1024) {
      for (const f of [0.35, 0.55, 0.8]) {
        await scrollToFraction(page, ".thesis-track", f);
        await shot(page, `timeline-${Math.round(f * 100)}-${tag}`);
      }
    } else {
      // Phones: the timeline follows the statement. Mid-draw is the silent stretch crossing the line.
      for (const [name, sel, off] of [
        ["start", ".tl", 0.55],
        ["mid", ".tl-silent", 0.3],
        ["end", ".tl-last", 0.5],
      ]) {
        await page.evaluate(
          ([s, o]) => {
            const el = document.querySelector(s);
            scrollTo(0, el.getBoundingClientRect().top + scrollY - innerHeight * o);
          },
          [sel, off],
        );
        await page.waitForTimeout(600);
        await shot(page, `timeline-${name}-${tag}`);
      }
    }
    await page.context().close();
  }
  if (want(`pillarimg-${tag}`)) {
    const page = await open(w, h);
    await page.evaluate(async () => {
      for (const img of document.querySelectorAll(".pillar-img")) img.loading = "eager";
      await Promise.all([...document.querySelectorAll(".pillar-img")].map((i) => i.decode().catch(() => {})));
    });
    await toSection(page, ".pillars", w < 768 ? 90 : 100);
    await shot(page, `pillarimg-a-${tag}`);
    await scrollToFraction(page, ".pillars", 0.5);
    await shot(page, `pillarimg-b-${tag}`);
    await page.context().close();
  }
  if (want(`catalogue-${tag}`)) {
    const page = await open(w, h);
    await toSection(page, "#catalogue", 40);
    await shot(page, `catalogue-${tag}`);
    await toSection(page, ".works", w < 768 ? 120 : 160);
    if (w >= 768) {
      const box = await page.locator(".work").nth(2).boundingBox();
      await page.mouse.move(box.x + 200, box.y + box.height / 2);
      await page.waitForTimeout(600);
    }
    await shot(page, `catalogue-hover-${tag}`);
    await page.context().close();
  }
  if (want(`voices-${tag}`)) {
    const page = await open(w, h);
    await toSection(page, "#voices", 20);
    await shot(page, `voices-${tag}`);
    await page.context().close();
  }
  if (want(`questions-${tag}`)) {
    const page = await open(w, h);
    await toSection(page, "#questions", 20);
    await page.locator(".faq-q").nth(1).click();
    await page.waitForTimeout(700);
    await shot(page, `questions-${tag}`);
    await page.context().close();
  }
}

// The portrait speech bubble, each of the three remarks (their lengths differ), at phone, tablet and
// desktop sizes. It must never cover Bach's eyes, and from 768px never the headline.
for (const [w, h] of [
  [390, 844],
  [768, 1024],
  [1024, 768],
  [1280, 800],
  [1536, 900],
]) {
  const tag = `${w}x${h}`;
  if (!want(`bubble-${tag}`)) continue;
  const page = await open(w, h);
  for (let q = 1; q <= 3; q++) {
    await page.locator(".hero-portrait").click();
    await page.waitForTimeout(700);
    await shot(page, `bubble-${tag}-q${q}`);
  }
  await page.context().close();
}

// Full page at 390, after scrolling through so lazy images load. JPEG.
// A full-page capture grows the viewport to the page height, which stalls the scroll timelines, so it
// uses the reduced motion rendering: everything drawn, nothing waiting on scroll.
if (want("full-390")) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, reducedMotion: "reduce" });
  const page = await context.newPage();
  await page.goto(urlFor("/"));
  await settle(page, 1500);
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 400) {
      scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 60));
    }
    await Promise.all([...document.querySelectorAll("img")].map((i) => i.decode().catch(() => {})));
    scrollTo(0, 0);
  });
  await page.addStyleTag({ content: ".nav-shell, .skip-to-content { visibility: hidden !important; }" });
  await page.waitForTimeout(600);
  await page.screenshot({ path: join(out, "v3-full-390.jpg"), type: "jpeg", quality: 70, fullPage: true });
  console.log("v3-full-390.jpg");
  await page.context().close();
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
