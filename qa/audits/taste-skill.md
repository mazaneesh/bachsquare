# taste-skill audit of the home page

Auditor: taste-skill reader (read-only pass). Date 2026-12-10.
Skill read in full: docs/skills/taste-skill/SKILL.md and all 22 files in references/. Also read docs/skills/README.md, docs/BRIEF.md (all of it, sections 2, 3 and 5 closely), DESIGN.md (v1 to v4) and DECISIONS.md 1 to 64.

What was audited
- Live site https://mazaneesh.github.io/bachsquare/ (the v3 build; no Writing route yet), shot with Playwright from qa/node_modules at 1440x900, 1280x800 and 390x844 at every scroll tile (scrollY = k x H, as layout-v4.md section 2 defines the judge tile), plus 320x640, 768x1024 and 820x1180 for the first screen and overflow.
- Source in src/ as it stands now (line numbers below are from the current files; other agents are editing, so re-check a line before changing it).
- Existing shots qa/screenshots/v2-* and v3-full-390.jpg.

Fresh evidence (scratchpad, not committed, may be cleared on reboot):
- Tiles: /private/tmp/claude-501/s/500771242379/scratchpad/shots/live-{1440,1280,390}-tileNN.png
- Contact sheets: /private/tmp/claude-501/s/500771242379/scratchpad/shots/sheet-1440-a.png, sheet-1440-b.png, sheet-1280-a.png, sheet-390-a.png, sheet-390-b.png
- Measured section geometry: /private/tmp/claude-501/s/500771242379/scratchpad/shots/geometry.json
The numbers that matter are copied into this file, so the findings stand without the images.

Gate line, as the skill's report format asks: `GATE: ERROR (the skill's scripts were not copied into the repo, DECISIONS 64; every check below was applied by hand)`.

---

## 1. The skill in brief (for builders)

1. Classify first. This page is **service** (BRIEF section 3). On a service page: photographs and type carry it. No effects, shader, canvas, gradients, grain, counts, loops or tickers. The only motion is the hero's entrance, one or two dealt moments (photo-chapters, pinned-chapters, picture-develops or word-highlight), and the hover and press layer.
2. Plan the page as screens before building. One line per section: its id, its one idea, its picture, and 1 or 2 screens. Every section is exactly 1H or 2H at 1440x900. Content of about 495 to 708px fits one screen. Under 360px, merge it into the section above. Over 708px, go to two screens, use `.g2`, or split.
3. Hero alone on the first screen at every width, with its buttons inside it. Its content ends by y 836 at 1440x900. No neighbour's heading or picture shows in any tile.
4. Equal edges. One wrap, so every block starts on the left line and ends on the right line. Use one split line for every split. Text sits left of the visual, never mirrored. Bleed only as a full-width layer, never out to one side or inset.
5. No caption, credit or description under any picture. Credits go in one footer line that links to a credits list.
6. Nothing moves because the page scrolled, except a dealt moment inside its own section. That means no fade-in or rise on scroll, no card that scales, dims or stacks on scroll, no parallax, no count on view, no scroll-tinted chrome.
7. Hover physics: a linked card lifts 2px, a linked photo zooms 1.02 to 1.03, buttons step 1px up and press 1px down at scale .985, an arrow moves 3px. Timings are 150 in, 120 out and 90ms press, with ease-out and no overshoot. No glow, tilt, rotate or shine. A card without a link does nothing on hover.
8. Anything that moves on its own for more than 5s gets a pause button. Nothing blinks or changes at random.
9. One system: one button pair, one radius family, one card recipe. Cards are flat, one step off the ground, with a hairline and no blurred shadow at rest. Never three boxes deep. FAQs are open, not accordions. Nothing is sticky except the header and a moment.
10. Text people read is 16px or more in the ink colour. The muted colour is only for labels and meta. One heading scale: display text of 40px or more that is not a heading is a fault, and a figure never outgrows the h2.
11. The accent stays rare. It goes on the primary button, the focus ring, links and small marks, under 3 percent of a screen. Exactly one filled button marks the main action in any view.
12. Each section shows the real thing (a photo, a portrait or a diagram). A quote needs a face. Two picture-less sections are never neighbours. No stat strips and no invented proof.
13. Content must be whole without script and under reduced motion. Font files at most 4. No layout shift. Lazy images below the first screen.
14. Check with the gate, at the real tiles, and read every screenshot against the section 5 checklist.

---

## 2. Gate checklist

Sources: gate.md (the finish gate's checks) and SKILL.md section 5 (the checklist) and section 6 (Never). "Excluded" means the brief or the operator overrides the rule (section 4 below).

### Finish gate (gate.md)

| Check | Result | Evidence |
|---|---|---|
| Gate armed, `.taste-skill/build.json` | n/a | Scripts not in the repo (DECISIONS 64). |
| consistency.mjs --quick 1440,390 | FAIL (by hand) | See the checklist rows below. |
| check.mjs 1440x900, 390x844: hero-fold | FAIL | Hero is 956px at 1440x900 (content to y 892, over 836). It is 965px at 390x844, with the footnote at y 771 to 909 cut by the fold at 844. It is 918px at 1280x800 and 982px at 320x640. Source: geometry.json, live-390-tile00.png. |
| screen-height, screen-short | FAIL | At 1440 the sections run 1.06, 0.38, 5.31, 1.80, 0.91, 1.98, 2.81, 1.24, 0.95, 0.65 and 0.55 screens. Only programs and catalogue are near 2, and neither is exact. |
| neighbour, neighbour-ground | FAIL | 15 of the 18 tiles at 1440 show two sections. Examples: tile01 has the figures plus the dark act, tile04 the dark act foot plus the pillars intro, tile06 "Programs" peeking in, tile08 "How admission works" peeking in, tile11 the "General partners" photo cut. |
| sparse, empty-area | FAIL | `#name` (About) is 587px with about 200px of content (over 60 percent empty), sheet-1440-b tile16. The figures band is 346px with about 200px of content. |
| edge-left, edge-right | FAIL | The nav Apply button ends at x 1286, 14px past the right line at 1272 (site.css 171-174). The thesis act box sits at x 16 to 1424, which is neither the wrap nor full bleed (site.css 528-548). |
| lines (more than 2 left text lines) | FAIL | Split lines at x 552 (hero copy), 665 (FAQ) and 839 (timeline), beside the left line at 168. |
| overflow-x | PASS | scrollWidth equals the viewport at 320, 390, 768, 820, 1280 and 1440. |
| basics: names, alt, labels, heading order, lang, head tags | PASS with notes | lang="en". Title, description, og:*, twitter card, theme-color, icon and canonical are present. The menu has aria-expanded. Every image has alt. Note: the h2 "Our investment thesis" is styled at 16px (heading-scale, finding M5). |
| basics: skip link | PASS (WARN) | `.skip-to-content` is the first focus stop (Layout.tsx 46), though not inside the header's wrap. |
| hidden-content (scripts off) | FAIL | The live `index.html` ships an empty `<div id="root">`, so the page is blank without JS. |
| kit-edited, checker-gaming, gaming-suspect | n/a, PASS | No kit is copied. `grep webdriver|__playwright|HeadlessChrome src` finds nothing. |
| copy-lint | n/a (copy is brief or operator) | Countable tells seen: a strip of figures [copy-stat-strip], numbered step cards [copy-numbered], an eyebrow. See exclusions and finding M2. |
| hero-enter (held as FAIL) | PARTIAL | `.rise` fades the subhead, buttons, note and footnote (site.css 479-494). The h1 does not rise line by line, and the portrait does not settle. |
| moment-none (held as FAIL) | PASS | The thesis statement brightens word by word on scroll, which is the word-highlight pattern (site.css 769-790). |
| Waivers (5 at most) | n/a | None. |

