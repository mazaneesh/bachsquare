// Greek letters in the display face at 16px and 96px, next to Latin.
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { ensureServer, ensureDir, here, launch, newPage, urlFor } from "./lib.mjs";

const stop = await ensureServer();
const browser = await launch();
const page = await newPage(browser, 900, { height: 600 });
await page.goto(urlFor("/"));
await page.evaluate(() => document.fonts.ready);
const sample = "Phi Beta Jeta φβζ βλτ";
await page.evaluate((text) => {
  document.body.innerHTML = `<div id="g" style="padding:24px;background:#F4EFE6;color:#161310;font-family:'Source Serif 4 Variable',serif">
    <p style="font-size:16px;max-width:none">${text}</p>
    <p style="font-size:96px;line-height:1.1;max-width:none">${text}</p>
    <p style="font-size:96px;line-height:1.1;max-width:none;font-family:Georgia,serif">${text} (Georgia fallback, for contrast)</p></div>`;
}, sample);
await page.evaluate((t) => document.fonts.load("16px 'Source Serif 4 Variable'", t), sample);
await page.evaluate((t) => document.fonts.load("96px 'Source Serif 4 Variable'", t), sample);
await page.evaluate((t) => document.fonts.load("96px 'Inter Variable'", t), sample);
await page.waitForTimeout(500);
const info = await page.evaluate((text) => {
  const faces = [...document.fonts].filter((f) => f.family.includes("Source Serif") && f.status === "loaded").map((f) => `${f.style} ${f.unicodeRange.slice(0, 30)}`);
  return {
    check16: document.fonts.check("16px 'Source Serif 4 Variable'", text),
    check96: document.fonts.check("96px 'Source Serif 4 Variable'", text),
    greek: document.fonts.check("96px 'Source Serif 4 Variable'", "φβζ βλτ"),
    // The lowercase Greek must come from the web fonts, not a fallback. A glyph missing from the family is
    // drawn by the system fallback, so it measures exactly as it does in plain monospace. The control letter
    // (Cyrillic zhe, not in the subset) shows the method catches a missing glyph.
    greekGlyphs: ["'Source Serif 4 Variable'", "'Inter Variable'"].every((family) => {
      const ctx = document.createElement("canvas").getContext("2d");
      const w = (font, ch) => {
        ctx.font = font;
        return ctx.measureText(ch).width;
      };
      const own = (ch) => Math.abs(w(`96px ${family}, monospace`, ch) - w("96px monospace", ch)) > 0.01;
      return [...("φβζλτ")].every(own) && !own("\u0436");
    }),
    loaded: faces,
  };
}, sample);
// Greek face loaded means the Greek range file was fetched, so the glyphs come from Source Serif and not a fallback.
const greekLoaded = info.loaded.some((l) => /U\+0?3[9a-c]/i.test(l));
ensureDir(join(here, "screenshots"));
await page.locator("#g").screenshot({ path: join(here, "screenshots/greek-glyphs.png") });
await browser.close();
stop();
const pass = info.check16 && info.check96 && info.greek && info.greekGlyphs && greekLoaded;
writeFileSync(join(here, "glyphs.json"), JSON.stringify({ pass, ...info, greekLoaded }, null, 2));
console.log(`glyphs: ${pass ? "PASS" : "FAIL"} ${JSON.stringify(info)}`);
process.exit(pass ? 0 : 1);
