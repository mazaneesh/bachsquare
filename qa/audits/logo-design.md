# Logo design audit (identity against the logo-design skill)

Auditor pass, 2026-12-10. Scope is the Bach mark (candidate B), the small cut, the lockup, the favicon and icon set, the OG image, the web manifest, the nav and footer wordmark as rendered, and the system around them. Every file in docs/skills/logo-design/ was read in full (SKILL.md and all fourteen references). The skill's Python scripts were not copied or run. Every test below was reimplemented with sharp (repo node_modules) and Playwright (qa/node_modules) against the built dist/ served locally. Renders are in qa/audits/logo/. The scripts that made them live outside the repo, in the session scratchpad.

## 1. The skill in brief (own words)

1. A logo identifies. It does not explain the business, and it gains meaning through use.
2. One idea per mark, sayable in one sentence. A small puzzle is fine, a riddle is not.
3. Simple but not plain. Reduce, then keep one ownable detail.
4. Relevant in tone, never literal clip art. Know the category's clichés and step away from them.
5. Form before colour. Build and judge in black, add colour after a direction is chosen.
6. It must work at 16 px and at building size, in one colour, reversed, on photos, in print and embroidery. Where it cannot, draw a dedicated small or reversed version rather than hoping.
7. Craft is the invisible half. Few anchors, true angles, consistent stroke and radius, overshoot, bone effect, irradiation, thinner horizontals, optical centre.
8. Masters are clean SVG. Integer viewBox, paths only, no live text, rasters, filters or masks, strokes expanded, title for accessibility, groups named, transforms baked in.
9. Typography in a mark is drawn, not typed. Space optically, give small text its own optical size and weight, lock symbol and type proportions once.
10. Colour is owned through consistency. Few colours, exact values, a tint for dark grounds, contrast of at least 3 to 1 for type in the lockup.
11. Test literally and record results. Size ladder, one colour, reversed, grounds, greyscale, blur, mirror and rotate, letter test, junctions, shelf and familiarity test.
12. A logo is the seed of a system. Variants, clear space, minimum sizes, approved grounds, sub-brand rules and a short usage sheet keep it intact after hand-off.
13. Show concepts in greyscale, then stop for a choice. Build the kit only for the chosen direction.
14. Be honest about limits. No trademark clearance, no claimed tests that were not run.

## 2. Testing checklist (testing-checklist.md, run literally)

