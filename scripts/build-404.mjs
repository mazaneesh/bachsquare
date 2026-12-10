// Writes dist/404.html and one index.html per route with route specific meta.
// Always reads dist/index.html, so running it twice gives the same result.
import { readFileSync, writeFileSync, mkdirSync, existsSync, rmSync, readdirSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "dist");
const source = join(dist, "index.html");

if (!existsSync(source)) {
  console.error("dist/index.html not found. Run vite build first.");
  process.exit(1);
}

const meta = JSON.parse(readFileSync(join(root, "src/content/meta.json"), "utf8"));
const html = readFileSync(source, "utf8");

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

function chunkFiles(route) {
  const name = route === "/apply" ? "Apply" : route === "/scouts" ? "Scouts" : "Portfolio";
  const key = `src/pages/${name}.tsx`;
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
  const entry = meta.routes[route];
  const url = route === "/" ? siteUrl : `${siteUrl}${route.slice(1)}/`;
  const { files, css } = chunkFiles(route);
  const preloads = [
    ...files.map((f) => `    <link rel="modulepreload" crossorigin href="${prefix}${f}">`),
    ...css.map((f) => `    <link rel="stylesheet" crossorigin href="${prefix}${f}">`),
  ].join("\n");
  return html
    .replace(heroPreload, "")
    .replace("</head>", `${preloads ? `${preloads}\n` : ""}  </head>`)
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(entry.title)}</title>`)
    .replace(/(<meta name="description" content=")[^"]*(")/, `$1${esc(entry.description)}$2`)
    .replace(/(<link rel="canonical" href=")[^"]*(")/, `$1${url}$2`)
    .replace(/(<meta property="og:title" content=")[^"]*(")/, `$1${esc(entry.title)}$2`)
    .replace(/(<meta property="og:description" content=")[^"]*(")/, `$1${esc(entry.description)}$2`)
    .replace(/(<meta property="og:url" content=")[^"]*(")/, `$1${url}$2`);
}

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

for (const route of Object.keys(meta.routes)) {
  if (route === "/") continue;
  const dir = join(dist, route.slice(1));
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "index.html"), forRoute(route));
}

console.log("Wrote 404.html and route pages:", Object.keys(meta.routes).filter((r) => r !== "/").join(", "));
