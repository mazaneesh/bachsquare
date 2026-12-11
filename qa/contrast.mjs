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
// v3. Score glyphs behind the hero copy are ink at 7.5%, elsewhere 18% (no text sits there). The thesis act
// adds paper at 60% for timeline labels and dimmed events, and a lifted accent for the rail and 1829. The
// speech bubble is paper glass at 88% over the hero; the worst case is ink directly behind it.
c["note-quiet"] = mix(c.ink, c.paper, 0.075);
c["paper-60"] = mix(c.paper, c.ink, 0.6);
c["accent-dark"] = "#E0A196";
c["glass-over-ink"] = mix(c.paper, c.ink, 0.88);
// v4. Staff 4 of the score runs behind the figures band: its lines are the same 14% strings, its glyphs
// the same 7.5% as behind the hero copy. A clef behind text, tinted while it is hovered or plays, is
// accent at 20% at most.
c["clef-quiet-accent"] = mix(c.accent, c.paper, 0.2);
// Figure tiles (site.css .figure): a standard material over staff 4, a fill of #FBF9F5 at 62% over the
// backdrop after blur(10px) saturate(140%). Worst case, the blur ignored (it only spreads ink and lightens
// the darkest spot): a quiet notehead sitting on a staff line, or a clef tinted accent at 20% (kept as a
// bound: clef 4 now stands in a lane beside the tiles, or under them below 1024px).
// The saturate is the CSS filter matrix on the sRGB channels.
const saturate = (h, s) => {
  const n = parseInt(h.slice(1), 16);
  const [r, g, b] = [n >> 16, (n >> 8) & 255, n & 255];
  const m = [
    [0.213 + 0.787 * s, 0.715 - 0.715 * s, 0.072 - 0.072 * s],
    [0.213 - 0.213 * s, 0.715 + 0.285 * s, 0.072 - 0.072 * s],
    [0.213 - 0.213 * s, 0.715 - 0.715 * s, 0.072 + 0.928 * s],
  ];
  const ch = (row) => Math.min(255, Math.max(0, Math.round(row[0] * r + row[1] * g + row[2] * b)));
  return `#${m.map((row) => ch(row).toString(16).padStart(2, "0")).join("")}`;
};
const TILE_FILL = "#FBF9F5";
const TILE_ALPHA = 0.62;
const tile = (backdrop) => mix(TILE_FILL, saturate(backdrop, 1.4), TILE_ALPHA);
c["note-on-string"] = mix(c.ink, c.paper, 1 - (1 - 0.075) * (1 - 0.14));
c["tile-over-note"] = tile(c["note-on-string"]);
c["tile-over-clef"] = tile(mix(c.accent, c["string-line"], 0.2));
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
  ["ink", "note-quiet", "hero headline where it crosses a notehead or beam"],
  ["ink-soft", "note-quiet", "hero subhead, program line and footnote where they cross a notehead or beam"],
  ["paper-60", "ink", "timeline stage labels, and years and events before the rail reaches them"],
  ["accent-dark", "ink", "timeline rail, the 1829 year and dot"],
  ["accent", "paper", "text call to action"],
  ["ink", "glass-over-ink", "speech bubble remark, worst case over the headline"],
  ["ink", "tile-over-note", "figure values on their tile, worst case a notehead on a line of staff 4 behind it"],
  ["ink-soft", "tile-over-note", "figure labels on their tile, worst case a notehead on a line of staff 4 behind it"],
  ["ink-soft", "tile-over-clef", "figure labels on a tile over a clef tinted for hover or a run (bound)"],
  ["ink-soft", "paper-deep", "figure labels on the opaque tile, Reduce Transparency"],
  ["ink", "clef-quiet-accent", "hero headline over a clef tinted for hover or a run"],
  ["ink-soft", "clef-quiet-accent", "hero footnote over a clef tinted for hover or a run"],
  ["ink", "accent", "none, reference"],
].filter((p) => p[2] !== "none, reference");
const results = pairs.map(([fg, bg, use, min = 4.5]) => {
  const r = ratio(c[fg], c[bg]);
  return { fg, bg, use, minimum: min, ratio: Number(r.toFixed(2)), pass: r >= min };
});
// non-text: hairline on paper is decorative, reported for reference only
const info = [
  { fg: "rule", bg: "paper", ratio: Number(ratio(c.rule, c.paper).toFixed(2)), note: "decorative hairline, not text" },
  {
    fg: "ink-soft",
    bg: "note on a string",
    ratio: Number(ratio(c["ink-soft"], mix(c.ink, c.paper, 1 - (1 - 0.075) * (1 - 0.14))).toFixed(2)),
    note: "where a notehead behind the hero copy sits exactly on a string line, a band about 1px tall",
  },
  {
    fg: "ink-soft",
    bg: "figure tile over a sounding notehead",
    ratio: Number(ratio(c["ink-soft"], tile(mix(c.accent, c.paper, 0.62))).toFixed(2)),
    note: "a notehead behind a tile flashes accent at up to 62% for under a second while it sounds",
  },
];
const failed = results.filter((r) => !r.pass);
writeFileSync(join(here, "contrast.json"), JSON.stringify({ pass: failed.length === 0, minimum: Math.min(...results.map((r) => r.ratio)), results, info }, null, 2));
console.log(`contrast: ${results.length - failed.length}/${results.length} pairs at or above their minimum (4.5, or 3 for large text), min ${Math.min(...results.map((r) => r.ratio))}`);
process.exit(failed.length ? 1 : 0);
