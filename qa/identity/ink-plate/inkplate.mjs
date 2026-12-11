// Ink plate treatment (DESIGN v4). One code path for every editorial image.
// usage: node inkplate.mjs <config.mjs> <outDir> [key ...] [--debug dir]
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
import { pathToFileURL } from "node:url";
const require = createRequire("/Volumes/ExtremeSSD/bachsquare/package.json");
const sharp = require("sharp");

const args = process.argv.slice(2);
const dbgIdx = args.indexOf("--debug");
const MASKS_ONLY = args.includes("--masks"); if (MASKS_ONLY) args.splice(args.indexOf("--masks"), 1);
const DEBUG = dbgIdx >= 0 ? args.splice(dbgIdx, 2)[1] : null;
const [cfgPath, outDir, ...only] = args;
const { JOBS } = await import(pathToFileURL(cfgPath).href);
mkdirSync(outDir, { recursive: true });
if (DEBUG) mkdirSync(DEBUG, { recursive: true });

// ---------- palette ----------
const INK = [0x16, 0x13, 0x10];
const PAPER = [0xf4, 0xef, 0xe6];
const BRASS = [0xd9, 0xc7, 0xa3];
const luma = (c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
const BRASS_CHROMA = BRASS.map((v) => v - luma(BRASS));
const BRASS_STRENGTH = 0.62;
const LUT = new Float32Array(1024 * 3);
for (let i = 0; i < 1024; i++) {
  const t = i / 1023;
  const base = INK.map((v, c) => v + (PAPER[c] - v) * t);
  const w = BRASS_STRENGTH * Math.sin(Math.PI * Math.pow(t, 0.8)) * (luma(base) / luma(BRASS));
  for (let c = 0; c < 3; c++) LUT[i * 3 + c] = base[c] + BRASS_CHROMA[c] * w;
}

// ---------- helpers ----------
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (a, b, v) => {
  const u = clamp01((v - a) / (b - a));
  return u * u * (3 - 2 * u);
};
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function gauss(r) {
  const u = Math.max(r(), 1e-9);
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r());
}
function srgbToLab(R, G, B) {
  const lin = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
  const r = lin(R), g = lin(G), b = lin(B);
  const X = (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047;
  const Y = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const Z = (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883;
  const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  return [116 * f(Y) - 16, 500 * (f(X) - f(Y)), 200 * (f(Y) - f(Z))];
}
async function floatToSharp(arr, w, h) {
  const b = Buffer.alloc(w * h);
  for (let i = 0; i < arr.length; i++) b[i] = Math.round(clamp01(arr[i]) * 255);
  return sharp(b, { raw: { width: w, height: h, channels: 1 } });
}
async function sharpToFloat(s) {
  const { data, info } = await s.raw().toBuffer({ resolveWithObject: true });
  const out = new Float32Array(info.width * info.height);
  for (let i = 0; i < out.length; i++) out[i] = data[i * info.channels] / 255;
  return { arr: out, w: info.width, h: info.height };
}

// ---------- mask: flood fill of the background from seed edges ----------
async function floodMask(rgb, W, H, m) {
  const scale = 640 / Math.max(W, H);
  const w = Math.round(W * scale), h = Math.round(H * scale);
  const { data } = await sharp(rgb, { raw: { width: W, height: H, channels: 3 } })
    .resize(w, h, { kernel: "cubic" })
    .blur(m.blur ?? 1.0)
    .raw()
    .toBuffer({ resolveWithObject: true });
  const lab = new Float32Array(w * h * 3);
  for (let i = 0; i < w * h; i++) {
    const [L, a, b] = srgbToLab(data[i * 3], data[i * 3 + 1], data[i * 3 + 2]);
    lab[i * 3] = L; lab[i * 3 + 1] = a * (m.chroma ?? 1); lab[i * 3 + 2] = b * (m.chroma ?? 1);
  }
  const seeds = [];
  const S = m.seeds;
  const push = (x, y) => seeds.push(y * w + x);
  const ranges = (r) => (r ? (Array.isArray(r[0]) ? r : [r]) : []);
  for (const [a, b] of ranges(S.top)) for (let x = Math.floor(a * w); x < Math.ceil(b * w); x++) push(x, 0);
  for (const [a, b] of ranges(S.bottom)) for (let x = Math.floor(a * w); x < Math.ceil(b * w); x++) push(x, h - 1);
  for (const [a, b] of ranges(S.left)) for (let y = Math.floor(a * h); y < Math.ceil(b * h); y++) push(0, y);
  const pointSeeds = (S.points ?? []).map(([px, py]) => Math.round(py * (h - 1)) * w + Math.round(px * (w - 1)));
  for (const [a, b] of ranges(S.right)) for (let y = Math.floor(a * h); y < Math.ceil(b * h); y++) push(w - 1, y);
  // background model: per-channel mean and spread of the seed colours
  const mu = [0, 0, 0], sd = [0, 0, 0];
  for (const i of seeds) for (let c = 0; c < 3; c++) mu[c] += lab[i * 3 + c] / seeds.length;
  for (const i of seeds) for (let c = 0; c < 3; c++) sd[c] += (lab[i * 3 + c] - mu[c]) ** 2 / seeds.length;
  const floor = m.floor ?? [3, 1.2, 1.2];
  for (let c = 0; c < 3; c++) sd[c] = Math.max(Math.sqrt(sd[c]), floor[c]);
  const maha = (i) => Math.hypot((lab[i * 3] - mu[0]) / sd[0], (lab[i * 3 + 1] - mu[1]) / sd[1], (lab[i * 3 + 2] - mu[2]) / sd[2]);
  const dist = (i, j) => Math.hypot(lab[i * 3] - lab[j * 3], lab[i * 3 + 1] - lab[j * 3 + 1], lab[i * 3 + 2] - lab[j * 3 + 2]);
  // edge strength: largest colour step to the 8 neighbours
  const grad = new Float32Array(w * h);
  for (let y = 1; y < h - 1; y++)
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      let g = 0;
      for (const o of [1, -1, w, -w, w + 1, w - 1, -w + 1, -w - 1]) g = Math.max(g, dist(i, i + o));
      grad[i] = g;
    }
  const bg = new Uint8Array(w * h);
  const q = new Int32Array(w * h);
  let qh = 0, qt = 0;
  for (const s of seeds) if (!bg[s] && (m.chromaMin ? Math.hypot(lab[s * 3 + 1], lab[s * 3 + 2]) > m.chromaMin : maha(s) < m.k)) { bg[s] = 1; q[qt++] = s; }
  for (const s of pointSeeds) if (!bg[s]) { bg[s] = 1; q[qt++] = s; }
  if (m.global) {
    // colour key without connectivity, for backdrops the subject cannot be told from by edges alone
    for (let n = 0; n < w * h; n++) {
      const nx = n % w, ny = (n / w) | 0;
      if (m.protect && m.protect.some(([cx, cy, rx, ry]) => ((nx / w - cx) / rx) ** 2 + ((ny / h - cy) / ry) ** 2 < 1)) continue;
      if (maha(n) < m.k) bg[n] = 1;
    }
  }
  while (qh < qt) {
    const p = q[qh++];
    const x = p % w, y = (p / w) | 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      const n = ny * w + nx;
      if (bg[n]) continue;
      if (m.stopBelow && ny > m.stopBelow * h) continue;
      const like = m.chromaMin ? Math.hypot(lab[n * 3 + 1], lab[n * 3 + 2]) > m.chromaMin : maha(n) < m.k;
      if (m.protect && m.protect.some(([cx, cy, rx, ry]) => ((nx / w - cx) / rx) ** 2 + ((ny / h - cy) / ry) ** 2 < 1)) continue;
      if (like && grad[n] < m.edge && dist(n, p) < m.local) { bg[n] = 1; q[qt++] = n; }
    }
  }
  // subject = not background; close small gaps, then feather at full size
  const sub = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) sub[i] = bg[i] ? 0 : 1;
  // drop small subject islands left in the background
  {
    const lab2 = new Int32Array(w * h).fill(-1);
    const sizes = [];
    for (let i = 0; i < w * h; i++) {
      if (!sub[i] || lab2[i] >= 0) continue;
      const id = sizes.length; let cnt = 0; const st = [i]; lab2[i] = id;
      while (st.length) {
        const p = st.pop(); cnt++;
        const x = p % w, y = (p / w) | 0;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = x + dx, ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
          const n = ny * w + nx;
          if (sub[n] && lab2[n] < 0) { lab2[n] = id; st.push(n); }
        }
      }
      sizes.push(cnt);
    }
    const big = Math.max(...sizes);
    for (let i = 0; i < w * h; i++) if (sub[i] && sizes[lab2[i]] < 0.03 * big) sub[i] = 0;
  }
  // morphological closing (dilate then erode) fills narrow leaks into shadowed stone
  const r = m.closeR ?? 2;
  let s1 = await sharpToFloat((await floatToSharp(sub, w, h)).blur(r));
  for (let i = 0; i < s1.arr.length; i++) s1.arr[i] = s1.arr[i] > 0.12 ? 1 : 0;
  s1 = await sharpToFloat((await floatToSharp(s1.arr, w, h)).blur(r));
  for (let i = 0; i < s1.arr.length; i++) s1.arr[i] = s1.arr[i] > 0.88 ? 1 : 0;
  // fill background holes that do not touch the frame
  {
    const seen = new Uint8Array(w * h); const st = [];
    for (let x = 0; x < w; x++) { st.push(x, (h - 1) * w + x); }
    for (let y = 0; y < h; y++) { st.push(y * w, y * w + w - 1); }
    while (st.length) {
      const p = st.pop();
      if (seen[p] || s1.arr[p] > 0.5) continue;
      seen[p] = 1;
      const x = p % w, y = (p / w) | 0;
      if (x > 0) st.push(p - 1); if (x < w - 1) st.push(p + 1); if (y > 0) st.push(p - w); if (y < h - 1) st.push(p + w);
    }
    for (let i = 0; i < w * h; i++) if (!seen[i]) s1.arr[i] = 1;
  }
  s1 = await sharpToFloat((await floatToSharp(s1.arr, w, h)).blur(m.close ?? 1.5));
  for (let i = 0; i < s1.arr.length; i++) s1.arr[i] = s1.arr[i] > 0.5 ? 1 : 0;
  const full = await sharpToFloat((await floatToSharp(s1.arr, w, h)).resize(W, H, { kernel: "cubic" }).blur(Math.max(0.5, (m.feather ?? 0.004) * Math.max(W, H))));
  // shift threshold inward a little so the original background never rims the subject
  const e = m.erode ?? 0.15;
  for (let i = 0; i < full.arr.length; i++) full.arr[i] = smooth(e, Math.min(1, e + 0.55), full.arr[i]);
  return full.arr;
}