| # | Test (file and section) | Result | Evidence |
|---|---|---|---|
| 1.1 | 16 px favicon (§1 Scale) | pass | mark-small.svg holds wig, glasses band and jabot at 16 px. mark.svg alone turns to mush at 16, which is why the small cut exists. qa/audits/logo/01-size-ladder.png |
| 1.2 | 24 to 32 px (§1) | pass, note | mark.svg at 28 px (nav) keeps the wig curls and the glasses as a band, lens holes go grey at 1x and are clean at 2x. 01-size-ladder.png, 11-nav-wordmark-light-2x.png |
| 1.3 | Very large (§1) | fail | At 1024 px a 0.2 unit paper hairline separates each frame end from the wig (y 27 to 30.4), plus two 0.04 unit stray segments. 03-mark-construction-detail.png |
| 1.4 | Documented minimum size (§1) | fail | Not documented anywhere. Measured minimum is 28 px for mark.svg and 16 px for mark-small.svg, about 6 mm in 1-bit print. 01, 06 |
| 2.1 | One colour black on white (§2) | pass | 02-one-colour-reversed.png |
| 2.2 | One colour white on black, irradiation (§2) | fail | Reversal swaps figure and ground, so the face turns dark and the black acetate frames turn white. Reversed wig looks slightly heavier. No thinned reversed file. 02, 13 |
| 2.3 | Brand colour, photos, patterns (§2) | partial | Accent and paper grounds pass. On the pillar images the ink mark sinks into the dark portrait and the paper mark into the light engravings. Only the paper tile (container) works on every ground, and it exists only inside favicon.svg. 09-photo-and-dark-grounds.png |
| 2.4 | Greyscale (§2) | pass | The accent 2 separates from paper by value. 06-mono-print.png |
| 2.5 | CMYK, spot (§2) | n/a | Web-only identity. No print values specified (see findings, low). |
| 3.1 | Squint and blur (§3 Form) | pass | Wig silhouette and glasses band survive sigma 6, the wig and bust survive sigma 10. 05-squint-blur.png |
| 3.2 | Mirror (§3) | pass | Symmetric, no drift. 04-mirror-rotate.png |
| 3.3 | Rotation and unintended readings (§3) | pass, note | 90 and 180 degrees show nothing unfortunate. The reversed version (dark face, white wig) is the one reading to avoid. 04, 02 |
| 3.4 | Optical corrections (§3) | partial | Mark is centred on the cap band in the lockup (mark centre 33.3, cap band centre 33.1) and in the nav (40.0 against 40.9 px). Horizontal frame bars equal the verticals (2.6 units each), no 5 to 10 percent thinning. No reversed thinning. |
| 3.5 | Geometry clean (§3) | partial | Jabot edges run at 63.4 degrees, the 1 to 2 slope the skill's own A recipe uses, accepted. Hinge tabs and bridge cusps are 0.4 to 0.6 units, under the 1/48 floor. 03 |
| 3.6 | Balance (§3) | pass | Footprint 62 by 61.5 units, near square, base wider than head. |
| 3.7 | Letter test (§3) | pass | Bach and the 2 are unmodified Source Serif 4, every letter is the intended letter. |
| 3.8 | Junction check (§3) | fail | Hairline gap at both hinges (1.3 above). 03 |
| 3.9 | Peer test (§3) | n/a | The skill's library was not installed (DECISIONS 1, 64). |
| 4.1 | Shelf test against competitors (§4) | fail | Brief §5 asks for a competitor check against VC marks. qa/identity/ has no shelf or competitor sheet, and DECISIONS 21 to 27 do not record one. See finding M5 for a desk version. |
| 4.2 | Familiarity test (§4) | partial | Large mark is ownable. The 16 px cut is close to the generic incognito or default avatar pattern (dark helmet, bar across the eyes). 01, 07 |
| 4.3 | Library check (§4) | n/a | No library. |
| 4.4 | Trademark check (§4) | n/a | Satirical, unregistered. Recommend a reverse image search only. |
| 5.1 | One sentence (§5) | pass | "Bach in modern camera glasses, as a flat bust." |
| 5.2 | Tone matches adjectives (§5) | pass | Deadpan, institutional, solid. The soft rounded wig keeps it from being severe. |
| 5.3 | Works without tagline and name (§5) | pass | Favicon and app icons carry the mark alone. |
| 6.1 | One colour print, embroidery, dark mode (§6) | partial | 1-bit print at 6, 10 and 25 mm passes (06). The hinge hairline and tabs would not embroider. Dark mode is handled by a CSS filter, not a file. |
| 6.2 | App icon in platform tile (§6) | pass | icon-512, icon-192 and apple-touch-icon keep the bust inside the tile, shoulders bleed off the bottom as a deliberate crop. |
| 6.3 | Maskable and circular crop (§6) | pass, note | No ink above the shoulders falls outside the 80 percent safe circle (0 px). 34.8 percent of ink is outside, all of it coat. In the minimum circle the coat shrinks to a sliver and the head sits low. 08-maskable-safe-zone.png |
| 6.4 | Master file hygiene (§6, svg-construction.md) | partial | See the SVG table below. |
| 7.1 | Mockups in context (§7) | pass | Rendered nav (light, dark, mobile), footer, tab strip, OG. 10 to 19, 07 |
| 7.2 | Lockups at intended sizes (§7) | partial | Nav and footer lockup use live text. lockup.svg is unused on the site and its superscript does not match the nav (finding H2). |
| extra | Favicon in a browser tab (light and dark chrome, 1x and 2x) | pass, note | The paper tile carries it on dark chrome. favicon.svg shows the small cut at 32 device px while favicon.ico shows the full mark at 32 and 48. 07-favicon-tab.png |
| extra | Dark nav state (thesis act) | fail | Superscript 2 stays #7A2E2B on dark glass, about 2.0 to 1. The mark is filter-inverted to an off-palette grey. 12, 13, 14 |

