// Stand-in for the taste-skill consistency gate, at 390 and 1280.
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { ensureServer, gotoRoute, here, launch, newPage, routeName, routes } from "./lib.mjs";

const stop = await ensureServer();
const browser = await launch();
const checks = [];
const add = (name, route, width, pass, detail = "") => checks.push({ name, route, width, pass, detail });

function inPage() {
  const out = { cards: [], gutters: [], wide: [], small: [], body: [], inputs: [], hero: null };
  const vw = document.documentElement.clientWidth;
  const r = (el) => el.getBoundingClientRect();
  const vis = (el) => {
    const s = getComputedStyle(el);
    const b = r(el);
    return s.display !== "none" && s.visibility !== "hidden" && b.width > 0 && b.height > 0;
  };
  // sibling card groups
  const groups = [
    "#programs article",
    "#team article",
    "#thesis article",
    "#voices figure",
    "#process li",
    "main form fieldset",
  ];
  for (const sel of groups) {
    const els = [...document.querySelectorAll(sel)].filter(vis);
    if (els.length < 2) continue;
    out.cards.push({
      sel,
      pad: els.map((e) => {
        const s = getComputedStyle(e);
        return [s.paddingTop, s.paddingRight, s.paddingBottom, s.paddingLeft].join(" ");
      }),
      tops: els.map((e) => Math.round(r(e).top)),
      heights: els.map((e) => r(e).height),
      sameRow: els.every((e) => Math.abs(r(e).top - r(els[0]).top) < 2),
    });
  }
  // gutters
  for (const el of document.querySelectorAll("main .page-container, footer .page-container")) {
    const b = r(el);
    const s = getComputedStyle(el);
    const left = b.left + parseFloat(s.paddingLeft);
    const right = vw - b.right + parseFloat(s.paddingRight);
    out.gutters.push({ id: el.closest("section,footer,main")?.id || el.closest("footer")?.tagName || "page", left, right });
  }
  const nav = document.querySelector("header nav");
  if (nav) {
    const b = r(nav);
    const s = getComputedStyle(nav);
    out.gutters.push({ id: "nav", left: b.left + parseFloat(s.paddingLeft), right: vw - b.right + parseFloat(s.paddingRight) });
  }
  // overflow
  out.scrollW = document.documentElement.scrollWidth;
  out.vw = vw;
  for (const el of document.querySelectorAll("body *")) {
    if (!vis(el) || el.closest(".strings")) continue;
    const b = r(el);
    if (b.right > vw + 0.5 || b.left < -0.5) out.wide.push(el.tagName + "." + String(el.className).slice(0, 40));
  }
  // tap targets
  for (const el of document.querySelectorAll("a[href], button, input, select, textarea, summary")) {
    if (!vis(el) || el.closest(".sr-only")) continue;
    if (el.classList.contains("skip-to-content")) continue;
    const b = r(el);
    if (b.width < 43.5 || b.height < 43.5) out.small.push(`${el.tagName} "${(el.textContent || el.name || "").trim().slice(0, 24)}" ${Math.round(b.width)}x${Math.round(b.height)}`);
  }
  // text sizes
  const seen = new Set();
  for (const el of document.querySelectorAll("main p, main li, main dd, main td, main dt, main th, footer p")) {
    if (!vis(el) || el.closest(".sr-only") || !el.textContent.trim()) continue;
    const fs = parseFloat(getComputedStyle(el).fontSize);
    out.body.push({ fs, text: el.textContent.trim().slice(0, 30), tag: el.tagName, small: !!el.closest(".text-small") });
  }
  for (const el of document.querySelectorAll("input, select, textarea")) {
    if (!vis(el)) continue;
    out.inputs.push(parseFloat(getComputedStyle(el).fontSize));
  }
  return out;
}

