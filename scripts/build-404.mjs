// Writes dist/404.html and one index.html per route with route specific meta, then prerenders
// every route's markup into its page with the SSR build of src/entry-server.tsx.
// Always starts from dist/index.html with its root emptied, so running it twice gives the same result.
// Usage: node scripts/build-404.mjs [--outDir dist] [--ssrDir node_modules/.bsv-ssr]
import { readFileSync, writeFileSync, mkdirSync, existsSync, rmSync, readdirSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  if (i >= 0 && process.argv[i + 1]) return process.argv[i + 1];
  const eq = process.argv.find((a) => a.startsWith(`--${name}=`));
  return eq ? eq.slice(name.length + 3) : fallback;
};
const dist = resolve(root, arg("outDir", "dist"));
const ssrDir = resolve(root, arg("ssrDir", "node_modules/.bsv-ssr"));
const source = join(dist, "index.html");

if (!existsSync(source)) {
  console.error(`${source} not found. Run vite build first.`);
  process.exit(1);
}

// The SSR bundle (vite build --ssr src/entry-server.tsx). It must sit inside the repo, so its
// imports of react and react-router resolve to node_modules.
const serverEntry = join(ssrDir, "entry-server.js");
if (!existsSync(serverEntry)) {
  console.error(`${serverEntry} not found. Run vite build --ssr src/entry-server.tsx --outDir ${ssrDir} first.`);
  process.exit(1);
}
const { render } = await import(pathToFileURL(serverEntry).href);

const meta = JSON.parse(readFileSync(join(root, "src/content/meta.json"), "utf8"));
const emptyRoot = '<div id="root"></div>';
const rootRe = /<div id="root"[^>]*>[\s\S]*<\/div>(\s*<\/body>)/;
let html = readFileSync(source, "utf8").replace(rootRe, `${emptyRoot}$1`);
if (!html.includes(emptyRoot)) {
  console.error(`No empty ${emptyRoot} before </body> in ${source}.`);
  process.exit(1);
}
// index.html carries it, but every page must, so the browser never darkens the page on its own.
if (!/<meta name="color-scheme"/.test(html)) {
  html = html.replace(/(<meta name="viewport"[^>]*>)/, `$1\n    <meta name="color-scheme" content="only light" />`);
}

const canonical = html.match(/<link rel="canonical" href="([^"]*)"/);
if (!canonical) {
  console.error("No canonical tag found in dist/index.html.");
  process.exit(1);
}
const siteUrl = canonical[1].endsWith("/") ? canonical[1] : `${canonical[1]}/`;

const heroPreload = /\s*<link rel="preload" as="image"[^>]*>/;
const esc = (s) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

// Lazy route chunks, from the Vite manifest, so each route page can preload its own code.
const manifestPath = join(dist, ".vite/manifest.json");
const manifest = existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, "utf8")) : {};
const prefix = (html.match(/<script type="module"[^>]*src="([^"]*?)assets\//) ?? [])[1] ?? "/";

// Writing routes come from the bsv-writing plugin in vite.config.ts, which reads src/content/writing.ts.
const writingPath = join(dist, ".vite/writing-routes.json");
const writing = existsSync(writingPath) ? JSON.parse(readFileSync(writingPath, "utf8")) : {};
if (!existsSync(writingPath)) console.warn("dist/.vite/writing-routes.json not found. Writing routes are not prerendered.");
const routes = { ...meta.routes, ...writing };

function chunkFiles(route) {
  const name = route === "/apply" ? "Apply" : route === "/scouts" ? "Scouts" : "Portfolio";
  const key = routes[route]?.page ?? `src/pages/${name}.tsx`;
  const files = new Set();
  const css = new Set();
  const walk = (k) => {
    const item = manifest[k];
    if (!item || item.isEntry) return;
    if (files.has(item.file)) return;
    files.add(item.file);
    for (const c of item.css ?? []) css.add(c);
    for (const i of item.imports ?? []) walk(i);
  };
  walk(key);
  return { files: [...files], css: [...css] };
}

