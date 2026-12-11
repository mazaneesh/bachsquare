// Accessibility states for the glass chrome (apple-design H2, H3, H4, H5 footer, L3, M3).
// Emulates, in Chromium at 390 x 844 (and 1280 for the dialog): default, Reduce Transparency (CDP media
// feature), Increase Contrast, forced colours, and text at 200 percent (root font size 200%). Checks
// computed styles of the nav capsule (top of page and over the dark act), the menu sheet and its grabber,
// the hero bubble, the phone submit bar and the form fields, then the confirmation sheet's Close control.
// Screenshots go to qa/screenshots/a11y-<state>-<surface>.png. Results go to qa/a11y-states.json.
// Usage: QA_ORIGIN=http://localhost:4176 node qa/a11y-states.mjs
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { ensureDir, ensureServer, fillForm, gotoRoute, here, launch, newPage, openSheet } from "./lib.mjs";

const shots = join(here, "screenshots");
ensureDir(shots);
const stop = await ensureServer();
const browser = await launch();
const checks = [];
const computed = {};
const check = (state, name, ok, detail) => {
  checks.push({ state, name, ok: Boolean(ok), detail });
  console.log(`${ok ? "pass" : "FAIL"}  [${state}] ${name}${detail !== undefined ? `: ${typeof detail === "string" ? detail : JSON.stringify(detail)}` : ""}`);
};

const PAPER = [244, 239, 230];
const INK = [22, 19, 16];
function parse(color) {
  const c = color.match(/color\(srgb ([\d.]+) ([\d.]+) ([\d.]+)(?: \/ ([\d.]+))?\)/);
  if (c) return { rgb: [c[1], c[2], c[3]].map((v) => Math.round(Number(v) * 255)), a: c[4] === undefined ? 1 : Number(c[4]) };
  const m = color.match(/rgba?\(([^)]+)\)/);
  if (!m) return null;
  const [r, g, b, a = "1"] = m[1].split(/[ ,/]+/).filter(Boolean);
  return { rgb: [Number(r), Number(g), Number(b)], a: Number(a) };
}
const lum = (rgb) =>
  rgb
    .map((v) => v / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
    .reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
const contrast = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};
const same = (rgb, target) => rgb && rgb.every((v, i) => Math.abs(v - target[i]) <= 1);
const opaque = (color) => parse(color)?.a === 1;

const STATES = {
  default: async () => {},
  "reduced-transparency": async (page) => {
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-transparency", value: "reduce" }] });
  },
  "more-contrast": (page) => page.emulateMedia({ contrast: "more" }),
  "forced-colors": (page) => page.emulateMedia({ forcedColors: "active" }),
  "text-200": async (page) => {
    await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
  },
};

const style = (page, selector, props, pseudo) =>
  page.evaluate(
    ([sel, keys, ps]) => {
      const el = document.querySelector(sel);
      if (!el) return null;
      const cs = getComputedStyle(el, ps ?? null);
      return Object.fromEntries(keys.map((k) => [k, cs.getPropertyValue(k)]));
    },
    [selector, props, pseudo],
  );

const GLASS = ["background-color", "backdrop-filter", "-webkit-backdrop-filter", "box-shadow", "color", "border-top-width", "border-top-color", "border-top-style"];
const flat = (v) => v === undefined || v === "" || v === "none";
const noBlur = (s) => Boolean(s) && flat(s["backdrop-filter"]) && flat(s["-webkit-backdrop-filter"]);

async function freshPage(state, width = 390, route = "/") {
  const page = await newPage(browser, width, { height: width < 768 ? 844 : 900 });
  await STATES[state](page);
  await gotoRoute(page, route);
  if (state === "text-200") await STATES[state](page); // re-apply after navigation, the style tag does not survive it
  return page;
}

async function scrollToAct(page) {
  await page.evaluate(() => {
    const act = document.querySelector(".thesis-act");
    if (act) window.scrollTo(0, act.getBoundingClientRect().top + window.scrollY + 40);
  });
  await page.waitForTimeout(500);
}