function radialMask(W, H, m) {
  const out = new Float32Array(W * H);
  const [cx, cy] = m.center, [rx, ry] = m.radius;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const d = Math.hypot((x / W - cx) / rx, (y / H - cy) / ry);
      out[y * W + x] = 1 - smooth(1, 1 + (m.soft ?? 0.6), d);
    }
  return out;
}

// ---------- main per job ----------
async function prepare(job) {
  let img = sharp(await sharp(job.file).rotate().toBuffer());
  if (job.extract) img = sharp(await img.extract(job.extract).toBuffer());
  const meta = await img.metadata();
  const cap = job.cap ?? 3200;
  const k = Math.min(1, cap / Math.max(meta.width, meta.height));
  const W = Math.round(meta.width * k), H = Math.round(meta.height * k);
  const { data: rgb } = await img.resize(W, H, { kernel: "lanczos3" }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const n = W * H;
  const L = new Float32Array(n);
  for (let i = 0; i < n; i++) L[i] = (0.2126 * rgb[i * 3] + 0.7152 * rgb[i * 3 + 1] + 0.0722 * rgb[i * 3 + 2]) / 255;

  // subject mask
  let M;
  if (job.mask?.mode === "flood") M = await floodMask(rgb, W, H, job.mask);
  else if (job.mask?.mode === "radial") M = radialMask(W, H, job.mask);
  else M = new Float32Array(n).fill(1);
  // fade the subject out where the source frame cuts through it
  const F = job.fade ?? {};
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      let f = 1;
      if (F.left) f *= smooth(0, F.left, x / W);
      if (F.right) f *= smooth(0, F.right, 1 - x / W);
      if (F.top) f *= smooth(0, F.top, y / H);
      if (F.bottom) f *= smooth(0, F.bottom, 1 - y / H);
      if (F.below) f *= 1 - smooth(F.below[0], F.below[1], y / H);
      M[y * W + x] *= f;
    }

  // local contrast on the luminance, then levels from the subject only
  let Lc = L;
  if (job.clahe) {
    const s = await floatToSharp(L, W, H);
    const c = await sharpToFloat(s.clahe({ width: Math.round(W / 8), height: Math.round(H / 8), maxSlope: job.clahe }));
    Lc = new Float32Array(n);
    for (let i = 0; i < n; i++) Lc[i] = L[i] * 0.55 + c.arr[i] * 0.45;
  }
  const hist = new Float64Array(1024);
  let tot = 0;
  for (let i = 0; i < n; i++) if (M[i] > 0.6) { hist[Math.round(Lc[i] * 1023)]++; tot++; }
  const pct = (p) => { let a = 0; for (let v = 0; v < 1024; v++) { a += hist[v]; if (a >= p * tot) return v / 1023; } return 1; };
  const lo = pct(job.levels?.[0] ?? 0.004), hi = pct(job.levels?.[1] ?? 0.997);

  const T = new Float32Array(n);
  const [lx, ly] = job.light?.dir ?? [-0.6, -0.8];
  const lk = job.light?.k ?? 0;
  const [scx, scy] = job.subject ?? [0.5, 0.5];
  const tMin = job.range?.[0] ?? 0.03, tMax = job.range?.[1] ?? 0.97;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      let t = clamp01((Lc[i] - lo) / Math.max(1e-3, hi - lo));
      t = Math.pow(t, job.gamma ?? 1);
      const s = job.scurve ?? 0.35;
      t = t + s * t * (1 - t) * (2 * t - 1);
      if (lk) {
        const proj = ((x - scx * W) * lx + (y - scy * H) * ly) / (0.5 * H);
        t *= 1 + lk * Math.max(-1, Math.min(1, proj));
      }
      T[i] = tMin + (tMax - tMin) * clamp01(t);
    }
  return { W, H, T, M, L, lo, hi };
}