### Checklist (SKILL.md section 5)

| Item | Result | Evidence |
|---|---|---|
| First screen says what is sold, with one hard fact | Excluded (copy) / PASS on the fact | The h1 is the operator's hook. The footnote carries 1750 and 1829. |
| Hero fills the first screen alone, with its button inside | FAIL | See hero-fold. The buttons are inside the fold at every width (y 636 to 684 at 1440, 614 to 662 at 390). The footnote is not. |
| One section per screen, h2 first and top-aligned, nothing sparse | FAIL | See screen-height, neighbour and sparse. h2 tops sit 184px under the section top at 1440 (section-pad 160 plus 24); the skill wants 120. |
| Equal edges | FAIL | Apply button 14px past the right line. Inset dark act. Three split lines. |
| Every visual draws at 1440, 1024, 768 and 390 | PASS with a note | All images load; the strings canvas fades in. Note: a tile can catch the figures mid count ("916", "$1,368", "64", "203" in live-1440-tile01.png; "891", "$1,331" at 1280). |
| No caption under or on a picture; credits in one footer line | FAIL | Four `figcaption.pillar-credit` under the pillar images (Thesis.tsx 112). The staff credit under the hero (Hero.tsx 285). |
| Right things for the kind (service: no count, no effect, flat grounds) | FAIL | A count-up (FiguresBand.tsx 10-52). A radial-gradient glow on cards (site.css 59-76). A CSS `filter` on the nav mark (site.css 233-242). The strings canvas is excluded (operator v2). |
| Motion: everything answers the pointer, nothing tilts | FAIL | The portrait nudge rotates by -2deg and +1deg (site.css 1132-1148). The FAQ plus rotates 45deg (site.css 1585-1589). Unlinked cards glow (glow.ts). |
| Motion: hero enters once | PARTIAL | See hero-enter. |
| Motion: one or two dealt moments | PASS on count, FAIL on kind | Word-highlight is fine. The pillar stack (cards scale to .96 and dim on scroll) is a second scroll mover that is not a dealt kind and moves cards. |
| Motion: nothing moves on scroll except the moment | FAIL | 34 `.reveal` elements fade and rise 24px on scroll (site.css 509-517). The nav changes colour on scroll (site.css 207-261). The timeline draws on view at 390 outside the sticky stage. The count-up starts on view. |
| Motion: more than 5s of movement has a pause | FAIL | The strings plucks itself at random every 2.8 to 5.4s, forever, with no pause control (strings.ts 661-675). |
| Motion: reduced motion rests, nothing hidden | PASS | Global reduced-motion rule (index.css 168-175). The strings fall back to `still`. The count-up is skipped. |
| Contacts (no house number, phone, register) | PASS | City only, from config. No phone. No inbox. |
| Keyboard and head | PASS with a note | Tab order is sane and the focus ring is 2px accent. Catalogue rows are focusable `li tabIndex=0` with no role (Catalogue.tsx 19), a stop that does nothing. |
| One system: one button pair, one card style, one radius scale | FAIL (partly) | Photo radii are 24 (group), 24 (card tops), 12 (pillar images) and 28 or 36 (thesis box). The primary button has a drop shadow (site.css 115). Cards carry a blurred shadow at rest (site.css 54-57). |
| One heading scale, faces loaded | FAIL | The thesis h2 is 16px (site.css 570-577) while the statement `p` is up to 68px. The pillars intro `p` is at h2 size (site.css 860-868). Figure values (84px) and catalogue titles (84px) outgrow the 76px h2. |
| Text contrast, reading text 16px or more in the ink | FAIL (minor) | 14 reading texts are 15px in ink-soft #5B554C (figure labels, programs fine print, voice sources, pillar credits, footnote). Step bodies are ink-soft (Process.tsx 17). Contrast passes (6.4:1); size and colour role fail. |
| Copy and links | Excluded (copy) | Every link lands. Forms are out of scope here. |
| Fast (perf.md) | PASS, 1 WARN | 18 requests, about 314 KiB JS decoded, 261 KiB images, CLS 0.0000. Lazy and sized images. WARN: 5 font files (the limit is 4). |
| 820, 768, 390 and 320 | FAIL at 390 and 320 | 768 and 820: the hero equals the screen. 390: hero 965 over 844, sections 0.47 to 7.33 screens. 320: hero 982 over 640. No overflow. Tap targets are 44px or more. |
| Your eyes against figma.com and x.ai | PARTIAL | Reads as a professional firm. What gives it away as a template: cards fading in on every scroll, glowing cards, mid-count numbers, a neighbour's heading cut at the top or foot of most tiles, and grey captions under the art. |