for (const width of [390, 1280]) {
  for (const route of routes) {
    const page = await newPage(browser, width);
    await gotoRoute(page, route);
    const d = await page.evaluate(inPage);
    const rn = routeName(route);
    for (const c of d.cards) {
      const pads = new Set(c.pad);
      add(`cards ${c.sel} padding equal`, rn, width, pads.size === 1, [...pads].join(" | "));
      if (c.sameRow) {
        const h = c.heights;
        add(`cards ${c.sel} height equal`, rn, width, Math.max(...h) - Math.min(...h) <= 1, h.map((x) => x.toFixed(1)).join(", "));
      }
    }
    for (const g of d.gutters) add(`gutter ${g.id} equal`, rn, width, Math.abs(g.left - g.right) <= 1, `${g.left.toFixed(1)} / ${g.right.toFixed(1)}`);
    if (d.gutters.length > 1) {
      const lefts = d.gutters.map((g) => g.left);
      add("section left edges align", rn, width, Math.max(...lefts) - Math.min(...lefts) <= 1, lefts.map((x) => x.toFixed(1)).join(", "));
    }
    add("no element wider than viewport", rn, width, d.wide.length === 0 && d.scrollW <= d.vw, `scrollWidth ${d.scrollW} vs ${d.vw} ${d.wide.slice(0, 3).join(", ")}`);
    add("tap targets at least 44x44", rn, width, d.small.length === 0, d.small.slice(0, 4).join("; "));
    const minInput = d.inputs.length ? Math.min(...d.inputs) : 16;
    add("inputs at least 16px", rn, width, minInput >= 16, `${minInput}px`);
    if (width === 390) {
      const bad = d.body.filter((b) => b.fs < 17 && !b.small && !(b.tag === "TD" || b.tag === "TH" || b.tag === "DT" || b.tag === "DD"));
      add("body text at least 17px", rn, width, bad.length === 0, bad.slice(0, 3).map((b) => `${b.fs}px "${b.text}"`).join("; "));
    }
    await page.context().close();
  }
}

// hero sizes attribute matches rendered widths
for (const width of [360, 390, 430, 768, 1024, 1280, 1536]) {
  const height = width < 768 ? 740 : 900;
  const page = await newPage(browser, width, { height });
  await gotoRoute(page, "/");
  const r = await page.evaluate(() => {
    const img = document.querySelector(".hero-mark");
    const sizes = img.getAttribute("sizes");
    const entries = sizes.split(/,(?![^(]*\))/).map((s) => s.trim());
    let slot = null;
    for (const e of entries) {
      const m = e.match(/^(\(.*\))\s+(\S.*)$/);
      const media = m ? m[1] : null;
      const len = m ? m[2] : e;
      if (!media || matchMedia(media).matches) {
        const probe = document.createElement("div");
        probe.style.cssText = `position:absolute;visibility:hidden;width:${len}`;
        document.body.appendChild(probe);
        slot = probe.getBoundingClientRect().width;
        probe.remove();
        break;
      }
    }
    const btn = [...document.querySelectorAll(".hero a.btn")].pop().getBoundingClientRect();
    return { slot, rendered: img.getBoundingClientRect().width, btnBottom: btn.bottom, vh: innerHeight };
  });
  add("hero sizes matches rendered width", "home", width, Math.abs(r.slot - r.rendered) <= 1.5, `sizes ${r.slot?.toFixed(1)} rendered ${r.rendered.toFixed(1)}`);
  if (width === 360) add("hero secondary button above fold at 360x740", "home", width, r.btnBottom <= r.vh, `bottom ${Math.round(r.btnBottom)} of ${r.vh}`);
  await page.context().close();
}

// Stacked pillar cards: wherever they stick, each whole card fits between its sticky top and the
// bottom of the viewport, so no text is trapped under the next card. Phones get a plain list.
for (const [width, height] of [
  [390, 844],
  [768, 660],
  [768, 1024],
  [1024, 660],
  [1280, 660],
  [1280, 800],
  [1536, 900],
]) {
  const page = await newPage(browser, width, { height });
  await gotoRoute(page, "/");
  const r = await page.evaluate(() =>
    [...document.querySelectorAll(".pillar")].map((li) => {
      const s = getComputedStyle(li);
      const card = li.querySelector(".pillar-card").getBoundingClientRect().height;
      return { sticky: s.position === "sticky", bottom: parseFloat(s.top) + card, vh: innerHeight };
    }),
  );
  const sticky = r.some((x) => x.sticky);
  const worst = Math.max(...r.map((x) => x.bottom));
  const pass = !sticky || worst <= height;
  add(`pillar cards fit below their sticky offset at ${width}x${height}`, "home", width, pass, sticky ? `deepest card bottom ${Math.round(worst)} of ${height}` : "not stacked");
  if (width < 768) add("pillars do not stack on phones", "home", width, !sticky, sticky ? "sticky" : "plain list");
  await page.context().close();
}

await browser.close();
stop();
const failed = checks.filter((c) => !c.pass);
writeFileSync(join(here, "consistency.json"), JSON.stringify({ pass: failed.length === 0, total: checks.length, failed: failed.length, checks }, null, 2));
for (const f of failed) console.log("FAIL", f.route, f.width, f.name, f.detail);
console.log(`consistency: ${checks.length - failed.length}/${checks.length} passed`);
process.exit(failed.length ? 1 : 0);
