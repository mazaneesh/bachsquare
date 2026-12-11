// Contact sheets for the ink plate series.
// usage: node contact.mjs <artDir> <pillarDir> <outDir>
import { createRequire } from "node:module";
const require = createRequire("/Volumes/ExtremeSSD/bachsquare/package.json");
const sharp = require("sharp");
const [artDir, pDir, out] = process.argv.slice(2);
const KEYS = ["socrates", "plato", "aristotle", "seneca", "marcus-aurelius", "vivekananda", "shankara", "veracini"];
const label = (t, w, fg) => Buffer.from(`<svg width="${w}" height="22"><text x="0" y="15" font-family="Helvetica" font-size="13" fill="${fg}">${t}</text></svg>`);
import { existsSync, readdirSync } from "node:fs";
const biggest = (f) => {
  if (existsSync(f)) return f;
  const m = f.match(/^(.*\/)([^/]+)-(\d+)\.jpg$/);
  const ws = readdirSync(m[1]).filter((n) => n.startsWith(m[2] + "-") && n.endsWith(".jpg")).map((n) => +n.slice(m[2].length + 1, -4)).filter(Boolean).sort((a, b) => b - a);
  return `${m[1]}${m[2]}-${ws[0]}.jpg`;
};
const tile = async (f, w, h) => sharp(biggest(f)).resize(w, h, { fit: "cover" }).toBuffer();

// sheet 1: everything on cream
{
  const W = 420, H = 280, pad = 36, gap = 24, cols = 4, comps = [];
  const items = KEYS.map((k) => [`${artDir}/${k}-3x2-1280.jpg`, k, W, H]);
  const pil = [["rediscovered", 1280], ["counterpoint", 1280], ["unfashionable", 828], ["lubeck", 1280]];
  for (const [k, w] of pil) items.push([`${pDir}/${k}-${w}.jpg`, `pillar ${k}`, Math.round(H * 4 / 3), H]);
  let y = pad;
  for (let i = 0; i < 8; i++) {
    const x = pad + (i % cols) * (W + gap);
    if (i && i % cols === 0) y += H + 22 + gap;
    comps.push({ input: await tile(items[i][0], W, H), left: x, top: y }, { input: label(items[i][1], W, "#161310"), left: x, top: y + H + 4 });
  }
  y += H + 22 + gap;
  let x = pad;
  for (let i = 8; i < 12; i++) {
    const [f, l, w, h] = items[i];
    comps.push({ input: await tile(f, w, h), left: x, top: y }, { input: label(l, w, "#161310"), left: x, top: y + h + 4 });
    x += w + gap;
  }
  const bach = await sharp("/Volumes/ExtremeSSD/bachsquare/public/bach/bach-hero-960.jpg").resize({ height: H }).toBuffer({ resolveWithObject: true });
  comps.push({ input: bach.data, left: x, top: y }, { input: label("bach hero (reference)", bach.info.width + 40, "#161310"), left: x, top: y + H + 4 });
  x += bach.info.width;
  const width = Math.max(pad * 2 + cols * W + (cols - 1) * gap, x + pad);
  await sharp({ create: { width, height: y + H + 22 + pad, channels: 3, background: "#F4EFE6" } }).composite(comps).png().toFile(`${out}/ink-plate-contact.png`);
}

// sheet 2: three plates on cream and inside the dark act
{
  const pick = [["aristotle", "3x2"], ["vivekananda", "4x5"], ["shankara", "3x2"]];
  const H = 300, pad = 48, gap = 32, comps = [];
  let width = 0;
  for (const [row, bg, fg] of [[0, "#F4EFE6", "#161310"], [1, "#161310", "#F4EFE6"]]) {
    let x = pad;
    const y = pad + row * (H + pad * 2);
    for (const [k, r] of pick) {
      const w = Math.round(H * (r === "3x2" ? 1.5 : 0.8));
      comps.push({ input: await tile(`${artDir}/${k}-${r}-1280.jpg`, w, H), left: x, top: y }, { input: label(`${k} ${r}`, w, fg), left: x, top: y + H + 6 });
      x += w + gap;
    }
    width = x - gap + pad;
  }
  const height = pad + 2 * (H + pad * 2);
  const bgSvg = Buffer.from(`<svg width="${width}" height="${height}"><rect width="${width}" height="${height / 2}" fill="#F4EFE6"/><rect y="${height / 2}" width="${width}" height="${height / 2}" fill="#161310"/></svg>`);
  await sharp(bgSvg).composite(comps.map((c) => ({ ...c, top: c.top + (c.top > height / 2 - pad ? 0 : 0) }))).png().toFile(`${out}/ink-plate-grounds.png`);
}