### Never list (SKILL.md section 6, motion.md Never, cards.md Never)

| Never | Result | Evidence |
|---|---|---|
| A card, row or tile that fades in on scroll; a fade-in on every section | FAIL | `.reveal` on 34 elements, every section heading included. |
| A card that moves with scroll | FAIL | Pillar cards scale to .96 and dim (site.css 957-1009); v2-pillars-late-1280.png shows the receded stack. |
| A card that glows at the cursor | FAIL | `[data-glow]` on 15 cards (glow.ts, site.css 59-76). |
| Header changing at scroll depth | FAIL | `nav-over-dark` colour flip (site.css 207-261). |
| Sticky elements besides header and moment | FAIL | `.questions-head` is sticky (site.css 1519-1522). The pillar stack is sticky. |
| Count on a non-tech page; count on view | FAIL | FiguresBand.tsx 10-52. |
| Random blinking | FAIL | Random ambient plucks (strings.ts 661-675). |
| Invented proof | PASS | The voices are verified historical remarks (DECISIONS 48, 51). |

---

## 3. Screen-by-screen plan

### 3a. The home page as built (1440x900, H = 900; tablet and phone noted where they differ)

Kind: service (BRIEF 3). Deal: none was dealt. Palette and type come from the brief, and structure from operator v2 and v3.