function compose(job, P, crop) {
  // crop: { h: fraction of source H, at: [canvas x,y] where subject centre lands } or { box: [x,y,w,h] in source fractions }
  const { W, H, T, M } = P;
  let cw, ch, x0, y0;
  if (crop.box3) {
    const [bx, by, bw] = crop.box3;
    cw = Math.round(bw * W); ch = Math.round(cw / crop.ratio);
    x0 = Math.round(bx * W); y0 = Math.round(by * H);
  } else if (crop.box) {
    const [bx, by, bw, bh] = crop.box;
    x0 = Math.round(bx * W); y0 = Math.round(by * H); cw = Math.round(bw * W); ch = Math.round(bh * H);
  } else {
    ch = Math.round(crop.h * H);
    cw = Math.round(ch * crop.ratio);
    const [sx, sy] = job.subject ?? [0.5, 0.5];
    x0 = Math.round(sx * W - crop.at[0] * cw);
    y0 = Math.round(sy * H - crop.at[1] * ch);
  }
  const out = new Float32Array(cw * ch);
  const bgc = job.bg ?? {};
  const mode = bgc.mode ?? "replace";
  // light falls from the side of the negative space; glow sits behind the subject on that side
  const [gx, gy] = crop.glow ?? [0.42, 0.38];
  const glowR = bgc.glowR ?? 0.55, glowA = bgc.glow ?? 0.075, base = bgc.base ?? 0.018;
  const vig = bgc.vignette ?? 0.6;
  for (let y = 0; y < ch; y++)
    for (let x = 0; x < cw; x++) {
      const u = x / cw, v = y / ch;
      const dg = Math.hypot((u - gx) * (cw / ch), v - gy);
      const de = Math.hypot((u - 0.5) * 2, (v - 0.5) * 2) / Math.SQRT2;
      let tb = base + glowA * Math.exp(-(dg * dg) / (2 * glowR * glowR) * 2.2);
      tb *= 1 - vig * smooth(0.45, 1.05, de);
      const sx = x + x0, sy = y + y0;
      let t, m = 0;
      if (sx >= 0 && sy >= 0 && sx < W && sy < H) { const i = sy * W + sx; t = T[i]; m = M[i]; }
      else t = tb;
      let r;
      // defringe: in the soft edge the original backdrop would show as a pale rim, so the subject tone is pulled down there
      if (mode === "replace") r = m * t * (1 - (bgc.defringe ?? 0.7) * (1 - m)) + (1 - m) * tb;
      else if (mode === "darken") {
        const k = bgc.keep ?? 0.28; // how much of the original background survives
        r = m * t + (1 - m) * Math.max(tb, t * k + tb * (1 - k) * 0.6);
        r *= 1 - (bgc.edge ?? 0.35) * smooth(0.55, 1.1, de);
      } else r = t * (1 - (bgc.edge ?? 0) * smooth(0.6, 1.2, de)) + (bgc.edge ?? 0) * smooth(0.6, 1.2, de) * 0.9;
      out[y * cw + x] = r;
    }
  return { out, cw, ch };
}

