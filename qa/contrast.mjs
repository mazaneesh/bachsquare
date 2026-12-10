// WCAG contrast for every text and background pair in the DESIGN.md palette as used.
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { here } from "./lib.mjs";

const c = { paper: "#F4EFE6", "paper-deep": "#EAE3D6", ink: "#161310", "ink-soft": "#5B554C", rule: "#D8D0C2", accent: "#7A2E2B", "accent-ink": "#F4EFE6", rose: "#E8D6CC", brass: "#D9C7A3" };
// v2 backdrops. The hero strings are 1px ink lines at 14% over paper. The surface card is white at 55% over paper.
// The thesis act is paper text on ink; its eyebrow is paper at 72%, and the statement words start at 38% (large text, 3 to 1).
const mix = (fg, bg, a) => {
  const f = parseInt(fg.slice(1), 16);
  const b = parseInt(bg.slice(1), 16);
  const ch = (sh) => Math.round(((f >> sh) & 255) * a + ((b >> sh) & 255) * (1 - a));
  return `#${[16, 8, 0].map((sh) => ch(sh).toString(16).padStart(2, "0")).join("")}`;
};
c["string-line"] = mix(c.ink, c.paper, 0.14);
c.surface = mix("#FFFFFF", c.paper, 0.55);
c["paper-72"] = mix(c.paper, c.ink, 0.72);
c["paper-38"] = mix(c.paper, c.ink, 0.38);
const lin = (v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const lum = (h) => {
  const n = parseInt(h.slice(1), 16);
  return 0.2126 * lin(n >> 16) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255);
};
const ratio = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};
// Text pairs as used in the site. The fourth field, when present, is the WCAG minimum for large text.
const pairs = [
  ["ink", "paper", "body, headings"],
  ["ink", "paper-deep", "card body"],
  ["ink-soft", "paper", "subhead, secondary text, nav items"],
  ["ink-soft", "paper-deep", "card labels, fine print, Bach titles"],
  ["accent", "paper", "inline URLs, error text, wordmark 2"],
  ["accent", "paper-deep", "links inside cards"],
  ["accent-ink", "accent", "primary button, skip link"],
  ["ink", "string-line", "hero text where it crosses a string at rest"],
  ["ink-soft", "string-line", "hero subhead and footnote where they cross a string at rest"],
  ["accent", "string-line", "hero ring and marker where they cross a string at rest"],
  ["ink", "surface", "surface card text"],
  ["ink-soft", "surface", "surface card secondary text"],
  ["accent", "surface", "pillar numerals on surface cards"],
  ["paper", "ink", "thesis statement, fully revealed"],
  ["paper-72", "ink", "thesis eyebrow"],
  ["paper-38", "ink", "thesis statement words before they brighten (large text)", 3],
  ["ink", "accent", "none, reference"],
].filter((p) => p[2] !== "none, reference");
const results = pairs.map(([fg, bg, use, min = 4.5]) => {
  const r = ratio(c[fg], c[bg]);
  return { fg, bg, use, minimum: min, ratio: Number(r.toFixed(2)), pass: r >= min };
});
// non-text: hairline on paper is decorative, reported for reference only
const info = [{ fg: "rule", bg: "paper", ratio: Number(ratio(c.rule, c.paper).toFixed(2)), note: "decorative hairline, not text" }];
const failed = results.filter((r) => !r.pass);
writeFileSync(join(here, "contrast.json"), JSON.stringify({ pass: failed.length === 0, minimum: Math.min(...results.map((r) => r.ratio)), results, info }, null, 2));
console.log(`contrast: ${results.length - failed.length}/${results.length} pairs at or above their minimum (4.5, or 3 for large text), min ${Math.min(...results.map((r) => r.ratio))}`);
process.exit(failed.length ? 1 : 0);
