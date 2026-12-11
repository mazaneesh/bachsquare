// Lighthouse, default mobile emulation and throttling. Three runs per route, median by performance.
// Usage: node lighthouse.mjs [--url https://mazaneesh.github.io/bachsquare/] [--runs 3]
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { launch as launchChrome } from "chrome-launcher";
import lighthouse from "lighthouse";
import { arg, ensureDir, ensureServer, here, routeName, routes } from "./lib.mjs";

const given = arg("url", null);
const runs = Number(arg("runs", "3"));
const chromePath = process.env.CHROME_PATH ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const outDir = join(here, "lighthouse");
ensureDir(outDir);

let base;
let stop = () => {};
if (given) base = given.endsWith("/") ? given : `${given}/`;
else {
  stop = await ensureServer();
  base = `${process.env.QA_ORIGIN ?? "http://localhost:4173"}${process.env.QA_BASE ?? "/bachsquare/"}`;
}
const https = base.startsWith("https:");
const suffix = given ? "-live" : "";

const summary = { base, https, generated: new Date().toISOString(), routes: {} };
const httpOnly = new Set(["is-on-https", "redirects-http", "uses-http2"]);

for (const route of routes) {
  const url = base + (route === "/" ? "" : `${route.slice(1)}/`); // the prerendered route HTML, see lib.mjs urlFor
  const results = [];
  for (let i = 0; i < runs; i++) {
    const chrome = await launchChrome({ chromePath, chromeFlags: ["--headless=new", "--no-sandbox"] });
    try {
      const r = await lighthouse(url, { port: chrome.port, output: ["json", "html"], logLevel: "error" });
      results.push(r);
    } finally {
      await chrome.kill();
    }
  }
  const perf = (r) => r.lhr.categories.performance.score;
  const sorted = [...results].sort((a, b) => perf(a) - perf(b));
  const med = sorted[Math.floor(sorted.length / 2)];
  const cat = (k) => Math.round((med.lhr.categories[k].score ?? 0) * 100);
  const failing = Object.values(med.lhr.audits)
    .filter((a) => a.score !== null && a.score < 1 && a.scoreDisplayMode !== "informative" && a.scoreDisplayMode !== "notApplicable" && a.scoreDisplayMode !== "manual")
    .map((a) => ({ id: a.id, score: a.score, title: a.title, localHttpOnly: !https && httpOnly.has(a.id) }));
  const m = med.lhr.audits;
  summary.routes[routeName(route)] = {
    url,
    performance: cat("performance"),
    accessibility: cat("accessibility"),
    bestPractices: cat("best-practices"),
    seo: cat("seo"),
    allPerformanceRuns: results.map(perf).map((s) => Math.round(s * 100)),
    metrics: {
      FCP: m["first-contentful-paint"].displayValue,
      LCP: m["largest-contentful-paint"].displayValue,
      TBT: m["total-blocking-time"].displayValue,
      CLS: m["cumulative-layout-shift"].numericValue,
      SI: m["speed-index"].displayValue,
    },
    failingAudits: failing,
  };
  writeFileSync(join(outDir, `${routeName(route)}${suffix}.html`), med.report[1]);
  writeFileSync(join(outDir, `${routeName(route)}${suffix}.json`), med.report[0]);
  const s = summary.routes[routeName(route)];
  console.log(`${routeName(route).padEnd(9)} perf ${s.performance} (runs ${s.allPerformanceRuns.join("/")}) a11y ${s.accessibility} bp ${s.bestPractices} seo ${s.seo} CLS ${s.metrics.CLS?.toFixed(4)} LCP ${s.metrics.LCP}`);
  for (const f of failing) console.log(`   audit ${f.id} ${f.score}${f.localHttpOnly ? " (local http only)" : ""}`);
}
stop();
writeFileSync(join(outDir, `summary${suffix}.json`), JSON.stringify(summary, null, 2));
const bad = Object.entries(summary.routes).filter(([, s]) => {
  const bpFails = s.failingAudits.filter((f) => !f.localHttpOnly).length;
  return s.performance < 95 || s.accessibility < 100 || s.seo < 100 || (s.bestPractices < 100 && (https || bpFails > 0));
});
process.exit(bad.length ? 1 : 0);
