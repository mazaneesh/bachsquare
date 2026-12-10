// WCAG contrast for every text and background pair in the DESIGN.md palette as used.
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { here } from "./lib.mjs";

const c = { paper: "#F4EFE6", "paper-deep": "#EAE3D6", ink: "#161310", "ink-soft": "#5B554C", rule: "#D8D0C2", accent: "#7A2E2B", "accent-ink": "#F4EFE6", rose: "#E8D6CC", brass: "#D9C7A3" };
// The aurora layers are 35% and 30% radial gradients over paper at their centres, so that is the strongest backdrop behind text.
const mix = (fg, bg, a) => {
  const f = parseInt(fg.slice(1), 16);
  const b = parseInt(bg.slice(1), 16);
  const ch = (sh) => Math.round(((f >> sh) & 255) * a + ((b >> sh) & 255) * (1 - a));
  return `#${[16, 8, 0].map((sh) => ch(sh).toString(16).padStart(2, "0")).join("")}`;
};
c["rose-aurora"] = mix(c.rose, c.paper, 0.35);
c["brass-aurora"] = mix(c.brass, c.paper, 0.3);
const lin = (v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const lum = (h) => {
  const n = parseInt(h.slice(1), 16);
  return 0.2126 * lin(n >> 16) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255);
};
const ratio = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};
// Text pairs as used in the site. Aurora tints are checked as the lightest and darkest backdrop behind hero text.
const pairs = [
  ["ink", "paper", "body, headings"],
  ["ink", "paper-deep", "card body"],
  ["ink-soft", "paper", "subhead, secondary text, nav items"],
  ["ink-soft", "paper-deep", "card labels, fine print, Bach titles"],
  ["accent", "paper", "inline URLs, error text, wordmark 2"],
  ["accent", "paper-deep", "links inside cards"],
  ["accent-ink", "accent", "primary button, skip link"],
  ["ink", "rose-aurora", "hero text over aurora rose (35% over paper)"],
  ["ink", "brass-aurora", "hero text over aurora brass (30% over paper)"],
  ["ink-soft", "rose-aurora", "hero subhead over aurora rose"],
  ["ink-soft", "brass-aurora", "hero subhead over aurora brass"],
  ["accent", "rose-aurora", "accent over aurora rose"],
  ["ink", "accent", "none, reference"],
].filter((p) => p[2] !== "none, reference");
const results = pairs.map(([fg, bg, use]) => {
  const r = ratio(c[fg], c[bg]);
  return { fg, bg, use, ratio: Number(r.toFixed(2)), pass: r >= 4.5 };
});
// non-text: hairline on paper is decorative, reported for reference only
const info = [{ fg: "rule", bg: "paper", ratio: Number(ratio(c.rule, c.paper).toFixed(2)), note: "decorative hairline, not text" }];
const failed = results.filter((r) => !r.pass);
writeFileSync(join(here, "contrast.json"), JSON.stringify({ pass: failed.length === 0, minimum: Math.min(...results.map((r) => r.ratio)), results, info }, null, 2));
console.log(`contrast: ${results.length - failed.length}/${results.length} pairs at or above 4.5, min ${Math.min(...results.map((r) => r.ratio))}`);
process.exit(failed.length ? 1 : 0);