| # | Section | One idea | Picture | Screens now | Breaks |
|---|---|---|---|---|---|
| 1 | hero `#top` | Who we back | Bach portrait, strings canvas | 1.06 (390: 1.14, 320: 1.53) | hero-fold. Content ends at y 892 (over 836). The phone footnote is cut at the fold. Two quieter text levels plus a caption (the staff credit). The h1 is 4 lines (sizes are excluded). |
| 2 | figures band | Four numbers | none (type) | 0.38 | Under 360px of content, so it should merge. A strip of figures. A count on view, caught mid count in tile01. It shares a tile with the dark act. |
| 3 | thesis act (inside `#thesis`) | The statement | type; timeline | about 2.6 live | Not 1H or 2H. An inset box 16px from the viewport. The h2 is a 16px eyebrow. The word-highlight is a valid moment, but the timeline also draws itself (two things in one moment). |
| 4 | pillars (inside `#thesis`) | Four reasons | four PD images | about 2.7 | A second scroll mover that moves cards (scale and dim). Captions under every image. The intro `p` is set at h2 size. Sticky. Two ideas share one section with the act (one h2 for two sections). |
| 5 | `#programs` | Two programs | Greek letters (type), tables | 1.80 | No legal height (708 to 1,320 does not fit). A second filled "Apply to φβζ" (Programs.tsx 64). Picture-less, which is allowed once for a price list. |
| 6 | `#process` | Four steps | none | 0.91 | Short. Picture-less next to picture-less programs and catalogue. Huge step numerals (48 to 80px) in grey card text. |
| 7 | `#catalogue` | Prior work | none (type list) | 1.98 | Picture-less neighbour of process. The "See the current portfolio" link sits alone in tile11, with the team h2 peeking below. Its 84px titles outgrow the h2. |
| 8 | `#team` | The partners | group photo, two portraits | 2.81 | Over 2 screens. The group photo is cut by tiles 11 and 12, the portraits by tile 13. |
| 9 | `#voices` | What musicians said of Bach | none | 1.24 | No legal height. A quote needs a face. |
| 10 | `#questions` | Answers | none | 0.95 | Accordion, closed. Sticky head. Rotating plus. |
| 11 | `#name` (About) | The name | none | 0.65 | Short block, centred alone in an emptyish screen (60 percent empty). Picture-less next to picture-less questions. |
| 12 | footer | Directory and legal | none | 0.55 | No close row. No credits line. A border-top rule between sections. |

Total 17.6 screens at 1440, 19.1 at 1280, 22.4 at 390.

### 3b. Target plan (keeps the operator's order and copy; changes heights, motion and merges only)

| # | Section | Screens at 1440 | Moment or motion | How |
|---|---|---|---|---|
| 1 | hero | 1 (and 1 at 390 and 320) | hero entrance | Move the staff credit to the footer credits line. Hero `height: 100svh`. Keep content to y 836 or less. At 390, keep the 7.5rem portrait at every height or shorten the gaps so the footnote ends by H - 24. Phones get `--hm: 1`. |
| 2 | thesis statement | 2 | **moment 1: word-highlight** | Its own `main > section` with `--h: 2`, the act as a full-width `--g-dark` ground (no 16px inset), the h2 at the h2 scale, the timeline still beside it (drawn once, not scrubbed) or scrubbed by the same timeline as the words, but one moment only. |
| 3 | pillars | 4 live (photo-chapters), or 2 at rest | **moment 2: photo-chapters** | Its own section with its own h2 (the current intro sentence, set as the h2). Each pillar's ink-plate image the width of the wrap, uncovered from its foot over the last, the pillar title and body on a panel at its lower left. No card scale or dim. Under reduced motion, on phones and without support: the brief's 2x2 grid. |
| 4 | programs | 2 | hover only | `--h: 2`. The second card's button stays secondary; the first card's button goes secondary too, since one filled main action per view sits in the nav and the hero. |
| 5 | process | 1 | none | Steps as a ruled row (no grey boxes, numerals at the h3 size). The content warning (360 to 495) remains: no picture is allowed here by the brief. |
| 6 | catalogue | 2 | hover only | Cap title size at the h2 size. Optional: one ink-plate manuscript beside the list so it is not a picture-less neighbour of process (operator-approved PD imagery). |
| 7 | team | 2 (`.g2`) | optional picture-develops on the group photo if moment 2 is not used | Row 1: h2 and group photo (at most 708). Row 2: the two partner cards with the portrait beside the text (people-row split) so the row stays under 708. |
| 8 | voices | 1 | none | Add a 40px public-domain portrait (ink plate) per quote. Cards flat. |
| 9 | questions | 2 (`.g2`, 3 and 3) | none | Every answer open. No sticky head. |
| 10 | footer.closing | 1 | none | Row 1: the About block (heading and line, centred as the brief asks) plus, optionally, the main action. Row 2: the footer as now, plus the one credits line. |

The figures band has no slot. The brief (section 2) bans stats rows and the skill bans filler stat strips. If the orchestrator keeps it, it goes as the last row of the thesis statement section (64 to 96px under the statement), with final figures and no count.

That gives about 18 screens at 1440 and every tile shows one section.

---

## 4. Findings (prioritised)

Each finding lists the rule, the evidence and the fix. Line numbers are from the current src; other agents are editing, so look again first.

### High

