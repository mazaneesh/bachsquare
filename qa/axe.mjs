// axe-core on every route at 390 and 1280, plus menu open and each confirmation sheet open.
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { ensureServer, gotoRoute, here, launch, newPage, openMenu, openSheet, routeName, routes } from "./lib.mjs";

const stop = await ensureServer();
const browser = await launch();
const results = [];

async function run(page, label) {
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"]).analyze();
  results.push({
    label,
    violations: r.violations.map((v) => ({ id: v.id, impact: v.impact, help: v.help, nodes: v.nodes.map((n) => n.target.join(" ")) })),
    passes: r.passes.length,
    incomplete: r.incomplete.map((v) => v.id),
  });
}

for (const width of [390, 1280]) {
  for (const route of routes) {
    const page = await newPage(browser, width);
    await gotoRoute(page, route);
    await run(page, `${routeName(route)} ${width}`);
    if (width === 390 && route === "/") {
      await openMenu(page);
      await run(page, `menu open ${width}`);
    }
    if (route === "/apply" || route === "/scouts") {
      await openSheet(page);
      await run(page, `${routeName(route)} sheet open ${width}`);
    }
    await page.context().close();
  }
}
await browser.close();
stop();
const total = results.reduce((n, r) => n + r.violations.length, 0);
writeFileSync(join(here, "axe.json"), JSON.stringify({ totalViolations: total, results }, null, 2));
for (const r of results) if (r.violations.length) console.log(r.label, JSON.stringify(r.violations));
console.log(`axe: ${total} violations across ${results.length} scans`);
process.exit(total ? 1 : 0);