### SVG hygiene (svg-construction.md §1, §3, §5, §9; process.md §7)

| File | viewBox | Nodes | Anchors | Transforms | Raster, text, filter, mask | Stroke | title or role | Verdict |
|---|---|---|---|---|---|---|---|---|
| bach/mark.svg | 0 0 64 64 | 1 path, 6 subpaths, evenodd | 83 | none | none | fills only | none | Clean structure. Hairline and stray segments (H3). No title. 64 grid instead of 256 (convention only). |
| bach/mark-small.svg | 0 0 16 16 | 1 path, 5 subpaths | 40 | none | none | fills only | none | Clean, pixel-grid drawing. No title. |
| bach/lockup.svg | 0 0 181.33 64 | 3 paths | 304 (145 quadratics from outlined type) | none | none | fills only | role and aria-label, no title | Type outlined, good. Fractional viewBox width, no symbol or wordmark groups, accent 2 hard coded. |
| icons/favicon.svg | 0 0 16 16 | clipPath, 2 rect, 1 path | 40 | none | clipPath | fills only | none | clipPath is avoidable (a rounded rect path would do). |
| bach/glasses.svg | 0 0 960 1200 | 7 filters, 3 masks, 6 gradients, rotate transform, 16-decimal radii | 185 | yes | filter, mask, clip | yes | none | Not a mark. It is a raster-baking layer for the hero photo (DECISIONS 24). Excluded from master rules. |

Anchor counts are against the skill's library median of about 53 for square symbols (p75 about 96). mark.svg at 83 is within range. With the hairline fix it drops to 77.

## 3. Critique (critique.md scorecard, principles.md)

First impression. A deadpan portrait bust of Bach in black rectangular glasses. A stranger would call it "the Bach with glasses". That is the joke and the identifier in one, which is what the brief wants.

| Dimension | Score | Evidence |
|---|---|---|
| Idea | 4 | One sentence, tied to the name and the hero photo. |
| Simplicity | 4 | One path, one idea. Survives blur. Micro details at the hinges are the only excess. |
| Distinction | 4 | VC marks are almost all wordmarks or abstract symbols. A portrait mascot stands apart. The 16 px cut is weaker (avatar or incognito pattern). |
| Memorability | 4 | The glasses are the single defining feature, echoed in the hero photo. |
| Relevance and tone | 4 | Solid, symmetric, institutional bust in a firm's ink. Matches the straight-faced satire. |
| Craft | 3 | Good proportions and centring. Hairline gap, sub-unit tabs, stray segments, no horizontal thinning, no reversed drawing. |
| Versatility | 3 | Excellent on paper and in one colour. Weak reversed and on photos without a container. |
| Longevity | 4 | Flat, no effects, built on a concept. |
| Colour | 4 | One ink and one accent. The accent loses its role on dark grounds and is diluted by accent pillar numerals. |
| Typography | 3 | Source Serif 4 is right for the voice. The superscript differs between nav, lockup and OG, and the nav does not use the display optical size the brief names. |
| Total | 37 of 50 | No fatal flaw. |

Wordmark measurements (nav, measured at 4x from 20-wordmark-text-4x.png, and lockup.svg from its coordinates):