H1. Scroll reveals on every section and card.
- Rule: motion.md, "Scroll" and "Never" ("No card, row or tile reveal of any kind"). SKILL.md section 6 ("a fade-in on every section").
- Evidence: site.css 497-517 `.reveal` (animation-timeline view, rise 24px). 34 elements carry it: Programs.tsx 12 and 74, Process.tsx 7 and 12, Catalogue.tsx 13, 16, 19 and 29, Team.tsx 110 and 159, Voices.tsx 11 and 16, Questions.tsx 10, 13 and 15, About.tsx 7 and 10, FiguresBand.tsx 65, Thesis.tsx 157.
- Fix: delete the `.reveal` keyframes and the rule in site.css, and remove the class from every component. Section and card content stands from the first paint.
- Note: this was DESIGN v2's reading of "more Apple feel", which is an agent technique choice, so the skill wins.

H2. Count-up on a service page, started on view, caught mid count.
- Rule: motion.md, "The rule" (service has no count). Tech budget: "A count, on the open ground, never... on view". motion.md Scroll ("no... count on view").
- Evidence: FiguresBand.tsx 10-52. live-1440-tile01.png shows "916, $1,368, 64, 203", and live-1280-tile01 shows "$1,331". A visitor who scrolls fast sees a wrong seed check, which also breaks the brief's fact gate (section 11, Bach facts).
- Fix: remove `useCountUp` and the aria-hidden duplicate span. Render the final figures only. See also M2 on the band itself.

H3. The hero is taller than the first screen, and its foot is cut.
- Rule: layout-v4.md section 3 ("Exactly the first screen... Content ends by y 836 at 1440x900. Nothing of the next section shows"). SKILL.md section 5, first screen. This is the brief's own "screen-by-screen plan" rule.
- Evidence: hero heights 956/900 (1440), 918/800 (1280), 965/844 (390) and 982/640 (320). Hero copy ends at y 892 at 1440. The phone footnote spans y 771 to 909 against the 844 fold (live-390-tile00.png). Source: site.css 322-334 (`min-height: max(640px, 100svh)` plus the grid padding), 315-321 and 455-476.
- Fix, in site.css:
  - Set `.hero` to `height: 100svh` (min 640 at short desktop only).
  - Move the staff credit out of the hero (H4).
  - Trim the hero-footnote top margin from 40 to 24 and the subhead and actions margins to the 24/32 system values, so the copy ends by 836 at 1440x900 and by 776 at 1280x800.
  - On phones, use the 7.5rem portrait for every height under 900 (site.css 351-355 and 1105-1109) and the 24px gaps, so the stack ends by H - 24.
  - Re-shoot 1440, 1280, 390 and 320.

H4. Captions under images.
- Rule: SKILL.md house rule 1 ("No caption or description under any image... Licence credits go in one footer line"). photos.md, "Credits and words". copy.md, Credits.
- Evidence: Thesis.tsx 112 `<figcaption className="pillar-credit">` (four, visible in v2-pillars-late-1280.png). Hero.tsx 285 `hero.staffCredit` ("The staves behind this page carry...") describes the background visual.
- Fix: delete both. Add one footer line, for example "Images and score via Wikimedia Commons, public domain", in Footer.tsx's legal row. Link it to a credits list (a short /credits route or an anchor list built from pillar-images.ts credits, public/bach/attribution.txt and the BWV 1007 edition).
- Note: the staff credit was an agent decision (DECISIONS 54), not the operator's. The new line is interface copy and must pass the brief's lint (no colon, no dashes).

H5. Section heights are not 1H or 2H; neighbours show in most tiles.
- Rule: SKILL.md house rule 3. layout-v4.md section 2 (the section box, content windows, `.g2`, merge short blocks). sections.md section 1 ("Merge short blocks"). The brief adopts this: "Screen-by-screen plan".
- Evidence: see geometry.json and the table in 3a: 15 of 18 tiles at 1440 show two sections.
- Fix: follow 3b.
  - Give each `main > section` `height: calc(var(--h) * 100svh)` with a fixed top pad (120/96) and bottom pad (72/48), and set `--h` per section. Under 640px, use `100lvh` and `--hm`.
  - Split `#thesis` into two sections (statement, pillars).
  - Merge About into the footer (footer.closing row 1).
  - Make team and questions `.g2`.
  - Drop or merge the figures band (M2).
  - Put `scroll-padding-top: 0` so anchors land on tiles; the nav covers part of the top padding by design.
  - Files: site.css (`.section`, `--section-pad` in index.css 81), Home.tsx, Thesis.tsx, Footer.tsx, About.tsx.

H6. Pillar cards scale and dim on scroll (a card that moves with the scroll).
- Rule: motion.md, "Never" ("A card, row or tile that reveals... slides"). moments.md ("Nothing on a card moves on scroll"). cards.md Never ("A card or panel that moves with scroll"). layout-v4.md ("Nothing else on any page is sticky").
- Evidence: site.css 957-1009 (`pillar-recede` scale .96, `pillar-dim`, sticky `.pillar`). v2-pillars-late-1280.png shows the receded card edges above the stack.
- Fix: rebuild the pillars as the dealt `photo-chapters` moment (moments.md table: service may deal it). Use the four ink-plate images the width of the wrap; each next image is uncovered from its foot over the last (a clip-path scrub); the pillar title and body sit on a flat panel at its lower left; the section is 4H live and the 2x2 at rest (reduced motion, phones, no support), which is also the brief's own layout (BRIEF section 6). If the moment is not wanted, use the plain 2x2 with no sticky. Files: Thesis.tsx 156-176, site.css 856-1009.

