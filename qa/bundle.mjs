// JavaScript gzip size on first load of /, fonts requested and preloaded.
import { writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { join } from "node:path";
import { ensureServer, here, launch, newPage, urlFor, settle } from "./lib.mjs";

const stop = await ensureServer();
const browser = await launch();
const page = await newPage(browser, 390);
const files = [];
page.on("response", async (res) => {
  const url = res.url();
  const type = res.request().resourceType();
  try {
    const body = await res.body();
    files.push({ url, type, bytes: body.length, gzip: gzipSync(body).length });
  } catch {}
});
await page.goto(urlFor("/"));
await settle(page, 1500);
const preloads = await page.$$eval('link[rel="preload"]', (l) => l.map((x) => `${x.as} ${x.getAttribute("href") ?? x.getAttribute("imagesrcset")?.slice(0, 50)}`));
await browser.close();
stop();
const js = files.filter((f) => f.type === "script" || f.url.endsWith(".js"));
const jsGzip = js.reduce((n, f) => n + f.gzip, 0);
const fonts = files.filter((f) => f.type === "font");
const short = (u) => u.replace(/^https?:\/\/[^/]+/, "");
const lines = [
  `JavaScript on first load of / (gzip): ${(jsGzip / 1024).toFixed(1)} KB, gate 150 KB, ${jsGzip < 150 * 1024 ? "PASS" : "FAIL"}`,
  ...js.map((f) => `  ${short(f.url)}  ${(f.gzip / 1024).toFixed(1)} KB gzip, ${(f.bytes / 1024).toFixed(1)} KB raw`),
  "",
  `Fonts requested on first load (${fonts.length}):`,
  ...fonts.map((f) => `  ${short(f.url)}  ${(f.bytes / 1024).toFixed(1)} KB`),
  "",
  "Preloaded:",
  ...preloads.map((p) => `  ${short(p)}`),
  "",
  `Other transfer: ${files.filter((f) => !js.includes(f) && !fonts.includes(f)).map((f) => `${short(f.url)} ${(f.bytes / 1024).toFixed(1)} KB`).join(", ")}`,
];
writeFileSync(join(here, "bundle.txt"), lines.join("\n") + "\n");
console.log(lines[0]);
process.exit(jsGzip < 150 * 1024 ? 0 : 1);
