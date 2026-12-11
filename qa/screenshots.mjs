// Full page screenshots: six widths times every route, plus the menu and both confirmation sheets.
import { writeFileSync, rmSync, existsSync } from "node:fs";
import { join } from "node:path";
import { ensureDir, ensureServer, gotoRoute, here, launch, newPage, openMenu, openSheet, routeName, routes, settle, widths } from "./lib.mjs";

const out = join(here, "screenshots");
ensureDir(out);
const stop = await ensureServer();
const browser = await launch();
const written = [];

async function save(page, name, opts = {}) {
  const png = join(out, `${name}.png`);
  const jpg = join(out, `${name}.jpg`);
  for (const f of [png, jpg]) if (existsSync(f)) rmSync(f);
  const buf = await page.screenshot({ fullPage: true, type: "png", ...opts });
  if (buf.length > 1024 * 1024) {
    const small = await page.screenshot({ fullPage: true, type: "jpeg", quality: 70, ...opts });
    writeFileSync(jpg, small);
    written.push(`${name}.jpg`);
  } else {
    writeFileSync(png, buf);
    written.push(`${name}.png`);
  }
}

// Full-page captures use reduced motion. Scroll-driven reveals and the sticky thesis act are tied to the
// scroll position, and a full-page capture renders everything below the fold in its pre-scroll state, so
// without this the lower sections would show as blank. Reduced motion shows the plain static layout.
// The v2 scroll states are captured at real scroll positions by v2-shots.mjs.
for (const width of widths) {
  for (const route of routes) {
    const page = await newPage(browser, width, { reducedMotion: "reduce" });
    await gotoRoute(page, route);
    // Writing covers below the fold render as they come near, so pass over the page before the capture.
    await page.evaluate(async () => {
      for (let y = 0; y < document.documentElement.scrollHeight; y += 600) {
        window.scrollTo(0, y);
        await new Promise((r) => setTimeout(r, 30));
      }
      window.scrollTo(0, 0);
    });
    await settle(page, 300);
    await save(page, `${routeName(route)}-${width}`);
    await page.context().close();
  }
}

for (const width of [390, 1280]) {
  for (const route of ["/apply", "/scouts"]) {
    const page = await newPage(browser, width);
    await gotoRoute(page, route);
    await openSheet(page);
    await save(page, `sheet-${routeName(route)}-${width}`, { fullPage: false });
    await page.context().close();
  }
}
{
  const page = await newPage(browser, 390);
  await gotoRoute(page, "/");
  await openMenu(page);
  await save(page, "menu-390", { fullPage: false });
  await page.context().close();
}

await browser.close();
stop();
console.log(`screenshots: ${written.length} files in qa/screenshots`);