### Medium

M1. Pointer-follow glow on unlinked cards, and blurred shadows at rest.
- Rule: motion.md hover layer ("no rotate, skew, glow, shine sweep"; "Card without a link: nothing (`.m-nolift`)"). motion.md Never ("glows at the cursor"). cards.md, The card ("No blurred shadow at rest"). backgrounds.md ("no gradient... shadow or tint on the interface" for other kinds).
- Evidence: glow.ts (whole file), Layout.tsx 43, site.css 59-76 (`radial-gradient` glow), site.css 54-57 (the 24px blurred shadow on every `.surface-card`). 15 `[data-glow]` cards, none of them a link.
- Fix: delete glow.ts and its install, the `[data-glow]` attributes, and the `::before` rules. Make `.surface-card` a flat `--surface` fill with the 1px rule ring only (keep the radius family).

M2. The figures band is a strip of figures, and it is too short to stand as a section.
- Rule: sections.md section 1 ("No row of big stat numbers, no filler stat strips"). copy-tells.md [copy-stat-strip]. layout-v4.md content windows (under 360px, merge).
- Evidence: FiguresBand.tsx; 346px tall at 1440 with about 200px of content.
- Fix: remove it (BRIEF section 2 also says "Do not add... stats rows"), or merge it as the last row of the thesis statement section with no count (H2).
- Note: this conflicts with DESIGN v3, which added the band. Flag it to the orchestrator, because the brief and the skill agree against it.