| Spec | Nav (live text, 24 px, weight 500, opsz auto = 24) | lockup.svg (outlines) | og.jpg |
|---|---|---|---|
| Superscript height, share of cap height | 0.54 | 0.62 | about 0.62 |
| Superscript top above the h ascender | 1 px (0.06 cap) | 4.4 units (0.14 cap) | about 0.1 cap |
| Superscript bottom above baseline | 0.63 cap | 0.64 cap | about 0.6 cap |
| Gap from h to 2 | 2 px (0.083 em) | 2.1 units (0.07 cap) | similar |
| Superscript weight | opsz 13 cut, so strokes keep weight | scaled-down regular glyph, base bar 2.6 units against a B stem of 4.2 (lighter) | scaled glyph |
| Symbol to cap height | 28 px mark, about 1.8 cap | 2.09 cap | portrait, n/a |

Symbol to cap ratios sit inside the 1.5 to 2.5 band of mark-types.md §10. The spacing between mark and word is fine in both. The superscript is the inconsistent element.

## 4. Findings, prioritised

### High

**H1. The squared 2 disappears in the dark nav state.**
Rule. color.md §6 (dark backgrounds need a lighter tint, specify it) and §7 (type in the lockup at least 3 to 1). identity-system.md §2 (approved logo and background pairs).
Evidence. In the dark capsule over the thesis act the superscript computes to rgb(122, 46, 43) on rgba(22, 19, 16, 0.62) over ink, about 2.0 to 1. The name loses its "squared" exactly where the brand makes its one dark statement. 13-nav-wordmark-dark-2x.png, 14-dark-act-viewport.png. The site already defines the fix colour, --accent-dark #e0a196 (8.6 to 1 on ink), inside .thesis-act.
Fix. src/styles/site.css. Give the superscript a variable, `.wordmark sup { color: var(--wordmark-sup, var(--color-accent)); }`, and set `--wordmark-sup: var(--color-accent)` at 0% and 100% and `--wordmark-sup: #e0a196` at 1% and 99% of `@keyframes nav-over-dark`, the same discrete-flip technique already used for --nav-ring. Add a reversed lockup file, public/bach/lockup-reversed.svg, with `color="#F4EFE6"` on the root and the 2's `fill="#E0A196"`, for any future dark use.

**H2. One superscript specification, applied everywhere.**
Rule. typography.md §5 (once locked, the parts are never rearranged ad hoc; lock sizes and spacing), §4 (small-size fixes, heavier weight for the small optical size). identity-system.md §3 (repeated elements truly consistent).
Evidence. Table above. Nav 2 is 0.54 of cap and nearly level with the ascender. lockup.svg and og.jpg use 0.62 of cap and float 0.1 to 0.14 cap above the ascender. lockup.svg's 2 is a scaled regular glyph, so its strokes are about 38 percent lighter than the B. The nav gets weight back from the opsz axis, the lockup does not.
Fix. Adopt one rule. Superscript figure at 0.60 of cap height, its top on the h ascender line, gap 0.08 em, drawn from Source Serif 4 at opsz 16 and weight 600 so its strokes match the Bach stems. In lockup.svg move the accent path down 4.42 units (top from 9.91 to the ascender at 14.33) and re-outline the 2 from the opsz 16, weight 600 instance at 0.60 cap (18.4 units tall). In site.css set `.wordmark sup { font-size: 0.6em; top: 0; vertical-align: 0.62em; font-weight: 600; }` and re-measure until the top meets the ascender. Regenerate og.jpg with the same rule. Record the rule in DESIGN.md.