async function render(t, cw, ch, width, seed) {
  // resize the tone field, then map to the duotone and add grain at output size
  const s = await floatToSharp(t, cw, ch);
  const r = await sharpToFloat(width === cw ? s : s.resize({ width, kernel: "lanczos3" }));
  const { arr, w, h } = r;
  const rnd = rng(seed);
  const buf = Buffer.alloc(w * h * 3);
  let prev = 0;
  for (let i = 0; i < w * h; i++) {
    const tv = arr[i];
    const g = gauss(rnd);
    const grain = (0.6 * g + 0.4 * prev) * 4.2 * (0.45 + 0.55 * (1 - Math.abs(2 * tv - 1)));
    prev = g;
    const li = Math.round(clamp01(tv) * 1023) * 3;
    for (let c = 0; c < 3; c++) buf[i * 3 + c] = Math.max(0, Math.min(255, Math.round(LUT[li + c] + grain)));
  }
  return { buf, w, h };
}

const TARGETS = [640, 1280, 1920];
const report = {};
for (const [key, job] of Object.entries(JOBS)) {
  if (only.length && !only.includes(key)) continue;
  const P = await prepare(job);
  report[key] = { src: [P.W, P.H], levels: [P.lo.toFixed(3), P.hi.toFixed(3)], crops: {} };
  if (DEBUG) {
    const mm = await floatToSharp(P.M, P.W, P.H);
    await mm.resize({ height: 500 }).png().toFile(`${DEBUG}/${key}-mask.png`);
  }
  if (MASKS_ONLY) continue;
  for (const [ratio, crop] of Object.entries(job.crops)) {
    const { out, cw, ch } = compose(job, P, crop);
    let widths;
    if (crop.widths) widths = crop.widths;
    else {
      widths = TARGETS.filter((w) => w <= cw);
      if (!widths.length) widths = [cw];
      // as in prepare-team (DECISIONS 36): keep the native width when only 640 fits and the source is much larger
      else if (widths.length === 1 && cw >= widths[0] + 200) widths.push(cw);
    }
    const sizes = {};
    let dims;
    for (const w of widths) {
      const { buf, w: ow, h: oh } = await render(out, cw, ch, w, key.length * 7919 + w + ratio.length);
      dims = [ow, oh];
      const img = () => sharp(buf, { raw: { width: ow, height: oh, channels: 3 } });
      const base = crop.name ? `${outDir}/${crop.name(w)}` : `${outDir}/${key}-${ratio}-${w}`;
      const aq = crop.avifQ ?? job.avifQ ?? 62;
      await img().avif({ quality: aq, effort: 7, chromaSubsampling: "4:2:0" }).toFile(`${base}.avif`);
      await img().webp({ quality: job.webpQ ?? 72, effort: 6 }).toFile(`${base}.webp`);
      await img().jpeg({ quality: job.jpgQ ?? 76, mozjpeg: true, progressive: true }).toFile(`${base}.jpg`);
      const { statSync } = await import("node:fs");
      sizes[w] = ["avif", "webp", "jpg"].map((e) => Math.round(statSync(`${base}.${e}`).size / 1024));
    }
    report[key].crops[ratio] = { canvas: [cw, ch], widths, width: dims[0], height: dims[1], kb: sizes };
  }
  console.error("done", key);
}
console.log(JSON.stringify(report));