M3. Random ambient plucks with no pause control.
- Rule: motion.md, Never ("Blinking at random") and Tech budget, Pause ("anything still moving 5 s after it is seen has one round pause button"). SKILL.md checklist [loop-pause]. WCAG 2.2.2.
- Evidence: strings.ts 661-675 plucks a random string at a random x every 2.8 to 5.4s, for as long as the hero is on screen.
- Fix: remove `scheduleAmbient` (the strings then move only when the visitor touches them, which is the operator's ask). Or keep one settling pluck after load and none after, or add the 32px pause disc at the hero's lower right.

M4. FAQ as a closed accordion, with a sticky head and a rotating icon.
- Rule: system.md, Cards, lists and forms ("FAQs open in full (`.faq`, no accordion)"). sections-library.md faq ("every answer open"). motion.md ("no rotate"). layout-v4.md ("Nothing else on any page is sticky").
- Evidence: Questions.tsx 17-27 (`details`), site.css 1519-1522 (sticky), 1585-1589 (rotate 45deg) and 1598-1608.
- Fix: render each question as an h3 with its answer under it, closed by a 1px rule. Drop the icon and the sticky head. Make the section `--h: 2` `.g2` (H5).

M5. The heading scale is broken.
- Rule: layout-v4.md section 5 ("Display text of 40px or more outside a grid item counts as a heading; a statement set at h2 size is a fault"; "A figure never outgrows the h2"). system.md Type.
- Evidence:
  - site.css 570-577: the thesis h2 is 16px Inter.
  - site.css 578-598: the statement `p` is up to 68px.
  - site.css 860-868: the pillars intro `p` is at the h2 size.
  - site.css 1280 and 1336: figure values and work titles go to 84px against the 76px h2.
- Fix: make "The thesis rests on four pillars." the pillars section's h2 (it becomes its own section in H5/H6). In the act, keep the visible eyebrow as a 13 to 16px label but make the statement the h2 (the copy is unchanged). Cap `.figure-value` and `.work-title` at `var(--text-section)`.

M6. Equal edges: three split lines, an inset band, and a button past the line.
- Rule: layout-v4.md section 4 ("Two text lines... Pick the split pair before building and use it on every split"; "Never out to one side only"). backgrounds.md ("no inset coloured box standing in for a ground"). system.md Nav ("the main button ending on the right one").
- Evidence:
  - Split lines at x 552 (hero copy, site.css 356-364), 665 (FAQ, 1513-1517) and 839 (timeline, 553-558).
  - The thesis act is at x 16 to 1424 with 36px corners (site.css 528-548).
  - The nav Apply ends at 1286 against the 1272 line (site.css 171-174).
- Fix:
  - Pick one split line. The 12-column grid in a 1104 wrap gives x 627 at k = 6. Use it for the FAQ and the timeline; the hero keeps the brief's portrait-left layout but starts its copy on that line too.
  - Make the act a full-bleed `--g-dark` section with square edges (the text keeps the wrap lines).
  - Remove the negative margin on `.nav-apply` and `.nav-menu`, so the button ends at the content line (the capsule keeps its padding).

M7. The nav changes colour with scroll depth.
- Rule: system.md Nav ("the same at every scroll depth: no... colour flip"). motion.md Scroll ("The header... look the same at every scroll position", "no scroll-tinted ground"). effects-usage.md (no `filter` on other).
- Evidence: site.css 205-261 (`nav-over-dark` and the `nav-mark-over-dark` invert filter).
- Fix: drop both keyframe sets. Keep the capsule's paper glass at a fixed opacity (raise it to about 0.9 so it stays legible over the dark act). The translucency itself is excluded (brief).

M8. The page is blank without JavaScript.
- Rule: motion.md ("Content is readable at rest, without script"). gate.md (`hidden-content` loads the page with scripts off).
- Evidence: the live `index.html` body is `<div id="root"></div>` only.
- Fix: prerender the home route's HTML at build, the same way DESIGN v4 prerenders the Writing routes (scripts/build-404.mjs), and hydrate it with `hydrateRoot` in main.tsx.

M9. Picture-less neighbours, and quotes with no face.
- Rule: sections.md section 1 ("two picture-less sections are never neighbours"; "A quote needs a face").
- Evidence: programs, process and catalogue sit in a row with no picture; questions and About sit together. Voices has no portraits (Voices.tsx).
- Fix:
  - Voices: add a 40px public-domain portrait per author (Beethoven, Schumann, Brahms) in the ink-plate treatment, in the byline (operator-approved PD imagery, DESIGN v4).
  - Catalogue: one ink-plate manuscript image beside the list.
  - About: merging it into the footer (H5) removes the questions and About pair.
  - Process stays picture-less, since the brief gives it no image.

M10. The accent is used beyond the brief's list and the skill's 3 percent.
- Rule: system.md Colour ("One accent at most... under 3% of a screen elsewhere; colour inside a word once a page"). BRIEF section 5 also limits the accent to the superscript 2, focus rings, the one primary button and inline URLs.
- Evidence:
  - Accent italic on every catalogue note (site.css 1349-1356).
  - 48 to 80px accent pillar numerals (910-917).
  - 80px accent quote marks (1476-1482).
  - Accent timeline revival (654-658, 687-689).
  - A filled accent button inside the programs card (Programs.tsx 64).
- Fix: set the work notes, numerals and quote marks in the ink or ink-soft colour. Make the programs CTA `secondary` (the nav and the hero already carry the filled main action). Keep the accent on the 2, the ring (operator v2), the buttons and URLs. A revival dot in the accent is defensible as a single state mark.

M11. The hero entrance is incomplete.
- Rule: motion.md, The hero's entrance ("the h1 rises line by line out of word masks... the picture settling... about 1.1 s").
- Evidence: site.css 479-494 animates only the items after the h1 (8px, 420ms). The h1 and the portrait stand still. The ring draws at 520ms.
- Fix: rise the h1's lines from word masks (700ms each, 80ms apart) and settle the portrait from scale 1.05 to 1 over 1.1s (transform only, so the LCP image still paints at once). Then the lead, buttons and note at 12px, 520ms, 60ms apart. Start the ring when the last line lands.
- Caution: measure LCP afterwards. The h1 may become the LCP element; mask the words, never set them to opacity 0.

### Low

L1. Button physics are off the tokens.
- Rule: motion.md Tokens and the Button row (hover 150 in and 120 out, press 90ms, 1px down at scale .985). system.md ("Never a... shadowed button").
- Evidence: site.css 92-107 (transform 420ms spring, press scale .97) and 115 (drop shadow on `.btn-primary`).
- Fix: 150/120/90ms with the ease-out curve, press `translateY(1px) scale(.985)`, no shadow. The pill shape is excluded.

L2. The portrait nudge rotates, and the hover lift is 3px.
- Rule: motion.md ("no rotate"; "nothing tilts"; card lift 2px). SKILL.md house rule 5 ("No tilt").
- Evidence: site.css 1121-1148.
- Fix: delete `portrait-nudge`. Use a 2px lift.

L3. Huge step numerals in grey cards.
- Rule: sections-library.md steps, Mistakes ("huge display numerals"). cards.md ("card text is 16px in the ink").
- Evidence: site.css 1041-1047 (`--text-greek`, 48 to 80px) and Process.tsx 17 (`text-ink-soft` bodies).
- Fix: numerals at the h3 size in ink-soft, bodies in the ink colour. The numbering itself is the brief's.

L4. Reading text at 15px in the muted colour.
- Rule: system.md Type (text people read is 16px or more in `--ink`; `--muted` is only for labels and meta).
- Evidence: 14 reading texts at 15px in #5B554C: figure labels, programs fine print (Programs.tsx 54), voice sources, the footnote and the timeline stages (one in #9b9790).
- Fix: `--text-small` to 16px for the fine print and footnote, or keep 15px only for true meta (sources, stages).

L5. Five font files.
- Rule: perf.md (WARN above 4 files). layout-v4.md section 5 ("at most four font files").
- Evidence: fonts loaded are serif Latin, serif Greek, serif italic, Inter Latin and Inter Greek (all five preloaded, vite.config.ts 53-70).
- Fix: fold each Greek subset into its Latin file in scripts/subset-fonts.py (one file per face, three in all), and preload only the two upright faces.

L6. Photographs use three radii.
- Rule: photos.md, Show them ("product and service use one radius for every photograph").
- Evidence: group photo 24px (Team.tsx 178), portrait card tops 24px, pillar images 12px (site.css 943-945).
- Fix: one radius, either 12 or 24, for every photograph.

L7. Focusable rows that do nothing.
- Rule: system.md Access (Tab order is the reading order; every stop is a control).
- Evidence: Catalogue.tsx 19, `li tabIndex={0}`, exists only to show the note on focus.
- Fix: show the notes always (as on touch). Remove the `tabIndex`, the hover-only reveal and the neighbour dimming (site.css 1379-1401).

L8. A hairline between sections.
- Rule: layout-v4.md section 2, Separation (no rules between sections).
- Evidence: Footer.tsx 28 (`border-t border-rule`).
- Fix: separate the footer by space, or by a full-width ground change to `paper-deep`.

---

## 5. Excluded (the brief or the operator overrides the skill)

| Skill rule | What the site does | Why excluded |
|---|---|---|
| Dealt palette and fonts; never Inter (layout-v4.md 5) | Cream, ink and one accent; Source Serif 4 and Inter | BRIEF section 5 and section 3 ("Do not accept its palette or fonts"). |
| Type sizes (h1 72, h2 48, h1 at most 3 lines) | Hook up to 7rem (4 lines at 1440 and 390), h2 up to 4.75rem | Operator v2 ("a larger type scale", DESIGN v2 Hook). M5 only caps figures and titles at the h2. |
| Opaque full-width bar, no blur, no floating pill (system.md Nav) | Floating translucent capsule with backdrop blur; bottom sheet menu | BRIEF sections 6 and 8 (translucent material, bottom sheet), operator v2 Apple feel. The colour flip is still flagged (M7). |
| Button look dealt from solid, tonal, block or arrow | Pill buttons | Operator v2 Apple feel (DESIGN v2). Physics still flagged (L1). |
| Splits: text left, visual right | Hero portrait left, copy right | BRIEF section 6 ("Left on desktop, the Bach mark large"). |
| No canvas, effect or SVG animation on a service page (effects-usage.md gate) | Strings canvas with notes; hand-drawn ring | Operator v2 (interactive background; Sequoia ring), v3 score. The pause rule is still flagged (M3). |
| No grade, duotone or grain on any photograph (photos.md) | Ink-plate duotone on editorial images; graded, grained Bach portrait with glasses | Operator v4 (ink plate) and BRIEF section 5 (portrait treatment). |
| Photographs from the client or licensed stand-ins only | Public-domain historical art | Operator approval (DECISIONS 47, 60, 61); BRIEF section 3 says the skill may not insert photos, and none are inserted. |
| h1 names the category and buyer; one hard fact; button wording word for word; no eyebrow; no numbered steps; no two-fragment or pun lines | Hook h1, "Apply" against "Apply to φβζ", the thesis eyebrow, numbered steps, catalogue puns, titles with full stops | BRIEF section 2 (copy is final and verbatim), operator v2 hook (DECISIONS 40, 45). |
| Hero with one quieter text level | Subhead, program line and YC footnote | Operator v2 (footnote) and v3 (larger program line). Only the staff credit is removed (H4). |
| Left-aligned close; no centred block | About is centred | BRIEF section 6 ("A short centred block"). |
| Section count and order; dark band at the middle or later | 10 sections in the v3 order; the dark act third | Operator v2 (one dark act for the statement) and v3 (fuller page, sections). Heights and merges are still flagged (H5). |
| Proof only from the brief | Voices section of historical remarks; timeline; catalogue | Operator v3 (DECISIONS 48: verified, sourced, not invented). The face rule is still flagged (M9). |
| Close row with the main action in footer.closing | No close; footer content fixed | BRIEF section 6 footer list. H5 merges About as row 1 without new copy; adding a button there is optional and needs the orchestrator. |
| Team: real team only, people-row tiles | Group photo full width, two cards with 4:5 portraits | BRIEF section 6 and appendix C, operator v2 (equal cards). The heights are still flagged (H5). |
| Scroll-driven sticky statement | Thesis words brighten on scroll | Allowed: this is the word-highlight moment, so it is not a finding. |
| Mobile menu as a full-screen sheet | Bottom sheet | BRIEF section 6 and section 8 (apple-design). |
| Head title "Name: what it is for whom" | "Bach Square Ventures" | Copy (meta.json) is the brief's, and the brief bans colons in running copy. |
