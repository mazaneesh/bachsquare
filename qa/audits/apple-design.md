# Apple-design audit

Date: 2026-12-10. Auditor: design QA agent, read-only. This file is the only output.

Scope: `src/components/Sheet.tsx`, `LazySheet.tsx`, `Nav.tsx`, `Button.tsx`, `Hero.tsx` (portrait and bubble), `src/components/forms/*`, `src/lib/motion.ts`, `src/lib/strings.ts`, `src/styles/*.css`, plus behaviour on the live site (v3, https://mazaneesh.github.io/bachsquare/).

Sources read in full: `docs/skills/apple-design/SKILL.md`, `references/code-audit.md`, `references/web-build.md`, `references/tokens.md`, `references/hig/liquid-glass.md`, `references/heritage.md`, `references/cross-platform.md`, `assets/apple-style.css.md`; `docs/skills/README.md`; `docs/BRIEF.md` sections 2, 3 and 8 and appendix A; `DESIGN.md` in full.

Method: code read and grep, then Playwright (Chromium from `qa/node_modules`) against the live site at 390 x 844 (touch, mobile) and 1280 x 800, sampling `getBoundingClientRect` and computed transforms every animation frame. Media emulated: `prefers-color-scheme: dark`, `prefers-contrast: more`, `forced-colors: active`, `prefers-reduced-motion: reduce`, and `prefers-reduced-transparency: reduce` (through CDP). Text at 200% was simulated by setting the root font size to 200% (equivalent to a 32 px browser default size, close to Safari's text zoom); page zoom at 200% was simulated with a 195 px CSS viewport. The test scripts lived in a scratch folder and were not committed. Limits: Playwright cannot emulate `env(safe-area-inset-*)`, iOS Dynamic Type, or real touch inertia, so findings that depend on them are marked unverified. The live build is v3; the on-disk source (with v4 work in progress) has the same Sheet, Nav, Button, Hero bubble and forms code as the paths tested, line numbers below are from the on-disk files.

## 1. The skill in brief

1. Two people review together: a HIG reviewer who keeps the design honest to the platform, and a studio lead who keeps it from looking generic. Every finding carries both.
2. Read before you cite. Cite the page and heading (`buttons › Style`), quote under 15 words, and label anything without a source as judgment. Every number names its source class (Apple text, computed, skill suggestion, not verifiable).
3. Apple's eight principles (Purpose, Agency, Responsibility, Familiarity, Flexibility, Simplicity, Craft, Delight) are the first filter. A broken principle outranks any single guideline.
4. Five lenses in order: accessibility (failures are Critical), platform conventions, visual craft, interaction, writing.
5. Accessibility floor: text scales and layouts survive the largest sizes; 4.5:1 for text (3:1 for 18 pt and bold is Apple's floor, the skill asks 4.5:1 for everything); 44 x 44 pt touch targets; nothing by colour alone; reduced motion, reduced transparency and increased contrast each have an answer.
6. Two layers only. Content uses opaque surfaces or standard materials. Glass (blur, translucency) belongs to the floating functional layer: bars, sheets, popovers, controls. Never in content, never stacked on glass, few surfaces, one or two tinted primary actions per view.
7. Glass must adapt: stay legible at the resting scroll position, switch light or dark with what is under it, use a scroll edge effect instead of a painted bar, and fall back to opaque under Reduce Transparency and to stronger fills and borders under Increase Contrast.
8. Sheets: one at a time, a grabber, swipe to dismiss, and a way out besides the main action. Content respects safe areas; important controls sit low.
9. Motion is purposeful, brief (0.3 to 0.4 s for sheets is the skill's suggestion), cancellable, rare on frequent interactions, never the only carrier of meaning.
10. Adapt by available space, not by device. Use `rem` so text follows the user's setting.
11. Craft lens: name the one thing the design is remembered by; reject template looks (the skill names "warm cream, high-contrast serif, terracotta accent" as one); spend boldness in one place; remove one accessory.
12. Numbers, not adjectives: compute contrast from hex values and show the ratio.
13. Code audits search, then read each match, and cite `path:line`. A match is a lead, not a finding.
14. Don't over-critique and don't flatten personality: identity lives in colour, type, imagery, voice and a few moments; familiar components keep familiar sizing, placement and behaviour.

## 2. Context

- Platform: a responsive website (Vite, React, TS, Tailwind, Motion), iOS-like at narrow widths, desktop-like at wide ones. Per `SKILL.md › Step 1 › Scope and limits`, a web app gets the principles and foundations; platform conventions apply as translated by `cross-platform.md` (`backdrop-filter` for Liquid Glass, CSS media queries for size classes, `rem` for Dynamic Type, ARIA for VoiceOver).
- Thesis: a satirical seed fund that must look like a real one for thirty seconds. The single job of the home page is to send a visitor to the φβζ application. What it is remembered by: Bach in black glasses, the plucked staves carrying BWV 1007, and the deadpan copy. That is a real point of view, rooted in the subject.
- Overall rating under the skill's scale: **Needs work**, because of five High findings, three of them accessibility states the skill treats as Critical. The motion system, sheet physics and glass layering are otherwise strong and close to the skill's intent.

## 3. Code-audit checklist (`references/code-audit.md`, item by item)

### How to run it

| # | Item | Verdict | Evidence |
|---|---|---|---|
| R1 | Find the surfaces App Review will see, including web pages the app opens | n/a | A website, not an app. No webview or payment surface. Every route (/, /apply, /scouts, /portfolio, /writing) is in this repo. |
| R2 | Search, then read; a match is a lead | done | Every pattern below was grepped, and every match was opened and read. |
| R3 | Report with `path:line`, mark inferences unverified | done | See section 4. Safe-area and iOS-device items are marked unverified. |

### Apple Pay and payment marks

| # | Pattern | Verdict | Evidence |
|---|---|---|---|
| P1 | Apple logo glyph U+F8FF or traced Apple logo beside "Pay" | pass | `grep -i 'uf8ff\|xf8ff'` over src, scripts, index.html: no match. |
| P2 | Icon-library Apple Pay glyphs (`fa-apple-pay`, `siApplepay`) | pass | No icon library is installed (package.json); no match. |
| P3 | Image asset named apple_pay / applepay / apple-pay | pass | No such file in public/ or src/. |
| P4 | Styling applied to an Apple Pay mark | n/a | No mark exists. |
| P5 | Custom button labelled "Apple Pay", "Pay" or the glyph | pass | No match for `apple.?pay` in src. The site takes no payment (brief §7: no backend). |
| P6 | Text-only Apple Pay option among logos | n/a | No payment options. |
| P7 | Misspelt or translated "Apple Pay" in copy | pass | No match in src/content. |
| P8 | Apple Pay button hidden or greyed out | n/a | None. |
| P9 | Apple Pay button smaller than others or under 100 x 30 pt | n/a | None. |
| P10 | Replacement table and "Guard it with a test" | n/a | Nothing to replace. A guard test is not needed while the site takes no payments. |

### Liquid Glass in code

Glass surfaces found (every `backdrop-filter` in src/styles): nav capsule (`site.css:146-169`), bottom sheet and dialog (`index.css:179-195`), sticky submit bar (`forms.css:72-92`), Bach's bubble and its tail (`site.css:1158-1206`). `writing.css` has none.

| # | Pattern | Verdict | Evidence |
|---|---|---|---|
| G1 | Glass on list rows, cells, cards or backgrounds (content layer) | pass | Cards use the opaque `--surface` #FAF8F4 (`index.css:79`, `site.css:49-58`). The four glass surfaces are all functional: a navigation bar, a sheet, a toolbar-like submit bar, and a transient popover. |
| G2 | More than a few custom glass surfaces, or glass nested without a container | partial fail (Low) | At most two are on screen at once (nav plus bubble, or sheet over a dimmed nav). One nesting: the bubble tail `::before` carries its own `backdrop-filter` inside the bubble's (`site.css:1183-1189`). See L4. |
| G3 | Clear glass over text, lists or plain backgrounds | pass | All surfaces are the regular variant: blur 20 to 30 px, fill 66 to 88 percent (`liquid-glass.md › Cross-platform translation` suggests 20 to 40 px and 60 to 80 percent). |
| G4 | Tinted or prominent glass on more than one or two actions | pass | One accent action in the capsule (Apply). Hero: one primary, one outline secondary. Confirmation sheet: one primary. |
| G5 | Solid or semi-opaque background painted under a bar in place of the material; scroll edge effect | partial fail (Medium) | Fallbacks at 0.96 only where `backdrop-filter` is unsupported, which is correct. But there is no scroll edge effect: content scrolls through the 8 to 12 px gap above the capsule and under the status bar. See M1. |
| G6 | Hand-built tab bar or toolbar where a system one would do | n/a, accepted | The web has no system bars. The capsule and the submit bar are the only way to draw them; the brief §8 names both. |
| G7 | `UIDesignRequiresCompatibility` | n/a | Not an Apple-platform app. |
| G8 | No branch on Reduce Transparency around custom glass or blur | **fail (High)** | No `prefers-reduced-transparency` query anywhere (grep). With it emulated through CDP, `.nav-capsule` still computes `backdrop-filter: saturate(1.8) blur(20px)` and `rgba(244, 239, 230, 0.66)`. See H2. |
| G9 | CSS `backdrop-filter` imitating glass: apply the rules, then the stack's translation section | partial fail | `liquid-glass.md › Tauri and Electron` asks for responses to `prefers-color-scheme`, `prefers-contrast: more` and `prefers-reduced-motion` with opaque fills. Reduced motion: pass. Contrast: fail (H3). Colour scheme: deliberately light-only (exclusion E4), with a Low hardening (L2). |

### Liquid Glass review checklist (`hig/liquid-glass.md › Review checklist`), applied to the nav capsule and the bubble

| # | Item | Nav capsule | Bubble |
|---|---|---|---|
| 1 | Layer discipline | pass: floating navigation. | pass: a transient popover anchored to the portrait, dismissed by Escape or an outside press (`Hero.tsx:104-120`). |
| 2 | Restraint, no glass on glass | pass. | Low: the tail nests a second `backdrop-filter` (L4). |
| 3 | Variant fit | pass: regular, 66 percent paper, blur 20 px. Over the dark act it becomes ink at 62 percent. | pass: 88 percent paper, which is right for a text-heavy surface. |
| 4 | Colour budget, legibility at resting position | pass. Worst case computed: ink text on light glass over pure ink 7.48:1; paper text on dark glass over pure paper 4.94:1; ink-soft on the bubble over the dark coat 5.02:1. | pass. |
| 5 | Accessibility states | **fail**: no reduced-transparency or increased-contrast branch (H2, H3). Reduced motion: pass. | **fail**, same. Reduced motion: pass (`site.css:1149-1154`, global rule `index.css:168-175`). |
| 6 | Scroll edge effect | fail (M1). | n/a. |
| 7 | Targets at least 44 x 44 | pass: Menu 79 x 44, wordmark 96 x 44, items 44 high, Apply 44 high. | pass: the portrait button is 192 x 240 at 390 px. |
| Edge highlight | | pass: `inset 0 1px 0 rgba(255,255,255,0.7)` plus a 1 px 7 percent ink ring and a soft shadow (`site.css:158-161`). Over the act, a 10 percent white highlight. | pass: same recipe. |
| Adaptivity over dark sections | | pass where scroll timelines exist (Chrome 115+, Safari 26+): the capsule flips to dark glass while the thesis act is under it, focus ring switches to paper (`site.css:205-261`), and this still works under reduced motion (verified). Without support it stays light, which still reads at 7.48:1. Over the dark ink-plate pillar images and the team photograph it stays light and stays legible (screenshots checked); `liquid-glass.md › Color on glass` would have small bars adapt, but legibility holds, so this is accepted. | n/a. |

### iPhone Duo readiness in code

| # | Pattern | Verdict | Evidence |
|---|---|---|---|
| D1 | Fixed widths or screen-size constants | pass | Layout is fluid (`clamp`, `min()`, `max-w-*`). Fixed widths are caps inside `min()`, for example the bubble `min(340px, calc(100vw - 2 * var(--gutter)))` (`site.css:1164`). No `screen.width`, no user-agent sniffing. |
| D2 | Layout chosen by device model or idiom | pass | `useIsWide` and `placeBubble` read `matchMedia("(min-width: 768px)")`, the window, not the device (`Sheet.tsx:32-47`, `Hero.tsx:152`). |
| D3 | Custom bars drawn by a webview, fixed-position footer | n/a, noted | This is a website in Safari, which owns the system bars. The sticky submit bar exists only below 768 px and becomes static above it (`forms.css:94-108`), which is the right behaviour on a wide inner display. |
| D4 | Bars moved off the system placement | n/a | |
| D5 | Manual spacers between toolbar items | n/a | |
| D6 | Symbol-only toolbar items | pass | Every nav control has a text label. |
| D7 | App-owned overflow menu behind an ellipsis | pass | The mobile menu is a labelled "Menu" sheet. |
| D8 | Toolbar visibility priority | n/a | |
| D9 | Overlays without reserved-region handling | n/a, noted | Not reachable from a web page. The bubble and sheet are centred or anchored and clamp to the viewport. |
| D10 | Two panes that a size change should rearrange | pass | Grids reflow by width (hero 12 columns from 768 px, timeline beside the statement on desktop, after it on mobile). |
| D11 | Game that locks orientation | n/a | |
| D12 | Check in Device Hub | n/a | Not an app. The web equivalent, widths 360 to 1536 and landscape, is in the brief's QA matrix; landscape safe areas are flagged in M4. |

### Behaviour checks (quality floor from `SKILL.md › Lens 1, Lens 2` and `Design improvement mode › 6`)

| Check | Result | Evidence |
|---|---|---|
| Mobile sheet presents with the critically damped spring | **fail on first open** | On the first open of every page load, the sheet top goes 924 → -4065 → -5705 px within four frames and falls back over about 500 ms (home, /apply and /scouts, four of four runs, also with the chunk preloaded 2 s ahead). Later opens in the same page are smooth (924 → 466, no overshoot). See H1. |
| Drag to dismiss, slow | pass | A 120 px slow drag on a 418 px sheet springs back to y = 0 (threshold 40 percent = 167 px). |
| Drag to dismiss, flick | pass | A 60 px flick in about 30 ms dismisses; `inert` is removed and focus returns to Menu. |
| Upward rubber band | pass | A 200 px upward drag moves the sheet 40 px (0.2). |
| Interruptible | pass | Close, then Menu again after 90 ms: y goes 247 → 353 → 249 → 145 → ... → 0 with velocity carried, no jump. Grabbing a sheet during its dismissal and releasing does not leave a stuck sheet. |
| Momentum projection | pass, with a documentation error | `projectedOffset = offset + v × 0.2` (`motion.ts:14-16`). DESIGN.md says this equals UIScrollView's normal rate 0.998, which gives 0.499 s, not 0.2 s. See L1. |
| Confirmation sheet, mobile | fail on first open (H1); grabber present; focus on the action | |
| Confirmation dialog, desktop | pass | Scale 0.96 → 0.974 → 0.985 → 0.994 → 1, opacity 0 → 1, no overshoot; Escape returns focus to Submit. Only one control inside (M3). |
| Scroll to the first invalid field | pass | From y 3662 to 336 in about 980 ms, no overshoot, cancellable by wheel, touch or key; focus lands on the field with `aria-invalid` and `aria-describedby`. |
| Button press | pass | Scale 0.979, 0.975, 0.972, 0.971, 0.970 over five frames; hover lift 1 px on hover-capable devices only. iOS `:active` behaviour not verified on a device. |
| Bubble spring | pass | Opacity and scale per three frames: 0.10/0.924, 0.42/0.950, 0.73/0.973, 1/0.987, 1/0.994, 1/0.999, 1/1. Grows from the tail, no overshoot. |
| Hit targets 44 px | pass | Zero interactive elements under 44 x 44 on /, /apply, /scouts, /portfolio at 390 px. |
| Focus | pass | 2 px accent ring, offset 3 px (`index.css:132-135`); switches to paper on dark glass. Sheets trap focus and return it. |
| Reduced motion | pass | Sheet: opacity only, y fixed at 0; ring draw, rise, reveals, nudge and stacking off; strings static; scroll jump instant. |
| Increased contrast | **fail** | Computed styles identical with and without `prefers-contrast: more`. See H3. |
| Reduced transparency | **fail** | See H2. |
| Forced colours | Low | The capsule loses its edge (box-shadow rings are dropped), the grabber and scrim disappear. See L3. |
| Text at 200% | **fail** | Every page becomes 435 px wide on a 390 px screen (footer LinkedIn URL on all routes, plus the program line on home); Menu is clipped at the right edge. See H5. |
| Page zoom 200% (195 CSS px) | Low | Minimum content width 228 to 245 px. WCAG reflow requires 320 px, which passes. |
| Dark mode | pass | Under `prefers-color-scheme: dark`, every sampled computed colour is identical to light, inputs and selects stay paper with ink text, no console errors. See L2 for hardening. |

## 4. Findings, prioritised

Severity follows the user's three levels. Where the skill itself would tag a finding Critical (an accessibility failure, `SKILL.md › Severity`), it says so.

### High

**H1. The bottom sheet's first presentation launches about 5,700 px above the screen and falls back.**
- Rule: DESIGN.md › Motion, "All springs are critically damped. Nothing overshoots"; brief §8, "mobile nav bottom sheet with critically damped spring"; `SKILL.md › Lens 3`, "Motion is purposeful, brief"; `tokens.md › Spacing, radii, and motion` (0.3 to 0.4 s, skill suggestion).
- Evidence: frame log on first open at 390 x 844, sheet top in px: 924, -4065, -4595, -5391, -5705, then back down over about 500 ms. Same on /apply (min top -5711) and /scouts (-5730). The scrim reads 1 throughout, because `scrimOpacity` clamps a negative y. Cause, `Sheet.tsx:63` and `:84-86`: `y` is created at `OFFSCREEN` (10000), `y.set(travel)` moves it to about 458 in the same tick, and `y.getVelocity()` then reports that jump as a velocity of several hundred thousand px/s, which seeds the spring. Second and later opens in the same page do not hit it, which is why it slipped through.
- Fix, `src/components/Sheet.tsx` lines 84-86:
  ```ts
  if (first) y.jump(travel); // jump() resets velocity tracking
  progress.set(1);
  const velocity = first ? 0 : (releaseVelocity.current ?? y.getVelocity());
  ```
  Keep the sheet spring at stiffness 322, damping 36, mass 1 (response 0.35 s, damping fraction 1). Add a QA check: sample the dialog top every frame after the first Menu tap and fail if it ever goes above its resting top by more than 1 px.

**H2. No Reduce Transparency fallback for any glass surface.** (The skill would tag this Critical.)
- Rule: `SKILL.md › Lens 1`, "reduced motion, reduced transparency, and increased contrast all have an answer"; `hig/liquid-glass.md › Review checklist` item 5, "Reduce Transparency gets an opaque fallback"; `code-audit.md › Liquid Glass in code`, "No branch on accessibilityReduceTransparency"; the skill's own stylesheet has the block (`assets/apple-style.css.md`, "Materiais: reduzir transparência").
- Evidence: no `prefers-reduced-transparency` in src (grep). Emulated through CDP, the capsule still blurs at 66 percent.
- Fix, `src/styles/index.css` (after `.sheet-surface-dialog`) and `site.css`: first turn the nav keyframe colours into custom properties so a media query can override them (an animation otherwise beats any normal declaration):
  ```css
  :root { --nav-bg: rgba(244,239,230,.66); --nav-bg-dark: rgba(22,19,16,.62); }
  /* in @keyframes nav-over-dark use background-color: var(--nav-bg) and var(--nav-bg-dark) */
  @media (prefers-reduced-transparency: reduce) {
    :root { --nav-bg: #F4EFE6; --nav-bg-dark: #161310; }
    .nav-capsule, .submit-bar, .bach-bubble, .bach-bubble::before { background: var(--color-paper); -webkit-backdrop-filter: none; backdrop-filter: none; }
    .sheet-surface { background: var(--color-paper-deep); -webkit-backdrop-filter: none; backdrop-filter: none; }
  }
  ```
  Safari on macOS and iOS does not report this query yet (Chromium does), which is why `liquid-glass.md › Tauri and Electron` also asks for the contrast branch in H3; ship both.

**H3. No Increase Contrast answer; hairlines and field borders sit at 1.34:1.** (The skill would tag this Critical.)
- Rule: `SKILL.md › Lens 1` (as above) and `Lens 3`, "Colors work in light, dark, and increased contrast"; `hig/liquid-glass.md › Review checklist` item 5, "Increase Contrast gets stronger fills and borders"; `assets/apple-style.css.md` has `@media (prefers-contrast: more)`.
- Evidence: with `contrast: more` emulated, every sampled computed style is unchanged. Computed: rule #D8D0C2 on paper 1.34:1, on paper-deep 1.20:1; the capsule ring is 7 percent ink; the grabber is rule on paper-deep, 1.20:1.
- Fix, `src/styles/index.css`:
  ```css
  @media (prefers-contrast: more) {
    :root { --color-rule: #8C8478; /* 3.22:1 on paper */ --color-ink-soft: #4A443C; /* 8.40:1 on paper, 7.54:1 on paper-deep */ --nav-bg: #F4EFE6; --nav-bg-dark: #161310; }
    .nav-capsule, .bach-bubble { box-shadow: 0 0 0 1px var(--color-ink), 0 8px 24px rgba(22,19,16,.08); }
    .sheet-surface, .submit-bar, .bach-bubble { background: var(--color-paper); -webkit-backdrop-filter: none; backdrop-filter: none; }
    .sheet-surface { border-top-color: var(--color-ink); }
  }
  ```
  Tailwind v4 utilities read `var(--color-rule)` and `var(--color-ink-soft)`, so the hairlines, the grabber (`bg-rule`) and the secondary text follow. This is within the palette (darker steps of the same warm greys), not a new hue.

**H4. Form field boundaries fail non-text contrast in the default state.**
- Rule: `SKILL.md › Lens 1`, "Compute it from actual values"; WCAG 2.2 SC 1.4.11 (3:1 for the visual boundary that identifies a control). The skill gives no non-text figure, so the 3:1 floor is WCAG, applied as judgment. axe does not test this, so the existing axe gate cannot catch it.
- Evidence: `.form-control { border: 1px solid var(--color-rule) }` (`forms.css:7`) on paper, 1.34:1. The fields are paper on paper; the border is the only thing that shows where a field is.
- Fix, `src/styles/forms.css:7`: `border: 1px solid color-mix(in srgb, var(--color-ink-soft) 70%, var(--color-paper));` which computes to #89837A, 3.28:1 on paper. Keep `--color-rule` for hairlines. This is a derived tint of existing tokens, so the brief's palette stands; it changes only which token a control border uses. If the operator prefers the lighter field, the H3 block is the minimum.

**H5. At 200% text the home page overflows horizontally and the capsule cannot hold its content.** (The skill would tag this Critical.)
- Rule: `SKILL.md › Lens 1`, "Text scales with the system setting and layouts survive the largest sizes"; `web-build.md › Steps 6`, "let text scale with rem"; brief §8, "Nothing overflows horizontally".
- Evidence: at 390 px with a 32 px root, the layout viewport widens to 435 px on every page (visual viewport 390), so the page scrolls sideways and Menu (299 to 421 px) is partly off screen. There are two causes. (1) The footer's LinkedIn list: the `inline-flex` links in `Footer.tsx:53-58` hold an unbroken "linkedin.com/in/…" URL, which forces 415 px plus the gutter on all routes. (2) On the home page only, `.hero-note-part { white-space: nowrap }` (`site.css:442-444`): "φβζ for founding teams." measures 431 px. Separately, the capsule has a fixed `height: var(--nav-capsule)` of 52 px (`site.css:151`) while the wordmark grows to 56 px, so the wordmark spills out of the glass.
- Fix: in `src/components/Footer.tsx:58`, add `min-w-0 break-all` (or `[overflow-wrap:anywhere]`) to the profile links, and let the `li` shrink. In `src/styles/site.css`, replace `white-space: nowrap` with `display: inline-block;` on `.hero-note-part` (a sentence still moves to the next line as a unit when it fits, and wraps inside itself when it does not). In `.nav-capsule`, change `height: var(--nav-capsule)` to `min-height: var(--nav-capsule); padding-block: 4px;`. `--nav-height` stays a px literal for Layout.tsx. Then re-run at a 200% root size on /, /apply, /scouts, /portfolio and confirm `scrollWidth == 390`.

### Medium

**M1. No scroll edge effect under the floating capsule.**
- Rule: `hig/liquid-glass.md › Where the material belongs`, "use a scroll edge effect instead of a solid or semi-opaque background"; `Review checklist` item 6, "Content fades and blurs where it meets a bar instead of colliding with it".
- Evidence: in screenshots at 390 px, pillar images, the team photograph and body text scroll through the 8 px gap above the capsule and under the status bar (12 px from 768 px). In standalone mode (`site.webmanifest` sets `"display": "standalone"`) that gap runs under the status bar and the Dynamic Island.
- Fix, `src/styles/site.css`, add a gradient band only, with no blur, so there is no glass on glass:
  ```css
  .nav-shell::before { content: ""; position: absolute; inset: 0 0 auto; z-index: -1; pointer-events: none;
    height: calc(env(safe-area-inset-top) + var(--nav-gap) + var(--nav-capsule) / 2);
    background: linear-gradient(to bottom, var(--nav-edge, rgba(244,239,230,.9)), transparent); }
  ```
  Drive `--nav-edge` from the same `--act` timeline as the capsule (paper at 0.9 normally, ink at 0.9 over the act). Under reduced transparency, make it solid paper.

**M2. The landscape safe areas are not handled, although `viewport-fit=cover` is set.** (Unverified: Playwright cannot emulate insets.)
- Rule: `SKILL.md › Lens 2`, "Content respects safe areas"; `cross-platform.md › Vocabulary`, "Safe area: Content never hides under system UI".
- Evidence: there is no `safe-area-inset-left` or `-right` in src (grep). `--gutter: clamp(20px, 5vw, 48px)` (`index.css:80`) is 42 px on an 844 px-wide landscape iPhone, while the left inset there is about 47 to 59 pt. Text, the capsule edge and the Menu button can sit under the sensor housing. The v4 `.reading-progress` bar is pinned at `inset: 0 0 auto` (`writing.css:536-537`), under the status bar in standalone mode.
- Fix: in `src/styles/index.css`, set `--gutter: max(clamp(20px, 5vw, 48px), env(safe-area-inset-left), env(safe-area-inset-right));` and add `padding-inline: env(safe-area-inset-left) env(safe-area-inset-right)` to `.nav-shell`. In `writing.css`, set `.reading-progress { top: env(safe-area-inset-top); }`. Check on a physical iPhone in landscape and from the home screen.

**M3. The confirmation sheet and dialog have no way out except the action that leaves the page.**
- Rule: `SKILL.md › Lens 2`, "Sheets: ... a way out besides Done"; `Lens 4`, "Modal views have an obvious way out".
- Evidence: the dialog's only control is "Back to Bach Square" (`FormPage.tsx:127-131`). On desktop, the only other exits are Escape and a scrim click, and neither is visible. The nav sheet already has a Close button (`Nav.tsx:76-78`).
- Fix, `src/components/forms/FormPage.tsx`: put the heading in the same flex row as the nav sheet (`flex items-start justify-between`) and add `<button type="button" className="nav-item -mr-3" onClick={() => setOpen(false)}>{nav.close}</button>`, importing `nav` from `content/site.ts`. "Close" is already approved copy, so the copy rules are kept.

### Low

**L1. The momentum projection is documented wrongly.** DESIGN.md › Sheet behaviour says `offset + velocity × 0.2` "is equivalent to UIScrollView normal deceleration rate 0.998". The projection distance is `v / 1000 × d / (1 − d)`: 0.499 s for d = 0.998, and 0.2 s corresponds to d ≈ 0.995. The formula comes from Apple's WWDC 2018 session "Designing Fluid Interfaces", not from the skill, so this is judgment. Fix: in `src/lib/motion.ts:14-16`, use `offset + (velocity / 1000) * (0.998 / (1 - 0.998))` so a light flick dismisses as it does in iOS, and keep the 40 percent threshold. Or keep 0.2 and correct DESIGN.md to "rate 0.995". Either is acceptable; the record must match the code.

**L2. Light-only is implicit; declare it.** Dark emulation is clean, but nothing stops Chrome on Android ("dark theme for web contents") or Samsung Internet from auto-darkening the page. `SKILL.md › Lens 2` asks for both appearances, which exclusion E4 overrides, so the honest alternative is to lock light explicitly. Fix: add `<meta name="color-scheme" content="only light">` to `index.html` (and to the head injected by `scripts/build-404.mjs`), and add `color-scheme: light` to `html` in `index.css`.

**L3. Forced colours erase the glass edges.** Under `forced-colors: active`, box-shadow rings are dropped, so the capsule has no edge, and the grabber (`Sheet.tsx:232-235`, `bg-rule`) and scrim disappear. Fix, `index.css`: `@media (forced-colors: active) { .nav-capsule, .sheet-surface, .bach-bubble { border: 1px solid CanvasText; } }`, and give the grabber `forced-color-adjust: none; background: CanvasText` through a class.

**L4. Glass on glass in the bubble tail.** `site.css:1183-1189` gives `.bach-bubble::before` its own `backdrop-filter` inside the bubble's backdrop root, and `site.css:1203` then sets the tail fill to 0.97 while the body is 0.88. Rule: `hig/liquid-glass.md › Review checklist` item 2. Fix: drop `.bach-bubble::before` from the `@supports` selector and set the tail to `background: rgba(244, 239, 230, 0.88)` with no filter (an 18 x 12 px tail does not need blur).

**L5. The CSS spring token is mislabelled, and the DESIGN.md button row is stale.** `--ease-spring` (`index.css:69-70`) says "response 0.38 s". Its 25 samples match response 0.38 only over 500 ms (maximum error 0.002); used at 420 ms, as it is everywhere, it is response 0.32 s. DESIGN.md says the press is 140 ms and the release 220 ms, but `site.css:92-107` uses 160 ms ease-out on press and a 420 ms spring on release. `tokens.md` asks for values to be recomputed after any change. Fix: relabel the comment "response 0.32 s when run over 420 ms" (no visual change) and update the DESIGN.md row to the shipped values.

**L6. The bubble covers the hook on phones.** At 390 px the open bubble spans y 208 to 376 and hides "We back the". It is transient and dismissible, so this is Low (judgment). Fix: below 768 px, cap the bubble at the portrait's bottom edge plus 25 percent of its height, or anchor it so its lower edge stays above the h1 (`placeBubble` already measures; extend it to phones).

**L7. iOS draws its grey tap highlight over the custom press states.** Only `.hero-portrait` sets `-webkit-tap-highlight-color: transparent` (`site.css:1118`). `.btn`, `.nav-item`, `.form-button` and `.faq-q` have their own press feedback, so they get both (unverified on a device). Fix: add the property to those four rules.

**L8. Bubble attribution truncated.** `.bach-quote-source` clamps to two lines (`site.css:1243-1247`), so a source reads "...Bach's Life, Art and…". An attribution should not be cut (`SKILL.md › Lens 5`, judgment). Fix: remove the clamp; the bubble is absolutely placed, so the extra line does not move the layout.

**L9. Optional: follow iOS Dynamic Type.** `rem` sizing follows the browser's text setting (Safari's aA), which `cross-platform.md` accepts as the web translation. iOS Dynamic Type itself reaches a page only through `font: -apple-system-body`. If wanted: `@supports (font: -apple-system-body) { html { font: -apple-system-body; font-family: var(--font-sans); } }`. This moves the base from 16 to 17 px at the default size, so re-run the screenshot set before adopting it. Not required.

## 5. Exclusions: where the brief or the operator overrides the skill

| # | Skill rule | Override | Reason |
|---|---|---|---|
| E1 | Semantic system palette, system blue accent (`assets/apple-style.css.md`, `web-build.md › Steps 3`) | Brief §5 and DESIGN.md › Palette: paper, ink, ink-soft, rule, one dark red accent | Brief §2: the brief wins on palette. Contrast is still computed and held at the skill's floors (H3 and H4 only darken existing greys). |
| E2 | System font stack, no web fonts (`web-build.md › Limits`, `typography › Using system fonts`) | Source Serif 4 and Inter, self-hosted | The brief wins on typography. The skill's actual prohibition is embedding SF fonts, which we do not do. Optical sizing follows DESIGN.md. |
| E3 | Template warning: "warm cream with a high-contrast serif and a terracotta accent" (`SKILL.md › Lens 3 › Is it a template?`) | Brief appendix A: "cream paper and ink ... one dark red accent" | The palette is rooted in the subject (Baroque manuscript paper, the BWV score on the staves, Bach's portrait), which is the reason the skill asks for. The accent is held to one use per view. The craft lens passes on point of view. |
| E4 | Light and dark appearances, no app-level switch (`SKILL.md › Lens 2 › Both`, `web-build.md › Rules of thumb`) | Light only | The brief's direction is paper and ink, and the dark act is a designed moment, not an appearance. The site must not break in dark mode, which was verified; L2 makes light-only explicit. |
| E5 | Title-style capitalisation for buttons and titles (`SKILL.md › Lens 5`, `web-build.md › Rules of thumb`) | Sentence case ("Back to Bach Square", "Submit application") | Brief §2: copy is verbatim and the brief wins on copy. Sentence case is applied consistently, which is the part of the rule that still applies. |
| E6 | Bottom tab bar on narrow layouts, sidebar on wide (`SKILL.md › Lens 2`, `web-build.md › Steps 5`) | Floating top capsule plus a Menu bottom sheet | Brief §8 and DESIGN.md v2 › Apple feel name this structure. The site has five destinations and one primary action, so a marketing-site nav is the familiar pattern on the web. |
| E7 | 4.5:1 for all text, the skill's own stricter rule (`web-build.md › Verify`, `tokens.md`) | The thesis words dim to 38 percent (3.27:1 computed, large text only) | DESIGN.md v2 › Apple feel (operator direction): the word-by-word reveal. This still meets Apple's floor for large text (`accessibility › Vision`, Apple text) and settles at 100 percent. |
| E8 | Radii 10, 14, 22 px; spacing 4 to 32; 0.3 to 0.4 s cubic-bezier(0.32, 0.72, 0, 1) (`tokens.md`, skill suggestions) | Radii 8, 12, 16, 20, 24 and pills; a 4 px grid to 128; critically damped springs | These are skill suggestions, not Apple text. The brief asks for springs over durations; the sheet spring (response 0.35 s, settled in about 0.5 s) sits inside the skill's envelope. |
| E9 | iPhone Duo bar placement and Device Hub checks (`code-audit.md › iPhone Duo`) | Not applicable | A website in Safari. The system owns the browser bars, and the site adapts by width. |
| E10 | Brazilian Portuguese copy rules | Not applicable | The site is in English. |
| E11 | Medium detent for sheets (`SKILL.md › Lens 2`) | Single detent | Both sheets are short, single-task sheets. A detent would add a state without content to reveal. |

## 6. What works (keep through the next iteration)

- The spring maths is right and documented: sheet 322/36, dialog 439/42, scroll 158/25, all critically damped (`motion.ts:4-6`, checked against stiffness = (2π/response)², damping = 4π·ζ/response).
- The sheet is a single motion value. Reversal mid-flight keeps velocity, the upward drag rubber-bands at 0.2, a flick dismisses, focus is trapped and returned, the background is `inert`, and scroll is locked with scrollbar compensation (`Sheet.tsx:75-150`).
- The sheet extends 40 px below the viewport with matching padding, so the rubber band never shows a gap, and its inner padding adds `env(safe-area-inset-bottom)` (`Sheet.tsx:222-239`).
- Every reduced-motion equivalent in DESIGN.md is implemented and verified, including the drag that stays available as direct manipulation.
- The glass sits only in the functional layer, never on cards, and the capsule adapts over the dark act with its focus ring switched to keep contrast.
- Every touch target on the four live routes is at least 44 x 44 px.
- The invalid-field scroll is a hand-written critically damped spring that the user can interrupt, at no bundle cost.
- The bubble is a polite live region with focus kept on the button. It is placed by measurement on wide screens and grows from its tail.