for (const state of ["default", "reduced-transparency", "more-contrast", "forced-colors"]) {
  // Home: capsule at the top, capsule over the act, bubble, menu sheet.
  let page = await freshPage(state);
  const capsuleTop = await style(page, ".nav-capsule", GLASS);
  await page.screenshot({ path: join(shots, `a11y-${state}-nav.png`), clip: { x: 0, y: 0, width: 390, height: 90 } });
  await scrollToAct(page);
  const capsuleDark = await style(page, ".nav-capsule", GLASS);
  await page.screenshot({ path: join(shots, `a11y-${state}-nav-dark.png`), clip: { x: 0, y: 0, width: 390, height: 90 } });
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(400);
  await page.locator(".hero-portrait").click();
  await page.waitForTimeout(700);
  const bubble = await style(page, ".bach-bubble", GLASS);
  const tail = await style(page, ".bach-bubble", ["background-color", "backdrop-filter"], "::before");
  const bubbleBox = await page.locator(".bach-bubble").boundingBox();
  if (bubbleBox) {
    const pad = 24;
    await page.screenshot({
      path: join(shots, `a11y-${state}-bubble.png`),
      clip: { x: 0, y: Math.max(0, bubbleBox.y - pad), width: 390, height: Math.min(844 - Math.max(0, bubbleBox.y - pad), bubbleBox.height + pad * 2) },
    });
  }
  await page.keyboard.press("Escape");
  await page.mouse.click(5, 830);
  await page.waitForTimeout(300);
  await page.getByRole("button", { name: "Menu" }).click();
  await page.getByRole("dialog").waitFor();
  await page.waitForTimeout(900);
  const sheet = await style(page, ".sheet-surface", GLASS);
  const grabber = await style(page, ".sheet-grabber", ["background-color", "forced-color-adjust"]);
  const tokens = await page.evaluate(() => {
    const cs = getComputedStyle(document.documentElement);
    return { rule: cs.getPropertyValue("--color-rule").trim(), inkSoft: cs.getPropertyValue("--color-ink-soft").trim(), scheme: cs.colorScheme };
  });
  await page.screenshot({ path: join(shots, `a11y-${state}-sheet.png`) });
  await page.context().close();

  // Apply at 390: fields and the sticky submit bar.
  page = await freshPage(state, 390, "/apply");
  const control = await style(page, ".form-control", ["border-top-color", "border-top-width"]);
  const bar = await style(page, ".submit-bar", GLASS);
  await page.evaluate(() => document.querySelector(".form-control")?.scrollIntoView({ block: "center" }));
  await page.waitForTimeout(300);
  await page.screenshot({ path: join(shots, `a11y-${state}-form.png`) });
  await page.context().close();

  const detail = { capsuleTop, capsuleDark, bubble, tail, sheet, grabber, tokens, control, bar };
  const borderRgb = parse(control?.["border-top-color"] ?? "")?.rgb;
  const borderRatio = borderRgb ? contrast(borderRgb, PAPER) : 0;

  if (state === "default") {
    check(state, "capsule is glass by default (sanity)", !noBlur(capsuleTop), capsuleTop?.["backdrop-filter"]);
    check(state, "capsule turns dark over the act (sanity for the scroll position)", same(parse(capsuleDark?.["background-color"] ?? "")?.rgb, INK), capsuleDark?.["background-color"]);
    check(state, "form control border at least 3:1 on paper (H4)", borderRatio >= 3, `${control?.["border-top-color"]} ${borderRatio.toFixed(2)}:1`);
    check(state, "color-scheme is light (L2)", tokens.scheme.trim() === "light", tokens.scheme);
  }

  if (state === "reduced-transparency" || state === "more-contrast") {
    check(state, "capsule opaque paper, no blur", opaque(capsuleTop?.["background-color"]) && same(parse(capsuleTop["background-color"]).rgb, PAPER) && noBlur(capsuleTop), [capsuleTop?.["background-color"], capsuleTop?.["backdrop-filter"]]);
    check(state, "capsule opaque ink over the act, paper text", opaque(capsuleDark?.["background-color"]) && same(parse(capsuleDark["background-color"]).rgb, INK) && same(parse(capsuleDark.color)?.rgb, PAPER) && noBlur(capsuleDark), [capsuleDark?.["background-color"], capsuleDark?.color]);
    check(state, "sheet opaque, no blur", opaque(sheet?.["background-color"]) && noBlur(sheet), [sheet?.["background-color"], sheet?.["backdrop-filter"]]);
    check(state, "bubble and tail opaque, no blur", opaque(bubble?.["background-color"]) && noBlur(bubble) && opaque(tail?.["background-color"]) && flat(tail?.["backdrop-filter"]), [bubble?.["background-color"], tail?.["background-color"]]);
    check(state, "submit bar opaque, no blur", opaque(bar?.["background-color"]) && noBlur(bar), [bar?.["background-color"], bar?.["backdrop-filter"]]);
  }

  if (state === "more-contrast") {
    check(state, "--color-rule is #8C8478 (3.22:1 on paper)", tokens.rule.toLowerCase() === "#8c8478", tokens.rule);
    check(state, "--color-ink-soft is #4A443C (8.40:1 on paper)", tokens.inkSoft.toLowerCase() === "#4a443c", tokens.inkSoft);
    check(state, "capsule has a 1px ink edge", capsuleTop?.["box-shadow"].includes("rgb(22, 19, 16) 0px 0px 0px 1px"), capsuleTop?.["box-shadow"]);
    check(state, "capsule has a 1px paper edge over the act", capsuleDark?.["box-shadow"].includes("rgb(244, 239, 230) 0px 0px 0px 1px"), capsuleDark?.["box-shadow"]);
    check(state, "bubble has a 1px ink edge", bubble?.["box-shadow"].includes("rgb(22, 19, 16) 0px 0px 0px 1px"), bubble?.["box-shadow"]);
    check(state, "sheet top edge is ink", same(parse(sheet?.["border-top-color"] ?? "")?.rgb, INK), sheet?.["border-top-color"]);
    const grab = parse(grabber?.["background-color"] ?? "")?.rgb;
    const sheetBg = parse(sheet?.["background-color"] ?? "")?.rgb;
    check(state, "grabber at least 3:1 on the sheet", grab && sheetBg && contrast(grab, sheetBg) >= 3, grab && sheetBg ? `${contrast(grab, sheetBg).toFixed(2)}:1` : null);
    check(state, "form control border at least 3:1 on paper", borderRatio >= 3, `${control?.["border-top-color"]} ${borderRatio.toFixed(2)}:1`);
  }

  if (state === "forced-colors") {
    for (const [name, s] of [["capsule", capsuleTop], ["sheet", sheet], ["bubble", bubble]]) {
      check(state, `${name} has a 1px solid border`, s?.["border-top-width"] === "1px" && s?.["border-top-style"] === "solid", [s?.["border-top-width"], s?.["border-top-style"], s?.["border-top-color"]]);
    }
    const g = parse(grabber?.["background-color"] ?? "");
    check(state, "grabber is visible (forced-color-adjust none, CanvasText)", grabber?.["forced-color-adjust"] === "none" && g && g.a > 0 && !same(g.rgb, parse(sheet?.["background-color"] ?? "")?.rgb ?? [-9, -9, -9]), grabber);
  }
  computed[state] = detail;
}