**H3. Hairline gap and stray anchors in mark.svg.**
Rule. SKILL.md red flags (details smaller than about 1/48 of the mark), svg-construction.md §9 (micro details under 1/64 vanish), process.md §7 (no stray anchors, no hairline gaps), testing-checklist.md §3 junction check.
Evidence. The face hole steps 0.2 units outward between y 27 and 30.4 at both hinges, which leaves a 1/320 paper hairline between frame and wig. It shows as a seam at 512 px (icon-512) and as a grey smear at small sizes. Two 0.04 unit curve segments sit on the lower wig. 03-mark-construction-detail.png.
Fix. In public/bach/mark.svg, lockup.svg (same path) and the icon sources, replace `v-10h-0.2v3.4c0,1.33 -1.07,2.4 -2.4,2.4h-7` with `v-6.6c0,1.33 -1.07,2.4 -2.4,2.4h-7.2`, replace `h-7c-1.33,0 -2.4,-1.07 -2.4,-2.4v-3.4h-0.2v10` with `h-7.2c-1.33,0 -2.4,-1.07 -2.4,-2.4v6.6`, and delete `c0,0.01 0,0.02 0,0.04` and `c0,-0.01 0,-0.02 0,-0.04` (their offsets cancel). The frames then meet the wig flush. Verified in 21-proposed-mark-cleanup.png. Anchors drop from 83 to 77, bytes from 1628 to 1570. Then regenerate icon-192, icon-512, icon-maskable-512, apple-touch-icon and the 32 and 48 frames of favicon.ico.

### Medium

**M1. The reversed mark is a filter, and it flips the portrait.**
Rule. visual-techniques.md §3 Irradiation and §12 (a mark that does not invert well needs a device or a dedicated version), testing-checklist.md §2, color.md §6 (exact brand values).
Evidence. The nav applies `filter: invert(0.93) sepia(0.15)` over the act. The result is an off-palette grey, the face goes dark and the black acetate frames, the one defining feature, go white. 02-one-colour-reversed.png (last tile), 13.
Fix. Draw public/bach/mark-reversed.svg in one colour (paper) that keeps the face light. Use the same outer silhouette filled paper, and cut out only the glasses band and a 1.5 unit channel between face and wig (evenodd), so the frames show as ink through the cut and the face stays paper. Thin it by about 0.3 units (3 percent of the 9 unit wig wall) for irradiation. In the nav, render the mark as an inline SVG or a CSS mask with `background: currentColor` and swap to the reversed path in the dark state, removing the filter. If a second drawing is not wanted, use the container instead (M2).

**M2. No container variant for photo and busy grounds.**
Rule. visual-techniques.md §12, testing-checklist.md §2 (photos and patterns), identity-system.md §2 (containing shapes).
Evidence. On the pillar images neither ink nor paper survives everywhere. The paper rounded tile survives every ground. 09-photo-and-dark-grounds.png. That tile exists only inside favicon.svg, built with a clipPath.
Fix. Add public/bach/mark-tile.svg, viewBox 0 0 64 64, a paper rect with rx 14 (22 percent) drawn as a path, the mark scaled to 80 percent and nudged up 1 unit for optical centre. Rebuild favicon.svg the same way without the clipPath (`<rect width="16" height="16" rx="3.5" fill="#F4EFE6"/>` then the path).

**M3. The sub-brand letters are drawn in two typefaces.**
Rule. identity-system.md §3 (keep repeated elements truly consistent, same typeface; vary one dimension at a time), mark-types.md §11 (logo systems).
Evidence. φβζ and βλτ act as the sub-brand marks of a branded house. They are set in Source Serif 4 on the program cards and the hero line (17-program-greek.png), but in Inter inside every "Apply to φβζ" and "Join βλτ" button. Inter's β and ζ are quite different drawings, so the sub-brand mark changes shape between the card and the button beneath it.
Fix. Wrap the Greek in the button labels in a span with the display face (as .hero-greek already does), for example a `.btn-greek { font-family: var(--font-display); font-optical-sizing: auto; font-size: 1.08em; }` class applied where the label contains Greek. The serif Greek subset already exists (DECISIONS 31, 45). Keep them in ink and paper only, never the accent, so the 2 keeps the accent to itself.

