// Cumulative layout shift on direct load of every route at 390 and 1280, via a PerformanceObserver.
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { ensureServer, here, launch, newPage, routeName, routes, settle, urlFor } from "./lib.mjs";

const stop = await ensureServer();
const browser = await launch();
const rows = [];
for (const width of [390, 1280]) {
  for (const route of routes) {
    const page = await newPage(browser, width);
    await page.addInitScript(() => {
      window.__cls = 0;
      new PerformanceObserver((list) => {
        for (const e of list.getEntries()) if (!e.hadRecentInput) window.__cls += e.value;
      }).observe({ type: "layout-shift", buffered: true });
    });
    await page.goto(urlFor(route));
    await settle(page, 1500);
    await page.mouse.wheel(0, 2000);
    await page.waitForTimeout(500);
    rows.push({ route: routeName(route), width, cls: Number((await page.evaluate(() => window.__cls)).toFixed(4)) });
    await page.context().close();
  }
}
await browser.close();
stop();
const worst = Math.max(...rows.map((r) => r.cls));
writeFileSync(join(here, "cls.json"), JSON.stringify({ pass: worst < 0.01, worst, rows }, null, 2));
console.log(`cls: worst ${worst} (gate under 0.01) ${rows.map((r) => `${r.route}@${r.width}=${r.cls}`).join(" ")}`);
process.exit(worst < 0.01 ? 0 : 1);
