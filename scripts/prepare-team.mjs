// Prepares operator photos from public/team/ into graded web variants in public/team/web/,
// and writes src/content/team-photos.json. Needs sharp: npm i -D sharp
import { readdirSync, mkdirSync, writeFileSync, existsSync, rmSync, statSync } from "node:fs";
import { dirname, join, extname, basename } from "node:path";
import { fileURLToPath } from "node:url";
import { tmpdir } from "node:os";
import { spawnSync } from "node:child_process";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const teamDir = join(root, "public/team");
const outDir = join(teamDir, "web");
const jsonPath = join(root, "src/content/team-photos.json");

let sharp;
try {
  sharp = (await import("sharp")).default;
} catch {
  console.log("sharp is not installed, so no photos were prepared.");
  console.log("Install it with: npm i -D sharp");
  console.log("Then run: npm run team");
  process.exit(0);
}

const exts = new Set([".jpg", ".jpeg", ".png", ".webp", ".heic"]);
if (!existsSync(teamDir)) {
  console.log("public/team/ does not exist. Nothing to do.");
  process.exit(0);
}

const files = readdirSync(teamDir)
  .filter((f) => statSync(join(teamDir, f)).isFile() && exts.has(extname(f).toLowerCase()))
  .sort();

if (files.length === 0) {
  console.log("No photos found in public/team/. Nothing to do.");
  process.exit(0);
}

mkdirSync(outDir, { recursive: true });

const slugOf = (file) =>
  basename(file, extname(file))
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

function toReadable(file) {
  const path = join(teamDir, file);
  if (extname(file).toLowerCase() !== ".heic") return { path, cleanup: null };
  const tmp = join(tmpdir(), `bsv-${Date.now()}-${slugOf(file)}.jpg`);
  const run = spawnSync("sips", ["-s", "format", "jpeg", path, "--out", tmp], { stdio: "ignore" });
  if (run.error || run.status !== 0) {
    console.warn(`Skipping ${file}: HEIC needs macOS sips, which is not available here. Export it as JPEG instead.`);
    return null;
  }
  return { path: tmp, cleanup: () => rmSync(tmp, { force: true }) };
}

function gaussian() {
  let u = 0;
  let v = 0;
  while (u === 0) u = Math.random();
  while (v === 0) v = Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

async function grain(width, height) {
  const data = Buffer.alloc(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    const v = Math.max(0, Math.min(255, Math.round(128 + gaussian() * 40)));
    data[i * 4] = v;
    data[i * 4 + 1] = v;
    data[i * 4 + 2] = v;
    data[i * 4 + 3] = 22;
  }
  return sharp(data, { raw: { width, height, channels: 4 } }).png().toBuffer();
}

async function variant(input, width, height) {
  const base = sharp(input).rotate();
  const resized = height
    ? base.resize(width, height, { fit: "cover", position: "attention" })
    : base.resize({ width, withoutEnlargement: true });
  // Gentle grade toward the warm palette: lower saturation, slight warm tint.
  const graded = resized.modulate({ saturation: 0.88 }).linear([1.03, 1.0, 0.94], [0, 0, 0]);
  const { data, info } = await graded.toBuffer({ resolveWithObject: true });
  const noise = await grain(info.width, info.height);
  const final = sharp(data).composite([{ input: noise, blend: "soft-light" }]);
  return { final, width: info.width, height: info.height };
}

const result = {};

for (const file of files) {
  const slug = slugOf(file);
  const isGroup = slug === "group";
  const readable = toReadable(file);
  if (!readable) continue;

  const meta = await sharp(readable.path).rotate().metadata();
  const srcWidth = meta.width ?? 0;
  const targets = isGroup ? [800, 1600, 2400] : [480, 960];
  const widths = targets.filter((w) => w <= srcWidth);
  if (widths.length === 0) widths.push(Math.min(...targets));
  // Keep the full source width when it falls between two targets, so a 1536 px
  // group photo is not capped at 800 px on wide screens.
  const largest = widths[widths.length - 1];
  if (isGroup && srcWidth > largest && largest < Math.max(...targets) && srcWidth - largest >= 200) widths.push(srcWidth);

  const entry = { widths: [], srcset: { webp: [], jpg: [] }, width: 0, height: 0 };
  for (const w of widths) {
    const h = isGroup ? undefined : Math.round((w * 4) / 3);
    const { final, width, height } = await variant(readable.path, w, h);
    const buffer = await final.toBuffer();
    await sharp(buffer).webp({ quality: 80 }).toFile(join(outDir, `${slug}-${w}.webp`));
    await sharp(buffer).jpeg({ quality: 80, mozjpeg: true }).toFile(join(outDir, `${slug}-${w}.jpg`));
    entry.widths.push(width);
    entry.srcset.webp.push(`team/web/${slug}-${w}.webp ${width}w`);
    entry.srcset.jpg.push(`team/web/${slug}-${w}.jpg ${width}w`);
    entry.width = width;
    entry.height = height;
  }
  entry.srcset.webp = entry.srcset.webp.join(", ");
  entry.srcset.jpg = entry.srcset.jpg.join(", ");
  entry.src = `team/web/${slug}-${widths[widths.length - 1]}.jpg`;
  result[slug] = entry;
  readable.cleanup?.();
  console.log(`Prepared ${file} as ${slug}`);
}

writeFileSync(jsonPath, `${JSON.stringify(result, null, 2)}\n`);
console.log(`Wrote src/content/team-photos.json with ${Object.keys(result).length} entries.`);