function forRoute(route) {
  const entry = routes[route];
  const url = route === "/" ? siteUrl : `${siteUrl}${route.slice(1)}/`;
  const { files, css } = chunkFiles(route);
  const preloads = [
    // A post's cover is its largest element on first paint, so it is fetched with the code.
    ...(entry.preload
      ? [
          `    <link rel="preload" as="image" type="image/avif" imagesrcset="${esc(
            entry.preload.srcset
              .split(", ")
              .map((s) => `${prefix}${s}`)
              .join(", "),
          )}" imagesizes="${esc(entry.preload.sizes)}" fetchpriority="high">`,
        ]
      : []),
    ...files.map((f) => `    <link rel="modulepreload" crossorigin href="${prefix}${f}">`),
    ...css.map((f) => `    <link rel="stylesheet" crossorigin href="${prefix}${f}">`),
    ...(entry.published ? [`    <meta property="article:published_time" content="${esc(entry.published)}">`] : []),
  ].join("\n");
  let out = html;
  if (entry.type) out = out.replace(/(<meta property="og:type" content=")[^"]*(")/, `$1${esc(entry.type)}$2`);
  if (entry.image) out = out.replace(/(<meta property="og:image" content=")[^"]*(")/, `$1${siteUrl}${esc(entry.image)}$2`);
  return out
    .replace(heroPreload, "")
    .replace("</head>", `${preloads ? `${preloads}\n` : ""}  </head>`)
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(entry.title)}</title>`)
    .replace(/(<meta name="description" content=")[^"]*(")/, `$1${esc(entry.description)}$2`)
    .replace(/(<link rel="canonical" href=")[^"]*(")/, `$1${url}$2`)
    .replace(/(<meta property="og:title" content=")[^"]*(")/, `$1${esc(entry.title)}$2`)
    .replace(/(<meta property="og:description" content=")[^"]*(")/, `$1${esc(entry.description)}$2`)
    .replace(/(<meta property="og:url" content=")[^"]*(")/, `$1${url}$2`);
}

// 404.html answers every unknown path, so it keeps an empty root and the client renders the route.
writeFileSync(join(dist, "404.html"), html.replace(heroPreload, ""));

// The original portrait is a source file, not something to deploy.
rmSync(join(dist, "bach/source"), { recursive: true, force: true });

// Team originals are inputs to scripts/prepare-team.mjs. Only team/web/ is deployed.
const teamDist = join(dist, "team");
if (existsSync(teamDist)) {
  for (const f of readdirSync(teamDist)) {
    const p = join(teamDist, f);
    if (statSync(p).isFile()) rmSync(p, { force: true });
  }
}

// The base path from the built entry script, for example /bachsquare/.
const base = prefix.endsWith("/") ? prefix : `${prefix}/`;

/** The route's markup in the empty root. The URL has the trailing slash GitHub Pages redirects to. */
async function prerender(page, route) {
  const url = route === "/" ? base : `${base}${route.slice(1)}/`;
  // React adds image preload hints ahead of the markup. The head already preloads what matters,
  // and markup in the root must be exactly what the client renders.
  const markup = (await render(url)).replace(/^(?:<link rel="preload"[^>]*\/>)+/, "");
  if (!markup.trim()) throw new Error(`Prerender of ${route} is empty.`);
  if (/<script|<template|<!--\$[?!]-->/.test(markup)) throw new Error(`Prerender of ${route} left a pending boundary.`);
  // data-path names the prerendered URL, so src/main.tsx hydrates only when it matches the address.
  return page.replace(emptyRoot, () => `<div id="root" data-path="${url}">${markup}</div>`);
}

for (const route of Object.keys(routes)) {
  if (route === "/") continue;
  const dir = join(dist, route.slice(1));
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "index.html"), await prerender(forRoute(route), route));
}
writeFileSync(source, await prerender(html, "/"));

console.log("Wrote 404.html and prerendered pages: /,", Object.keys(routes).filter((r) => r !== "/").join(", "));