**M4. The 16 px cut drifts toward a generic avatar.**
Rule. testing-checklist.md §4 familiarity test, principles.md §6, mark-types.md §8 (mascots need a simplified head version that still carries the character).
Evidence. At 16 px mark-small.svg is a smooth dark helmet with a bar and two slits. It is legible, but close to the incognito and default-profile pictograms. The curl rhythm that makes the large mark Bach is gone. 01-size-ladder.png, 07-favicon-tab.png.
Fix. In mark-small.svg cut one 1 by 1 px notch into each wig flank at y 8 (between the two curl masses) so the outline shows two rolled curls per side, and widen the two lens slits from 2 to 3 px horizontally with a 1 px bridge, so the frames look like two lenses rather than a visor. Re-test at 16 px on paper and dark chrome.

**M5. No competitor shelf test on record.**
Rule. Brief §5 (competitor check against VC marks), testing-checklist.md §4, SKILL.md Phase 5.
Evidence. qa/identity/ holds concepts, selection, favicon and glasses tests, but no shelf sheet. DECISIONS 21 to 27 do not mention one.
Fix. Add qa/identity/shelf.png with the mark and lockup at 64 px beside the reference firms named in DECISIONS 39 (YC, Sequoia, a16z, Lux, Founders Fund) drawn as plain neutral placeholders by mark type (orange square letter, tree emblem, wordmarks), not their artwork, and record the result in DECISIONS. From this audit's desk review the outcome would be a pass, since none of those firms uses a portrait.

**M6. Wordmark optical size differs from the brief.**
Rule. Brief §5 (Bach² in Source Serif 4 at display optical size) against typography.md §4 (small sizes need a text optical size). The brief wins on typography (Brief §2), so this is a recorded decision, not a skill override.
Evidence. The nav wordmark renders at 24 px with `font-optical-sizing: auto`, so opsz is 24, weight 500. lockup.svg and the OG wordmark use the display cut.
Fix. Either set `font-variation-settings: "opsz" 60` on .wordmark-text to follow the brief, or keep opsz 24 at nav size and record in DECISIONS that the display cut applies from 40 px up because display hairlines thin out at 24 px. The second is the skill's advice and keeps the current look.

### Low

**L1. Accent on the pillar numerals dilutes the owned colour.** color.md §3 (owning a colour), brief §5 palette (accent for the superscript 2, focus rings, the primary button, inline URLs). `.pillar-numeral` sets large numerals in the accent. Set them in ink-soft, as `.step-number` already is.

**L2. Frame bars are not thinned.** visual-techniques.md §3 (horizontals 5 to 10 percent thinner). Top and bottom frame bars are 2.6 units, the same as the sides. Take the top bar to 2.4 by lowering the forehead hole's bottom edge from y 24.4 to 24.6 and raising the lens bottoms by 0.2.

**L3. Hinge tabs and bridge cusps under the 1/48 floor.** SKILL.md red flags. The 0.4 to 0.6 unit tabs above the frames do not show below 128 px. Leave them, or remove them if the mark ever needs embroidery. Flattening the whole forehead edge was tried and makes the glasses look like a visor, so keep the cusp at the bridge.

**L4. Master file conventions.** svg-construction.md §1. Add `<title>Bach Square Ventures</title>` to mark.svg, mark-small.svg and lockup.svg. Group lockup.svg as `<g id="symbol">` and `<g id="wordmark">`. Round the lockup viewBox to `0 0 182 64` (the 2 ends at 179.08, so 2.9 units of right padding against 1 on the left; or crop both sides to 1).

**L5. favicon.svg and favicon.ico disagree at 32 px.** At 2x DPR the SVG shows the 16 px cut, the ICO 32 and 48 frames show the full mark. Either accept it (an SVG favicon cannot switch by size) or rebuild the ICO 32 frame from mark-small.svg so both match. 07-favicon-tab.png.

**L6. Maskable icon sits low in a circle.** visual-techniques.md §3 optical centre. In the minimum safe circle the coat is a sliver and the head floats low. Scale the mark in icon-maskable-512.png by about 1.06 and move it up 12 px, keeping the glasses near y 0.42. 08-maskable-safe-zone.png.