// Text at 200 percent: no sideways scroll, and the footer profile links stay inside the viewport.
for (const route of ["/", "/apply", "/scouts", "/portfolio"]) {
  const page = await freshPage("text-200", 390, route);
  await page.waitForTimeout(400);
  const r = await page.evaluate(() => {
    const vw = document.documentElement.clientWidth;
    const offenders = [];
    for (const el of document.querySelectorAll("body *")) {
      const b = el.getBoundingClientRect();
      if (b.width && b.right > vw + 1 && !el.closest("[aria-hidden=true]")) {
        const parentOver = el.parentElement && el.parentElement.getBoundingClientRect().right > vw + 1;
        if (!parentOver) offenders.push(`${el.tagName.toLowerCase()}.${[...el.classList].join(".")} right ${Math.round(b.right)}`);
      }
    }
    const footerLinks = [...document.querySelectorAll("footer ul[aria-label] a[href^='http']")].map((a) => Math.round(a.getBoundingClientRect().right));
    return { vw, scrollWidth: document.documentElement.scrollWidth, offenders: offenders.slice(0, 8), footerLinks };
  });
  const name = route === "/" ? "home" : route.slice(1);
  if (route === "/" || route === "/apply") {
    await page.screenshot({ path: join(shots, `a11y-text-200-${name}-nav.png`), clip: { x: 0, y: 0, width: 390, height: 90 } });
    await page.locator("footer").screenshot({ path: join(shots, `a11y-text-200-${name}-footer.png`) });
  }
  if (route === "/apply") await page.screenshot({ path: join(shots, "a11y-text-200-form.png") });
  check("text-200", `${route} footer profile links inside the viewport (H5 footer)`, r.footerLinks.every((x) => x <= r.vw), r.footerLinks);
  check("text-200", `${route} no sideways scroll`, r.scrollWidth <= r.vw, { scrollWidth: r.scrollWidth, vw: r.vw, offenders: r.offenders });
  await page.context().close();
}
{
  const page = await freshPage("text-200", 390, "/");
  await page.getByRole("button", { name: "Menu" }).click();
  await page.getByRole("dialog").waitFor();
  await page.waitForTimeout(900);
  await page.screenshot({ path: join(shots, "a11y-text-200-sheet.png") });
  await page.context().close();
}

