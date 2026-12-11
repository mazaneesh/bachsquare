// Job settings for qa/identity/ink-plate/inkplate.mjs. Source paths point at the download folder used on 2026-12-10;
// the Commons originals are listed in public/art/attribution.txt and public/pillars/attribution.txt.
const DL = "/private/tmp/claude-501/s/500771242379/scratchpad/art-work/dl";
const PW = "/private/tmp/claude-501/s/500771242379/scratchpad/pillars-work/dl";
const LIGHT = { dir: [-0.6, -0.8], k: 0.12 };
const BUST = (sy, h3 = 1.0, h4 = 1.0, at = 0.64) => ({
  "3x2": { ratio: 1.5, h: h3, at: [at, sy], glow: [0.5, 0.36] },
  "4x5": { ratio: 0.8, h: h4, at: [0.5, sy], glow: [0.4, 0.3] },
});
export const JOBS = {
  socrates: {
    file: `${DL}/Bust_of_Socrates_in_Ephesus_Museum,_Selçuk,_Turkey.jpg`, subject: [0.5, 0.45], light: LIGHT, gamma: 1.3, range: [0.03, 0.92], levels: [0.004, 0.999], clahe: 3,
    mask: { mode: "flood", seeds: { top: [0, 1], left: [0, 1], right: [0, 1], bottom: [0, 1] }, chromaMin: 24, edge: 40, local: 14, erode: 0.3 },
    fade: { below: [0.74, 0.8] },
    crops: BUST(0.5, 0.88, 0.92),
  },
  plato: {
    file: `${DL}/Head_Platon_Glyptothek_Munich_548.jpg`, subject: [0.5, 0.45], light: LIGHT, gamma: 1.1, clahe: 2,
    mask: { mode: "flood", seeds: { top: [0, 0.3], left: [0, 1], right: [0, 1] }, k: 4, edge: 7, local: 4, erode: 0.3 },
    fade: { top: 0.02, below: [0.9, 1.0] },
    crops: BUST(0.47, 1.1, 1.1),
  },
  aristotle: {
    file: `${DL}/Aristotle_Altemps_Inv8575.jpg`, subject: [0.5, 0.36], light: LIGHT, gamma: 1.1, clahe: 2,
    mask: { mode: "flood", seeds: { top: [0, 1], left: [0, 0.58], right: [0, 0.58] }, k: 4, edge: 7, local: 4, erode: 0.62, feather: 0.003 },
    fade: { left: 0.05, right: 0.05, below: [0.78, 1.0] },
    crops: BUST(0.36),
  },
  seneca: {
    file: `${DL}/Pseudo-Seneca_BM_GR1962.8-24.1.jpg`, cap: 3000, subject: [0.5, 0.46], light: LIGHT, gamma: 1.1, clahe: 2,
    mask: { mode: "flood", seeds: { top: [0, 1], left: [0, 0.93], right: [0, 0.93] }, k: 4, edge: 7, local: 4 },
    fade: { below: [0.88, 0.99] },
    crops: BUST(0.47, 1.12, 1.12),
  },
  "marcus-aurelius": {
    file: `${DL}/Marcus_Aurelius_-_MET_-_MR_561_-_L.2008.49.jpg`, subject: [0.5, 0.3], light: LIGHT, gamma: 1.0, clahe: 2,
    mask: { mode: "flood", seeds: { top: [0, 1], left: [0, 0.9], right: [0, 0.9] }, k: 4, edge: 7, local: 4 },
    fade: { below: [0.62, 0.82] },
    crops: BUST(0.36, 0.78, 0.8),
  },
  vivekananda: {
    file: `${DL}/Swami_Vivekananda_1893_Scanned_Image.jpg`, subject: [0.47, 0.35], light: { dir: [-0.6, -0.8], k: 0.06 }, gamma: 0.88, avifQ: 52,
    mask: { mode: "flood", global: true, seeds: { top: [[0, 0.2], [0.7, 1]], left: [0, 0.4], right: [0, 0.5] }, floor: [8, 4, 9], k: 4.5, edge: 8, local: 4, erode: 0.5, feather: 0.006, closeR: 0.8, protect: [[0.365, 0.27, 0.125, 0.11], [0.44, 0.425, 0.07, 0.03], [0.415, 0.372, 0.045, 0.035], [0.41, 0.13, 0.15, 0.09], [0.64, 0.72, 0.05, 0.06]] },
    fade: { left: 0.07, right: 0.04, below: [0.62, 0.9] },
    crops: {
      "3x2": { ratio: 1.5, h: 0.72, at: [0.62, 0.47], glow: [0.5, 0.36] },
      "4x5": { ratio: 0.8, h: 0.82, at: [0.5, 0.42], glow: [0.4, 0.3] },
    },
  },
  shankara: {
    file: `${DL}/Raja_Ravi_Varma_-_Sankaracharya.jpg`, cap: 3600, subject: [0.53, 0.5], gamma: 1.3, avifQ: 46,
    mask: { mode: "radial", center: [0.53, 0.54], radius: [0.28, 0.16], soft: 0.85 },
    bg: { mode: "darken", keep: 0.07, edge: 0.55 },
    crops: {
      "3x2": { ratio: 1.5, box3: [0, 0.27, 1.0], glow: [0.5, 0.45] },
      "4x5": { ratio: 0.8, box3: [0.19, 0.2, 0.68], glow: [0.5, 0.45] },
    },
  },
  veracini: {
    file: `${DL}/Veracini.jpg`, subject: [0.5, 0.45], gamma: 1.35,
    mask: { mode: "radial", center: [0.55, 0.44], radius: [0.22, 0.28], soft: 0.55 },
    bg: { mode: "darken", keep: 0.09, edge: 0.5 },
    crops: {
      "3x2": { ratio: 1.5, box3: [0.07, 0.14, 0.86], widths: [640], glow: [0.5, 0.45] },
      "4x5": { ratio: 0.8, box3: [0.135, 0.08, 0.729], widths: [640], glow: [0.5, 0.45] },
    },
  },
};
const P = (key, file, extract, widths, extra) => ({
  file: `${PW}/${file}`, extract,
  crops: { "4x3": { box: [0, 0, 1, 1], widths, name: (w) => `${key}-${w}` } },
  ...extra,
});
export const PILLARS = {
  rediscovered: P("rediscovered", "mendelssohn-magnus.jpg", { left: 0, top: 40, width: 1399, height: 1049 }, [640, 1280], {
    gamma: 0.85, mask: { mode: "radial", center: [0.55, 0.42], radius: [0.24, 0.46], soft: 0.7 }, bg: { mode: "darken", keep: 0.16, edge: 0.4 },
  }),
  counterpoint: P("counterpoint", "bwv886.jpg", { left: 5, top: 8, width: 1280, height: 960 }, [640, 1280], { bg: { mode: "paper" }, scurve: 0.2, range: [0.05, 0.915], levels: [0.004, 0.93], avifQ: 52 }),
  unfashionable: P("unfashionable", "unfinished.jpg", { left: 193, top: 0, width: 828, height: 621 }, [640, 828], { bg: { mode: "paper" }, scurve: 0.2, range: [0.05, 0.915], levels: [0.004, 0.93] }),
  lubeck: P("lubeck", "lvbecca.jpg", { left: 574, top: 431, width: 1867, height: 1400 }, [640, 1280], { bg: { mode: "paper" }, scurve: 0.2, range: [0.05, 0.915], levels: [0.004, 0.97], avifQ: 44 }),
};