**L7. No usage sheet.** identity-system.md §7, presentation-delivery.md §5 (a one-page guide at minimum). Add a short identity section to DESIGN.md with clear space (the wig wall, 9 units of 64), minimum sizes (mark.svg 28 px, mark-small.svg 16 to 24 px, 6 mm in print), approved grounds (paper, paper-deep, accent, ink with mark-reversed or the tile), which file goes where, and the superscript rule from H2.

**L8. Pillar images are not yet ink plate.** DESIGN v4 and DECISIONS 61 put every editorial image in the ink-plate duotone, but public/pillars/ still holds full-colour files (the Mendelssohn portrait is in colour). Once treated, recheck the mark on them with 09-photo-and-dark-grounds.png. The Writing section was not built when this audit ran (no /writing route in src/App.tsx or dist), so its covers, bylines and per-post OG images could not be checked. When it lands, use the lockup and superscript rule from H2 for any post OG image, and keep the mark out of covers.

### What is coherent already

The system passes identity-system.md §1 on most counts. One ink, one accent and one paper run through the nav, footer, favicon tile, app icons, OG and the dark act. Source Serif 4 carries the wordmark, the Greek sub-brands and the headings, so the display face is the shared DNA. The nav and footer use the same lockup at the same size, centred on the cap band. The two Bachs (photo in the hero and OG, vector everywhere small) are a recorded decision (DECISIONS 22) and are tied together by the glasses.

## 5. Exclusions where the brief overrides the skill

- Colour after form and greyscale presentation (color.md §1, presentation-delivery.md §1). The palette is fixed by the brief, and concepts were already shown in greyscale (qa/identity/concepts-contact-sheet.png).
- The checkpoint pause (SKILL.md Phase 6). Brief §2 forbids questions to the operator. The selection was recorded in DECISIONS 22 and 23 instead.
- Custom letterforms for ownership (typography.md §3). The brief names Source Serif 4 for Bach². The custom device is the accent superscript, which is enough.
- Wordmark optical size (M6). The brief's display size wins unless a decision is recorded.
- Two marks in use (photo hero and vector mark). The brief's selection rule requires it. The skill's single-master advice applies to the vector mark only.
- glasses.svg uses filters, masks, gradients and a rotate transform. It is a layer for baking the hero raster (DECISIONS 24), not a logo master, so svg-construction.md §9 does not apply.
- Live HTML text for the nav and footer wordmark (svg-construction.md §6). On a web page with the font self-hosted and subset, live text is the right call for accessibility and crisp hinting. The outlined lockup.svg remains the master for any file use.
- CMYK and Pantone values (color.md §6). The identity is web-only. Add them only if print is ever needed.
- Viewbox 0 0 64 64 rather than 256. Convention only, all coordinates are within two decimals, no change needed.
- Library-based tests (peer test, library check, shelf test with library marks). The skill's library and scripts were not installed (DECISIONS 1, 64). M5 gives a substitute.
- Trademark search. A satirical, unregistered site. Not required.

## Render index (qa/audits/logo/)

01-size-ladder.png, 02-one-colour-reversed.png, 03-mark-construction-detail.png, 04-mirror-rotate.png, 05-squint-blur.png, 06-mono-print.png, 07-favicon-tab.png, 08-maskable-safe-zone.png, 09-photo-and-dark-grounds.png, 10-nav-light-desktop.png, 11-nav-wordmark-light-2x.png, 12-nav-dark-desktop.png, 13-nav-wordmark-dark-2x.png, 14-dark-act-viewport.png, 15-footer-wordmark-2x.png, 16-footer.png, 17-program-greek.png, 18-hero-desktop.png, 19-nav-mobile-3x.png, 20-wordmark-text-4x.png, 21-proposed-mark-cleanup.png (proposed H3 edits, the repo file is unchanged).