// Confirmation sheet (390) and dialog (1280): a Close control, 44px, focus order and return (M3).
for (const width of [390, 1280]) {
  const page = await newPage(browser, width);
  await gotoRoute(page, "/apply");
  await openSheet(page);
  const dialog = page.getByRole("dialog");
  const close = dialog.getByRole("button", { name: "Close" });
  const box = await close.boundingBox();
  check("default", `${width} confirmation has Close, at least 44 x 44`, box && box.width >= 44 && box.height >= 44, box && { w: Math.round(box.width), h: Math.round(box.height) });
  const first = await page.evaluate(() => ({ tag: document.activeElement?.tagName, text: document.activeElement?.textContent?.trim() }));
  check("default", `${width} initial focus on the action`, first.tag === "A", first);
  await page.screenshot({ path: join(shots, `a11y-default-confirmation-${width}.png`) });
  await page.keyboard.press("Tab");
  const afterTab = await page.evaluate(() => document.activeElement?.textContent?.trim());
  check("default", `${width} Tab wraps from the action to Close`, afterTab === "Close", afterTab);
  await page.keyboard.press("Enter");
  await dialog.waitFor({ state: "detached" });
  const back = await page.evaluate(() => ({ type: document.activeElement?.getAttribute("type"), cls: document.activeElement?.className }));
  check("default", `${width} Close dismisses and returns focus to Submit`, back.type === "submit", back);
  await page.context().close();
}
// Same Close control under the states that change the chrome.
for (const state of ["more-contrast", "forced-colors", "reduced-transparency"]) {
  const page = await freshPage(state, 390, "/apply");
  await fillForm(page);
  await page.locator(".submit-bar button[type=submit]").click();
  await page.getByRole("dialog").waitFor();
  await page.waitForTimeout(900);
  await page.screenshot({ path: join(shots, `a11y-${state}-confirmation-390.png`) });
  await page.context().close();
}

await browser.close();
stop();
const failed = checks.filter((c) => !c.ok);
writeFileSync(join(here, "a11y-states.json"), JSON.stringify({ failed: failed.length, checks, computed }, null, 2));
console.log(`a11y-states: ${checks.length - failed.length}/${checks.length} pass`);
process.exit(failed.length ? 1 : 0);
