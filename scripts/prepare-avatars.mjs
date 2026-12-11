// Small square partner portraits for the Writing bylines, cut from the graded 4:5 portraits that
// scripts/prepare-team.mjs writes to public/team/web/. Writes src/content/team-avatars.json.
// Runs after prepare-team in npm run team. No grain is added: the source already carries it.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const webDir = join(root, "public/team/web");
const photosPath = join(root, "src/content/team-photos.json");
const outPath = join(root, "src/content/team-avatars.json");

let sharp;
try {
  sharp = (await import("sharp")).default;
} catch {
  console.log("sharp is not installed, so no avatars were prepared.");
  process.exit(0);
}

const photos = existsSync(photosPath) ? JSON.parse(readFileSync(photosPath, "utf8")) : {};
const sizes = [64, 96, 144]; // 32 and 44 px bylines at 2x and 3x
const result = {};

for (const [slug, photo] of Object.entries(photos)) {
  if (slug === "group") continue;
  const src = join(root, "public", photo.src);
  if (!existsSync(src)) continue;
  const { width = 0, height = 0 } = await sharp(src).metadata();
  const side = Math.min(width, height);
  // The face sits in the upper part of the 4:5 crop, so the square starts 22 percent of the way down the spare height.
  const top = Math.round((height - side) * 0.22);
  const square = sharp(src).extract({ left: Math.round((width - side) / 2), top, width: side, height: side });
  const entry = { widths: [], srcset: { webp: [], jpg: [] }, src: "" };
  for (const w of sizes) {
    const buffer = await square.clone().resize(w, w).toBuffer();
    await sharp(buffer).webp({ quality: 82 }).toFile(join(webDir, `${slug}-avatar-${w}.webp`));
    await sharp(buffer).jpeg({ quality: 82, mozjpeg: true }).toFile(join(webDir, `${slug}-avatar-${w}.jpg`));
    entry.widths.push(w);
    entry.srcset.webp.push(`team/web/${slug}-avatar-${w}.webp ${w}w`);
    entry.srcset.jpg.push(`team/web/${slug}-avatar-${w}.jpg ${w}w`);
  }
  entry.srcset.webp = entry.srcset.webp.join(", ");
  entry.srcset.jpg = entry.srcset.jpg.join(", ");
  entry.src = `team/web/${slug}-avatar-${sizes[1]}.jpg`;
  result[slug] = entry;
  console.log(`Prepared avatars for ${slug}`);
}

writeFileSync(outPath, `${JSON.stringify(result, null, 2)}\n`);
console.log(`Wrote src/content/team-avatars.json with ${Object.keys(result).length} entries.`);
