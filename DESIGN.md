# Design

Direction, cream paper and ink. Warm off-white background, near-black type, one serif display face with optical sizing, hairline rules, generous space, one dark red accent used sparingly. Baroque restraint with modern spacing. Interaction and motion follow Apple's fluid interface principles, springs over durations, interruptible transitions, translucent materials for chrome, respect for reduced motion.

The design ruleset in docs/UNSLOP.md applies wherever this file is silent.

## Palette

| Token | Hex | Use |
|---|---|---|
| paper | #F4EFE6 | page background |
| paper-deep | #EAE3D6 | cards, table rows, sheet backgrounds |
| ink | #161310 | headlines, body on paper |
| ink-soft | #5B554C | secondary text, Bach titles under names |
| rule | #D8D0C2 | hairlines, borders, table rules |
| accent | #7A2E2B | the superscript 2, focus rings, the one primary button, inline URLs, error text |
| accent-dark | #E0A196 | the accent lifted for dark grounds: the thesis act, and the superscript 2 on the nav over it (8.6 to 1 on ink) |
| accent-ink | #F4EFE6 | text on accent |
| rose | #E8D6CC | hero aurora only |
| brass | #D9C7A3 | hero aurora only |

Computed contrast (WCAG): ink on paper 17.0, ink-soft on paper 6.4, ink-soft on paper-deep 5.8, accent on paper 8.1, accent on paper-deep 7.3, accent-ink on accent 8.1.

## Type

- Display and headings: Source Serif 4 Variable, font-optical-sizing auto, weight 400 for display and section headings, 500 for card and pillar headings.
- Body and UI: Inter Variable, weight 400, 500 for buttons and labels. Tabular figures (font-variant-numeric tabular-nums) on every number and dollar amount.
- No text-transform and no small caps anywhere.

Fluid scale (CSS custom properties, clamp between 360px and 1280px viewports)

| Role | Size | Line height | Tracking |
|---|---|---|---|
| display (hero headline) | clamp(2.5rem, 1.7rem + 3.6vw, 4.5rem), 40 to 72px | 1.04 | -0.02em |
| greek (program letters) | clamp(3rem, 2.2rem + 3.6vw, 5rem) | 1 | -0.01em |
| h2 (section heading) | clamp(2rem, 1.6rem + 1.8vw, 3rem), 32 to 48px | 1.1 | -0.01em |
| h3 (pillar, card, name) | clamp(1.375rem, 1.25rem + 0.55vw, 1.75rem), 22 to 28px | 1.2 | 0 |
| lead (hero subhead) | clamp(1.1875rem, 1.1rem + 0.4vw, 1.375rem), 19 to 22px | 1.5 | 0 |
| body | clamp(1.0625rem, 1.02rem + 0.2vw, 1.1875rem), 17 to 19px | 1.6 | 0 |
| ui (buttons, nav, labels, inputs) | 1rem, 16px minimum | 1.4 | 0 |
| small (help text, fine print, legal) | 0.9375rem, 15px | 1.5 | 0 |

Measure is capped at 65ch for paragraphs.

Optical sizing answers (apple-design question 4). Source Serif 4 has an opsz axis from 8 to 60. With font-optical-sizing auto the browser sets opsz to the px size, so 20px text gets opsz 20 (sturdier serifs, more open spacing), 40px gets opsz 40, and 96px clamps to opsz 60 (fine hairlines, tighter fit). Tracking at 20px is 0, at 40px is -0.01em, at 96px is -0.02em. Line height at 20px is 1.35, at 40px 1.1, at 96px 1.02.

## Space, radius, depth

- 4px grid. Scale 4 8 12 16 20 24 32 40 48 64 80 96 128.
- Container max width 1200px, page gutters max(clamp(20px, 5vw, 48px), env(safe-area-inset-left), env(safe-area-inset-right)) (--gutter).
- One 12-column grid with a 24px gap (--grid-gap). The card grids (three, two and four up) fall on it, and every split uses it: the hero copy, the questions' answers and the writing teaser's intro start on column 5 (the second card's line), the thesis timeline on column 8. A split that needs more air pads its first column by one gap instead of widening the gap.
- Section padding block clamp(64px, 8vw + 32px, 128px). Sections are separated by a 1px rule hairline.
- Consecutive plain-paper sections (programs through about on the home page) share one gap: a .section that follows another keeps 40 percent of its top padding, so each boundary is 1.4 paddings instead of 2. About keeps 60 percent of its bottom padding before the footer. The hero, the dark act and the pillars keep theirs.
- Radius: inputs and buttons 8px, cards 12px, bottom sheet 20px top corners, centred dialog 16px.
- Depth: surface steps (paper to paper-deep) and hairlines. Floating surfaces (sheet, dialog) take 0 8px 24px rgba(22,19,16,0.06).
- Buttons: hero buttons 48px tall, nav Apply 44px tall, side padding 20px. Primary is accent fill with accent-ink text. Secondary is a 1px ink outline on transparent with ink text.
- Focus ring: 2px solid accent, offset 3px, on every interactive element (focus-visible).

## Wordmark

Bach² follows one superscript rule everywhere (qa/identity/usage.md, the files and the live nav and footer wordmark):

- The 2 is Source Serif 4 at opsz 16 and weight 600 (the latin subset reaches 600 for it, with font-synthesis-weight none), 0.60 of the cap height of "Bach", its top on the h's ascender line, 0.08 em of the base word from the h's right stem.
- In CSS (.wordmark sup): font-size 0.612em, vertical-align 0.551em, margin-left -0.048em, line-height 0. These assume the base word at font-optical-sizing auto (opsz 24 at 24px). If the word is ever set at opsz 60, vertical-align becomes 0.557em.
- Colour: accent #7A2E2B on light grounds, accent-dark #E0A196 on dark ones. --wordmark-sup flips with the nav-over-dark keyframes, like --nav-ring.
- The nav mark on dark glass is bach/mark-reversed.svg, cross-faded with mark.svg in one grid cell on the same timeline. No CSS filter.
- Greek program letters inside buttons (Apply to φβζ, Join βλτ) are set in the display serif at 1.12em (.btn-greek), as in the hero line and the cards.

## Materials

- Nav bar: background rgba(244,239,230,0.72), backdrop-filter saturate(180%) blur(20px), 1px bottom hairline in rule. Content scrolls under it. Where backdrop-filter is unsupported the background falls back to paper at 0.96.
- Bottom sheet and mobile confirmation sheet: background rgba(234,227,214,0.88) with backdrop-filter saturate(180%) blur(30px), top hairline, 20px top radius, grabber 36 by 5px in rule colour, 8px from the top.
- Scrim: rgba(22,19,16,0.32), opacity animated only.

## Motion (answers to the apple-design questions, values used in src/lib/motion.ts)

Springs are expressed as response (seconds) and damping fraction, then converted for motion with stiffness = (2 pi / response) squared and damping = 4 pi times dampingFraction / response, mass 1.

| Use | Response | Damping fraction | stiffness | damping |
|---|---|---|---|---|
| sheet present and dismiss (nav sheet, confirmation sheet) | 0.35 | 1.0 | 322 | 36 |
| desktop dialog fade and scale (0.96 to 1) | 0.30 | 1.0 | 439 | 42 |
| scroll the first invalid field into view | 0.50 | 1.0 | 158 | 25 |
| button press feedback (scale 0.97, .btn and .form-button): 160ms cubic-bezier(0.22, 1, 0.36, 1) on press, release on var(--ease-spring) over 420ms | 0.32 (the linear() samples fit 0.38 only when run over 500ms) | 1.0 | CSS | CSS |

All springs are critically damped. Nothing overshoots.

Sheet behaviour (question 1 and 2)
- Interruptible. The sheet position is a single motion value. Opening, closing and dragging all animate that value from wherever it is, with the current velocity carried in. Tapping Menu again mid-close reverses the same spring.
- Drag to dismiss on the y axis only, drag from anywhere on the sheet (the grabber is the visual cue). Upward drag is rubber-banded (offset times 0.2).
- Projected momentum on release. projected = offset + (velocity / 1000) times d / (1 - d), with d = 0.998, UIScrollView normal deceleration rate (the sum of its per-millisecond decay, from Designing Fluid Interfaces, WWDC 2018). That is offset + velocity times 0.499 s, velocity in px per second (projectedOffset in src/lib/motion.ts). Dismiss when projected is above 40 percent of the sheet height, otherwise spring back. The release velocity seeds the spring. The first presentation starts from rest (the motion value is jumped to its start, not set, so no velocity is recorded).
- Escape key, scrim tap and the Close button dismiss (the nav sheet and the confirmation sheet and dialog both carry Close). Focus is trapped inside while open and returns to the trigger on close. Body scroll is locked while open.
- At 768px and above, the confirmation sheet presents as a centred dialog with opacity 0 to 1 and scale 0.96 to 1 on the dialog spring. The nav sheet only exists below 768px.

Safe areas (question 5)
- index.html uses viewport-fit=cover.
- Bottom sheet inner padding-bottom is calc(24px + env(safe-area-inset-bottom)). The sheet extends 40px below the viewport edge (with matching negative margin) so an upward rubber-band never shows a gap.
- Sticky submit bar padding-bottom is calc(12px + env(safe-area-inset-bottom)), with the paper material behind it and a top hairline. The form gets matching bottom padding so the last field can scroll clear of the bar.
- The nav bar padding-top includes env(safe-area-inset-top).
- Left and right: --gutter takes the larger of its clamp and env(safe-area-inset-left) / env(safe-area-inset-right), so text, the capsule's content and the Menu button stay clear of the sensor housing in landscape. The nav shell also pads inline by the insets, and the capsule's width is capped at the shell, so the glass itself never runs under the housing.
- The Writing reading-progress bar sits at top: env(safe-area-inset-top), below the status bar in standalone mode.
- Scroll edge: a gradient band (.nav-shell::before, paper at 0.9 to transparent, no blur) runs from the top of the screen to the capsule's midline, so content fades instead of colliding with the bar in the gap above it. It turns to ink on the same scroll timeline as the capsule over the dark act, and is solid paper (ink over the act) under Reduce Transparency and Increase Contrast.
- At 200 percent text nothing scrolls sideways on any route (qa/a11y-states.mjs): the capsule has min-height, not height, the hero program line's sentences are inline-blocks that may wrap, and long words in the voices, the timeline, the figures and post titles break or shrink to their cells.

Reduced motion (question 6), under prefers-reduced-motion reduce
- Sheets and dialog: opacity only, 150ms linear, no translate or scale. Drag to dismiss stays available because it is direct manipulation, but release animates opacity only.
- Invalid field scroll: instant jump (behavior auto), then focus.
- Button press: no scale. Colour change only.
- Hero entrance: none. Content is present at first paint.
- Aurora: static first frame. Same when navigator.connection.saveData is true.

Hero entrance (the one entrance moment): headline, subhead and buttons fade and rise 8px, 420ms, cubic-bezier(0.22, 1, 0.36, 1), 60ms stagger. The mark does not animate (it is the LCP element).

## Hero background

- Three absolutely positioned layers inside the hero only, each a large radial-gradient (pre-blurred by the gradient itself, no CSS filter) in paper, rose #E8D6CC and brass #D9C7A3 at opacity 0.25 to 0.35.
- Each drifts with a CSS keyframe on transform only (translate and a slight scale), cycles of 45s, 52s and 60s, ease-in-out, alternate.
- Grain on top as an inline SVG feTurbulence data URI background at opacity 0.07, no animation.
- An IntersectionObserver sets animation-play-state paused when the hero leaves the viewport.
- Under reduced motion or saveData the keyframes are not applied.

## Redesign v2 (2026-12-10, operator direction)

The operator found v1 bland: no hook, no interactive background, not enough of the Apple feel. They asked us to look at YC, Sequoia, a16z, Lux and Founders Fund. Where v2 conflicts with the brief or with v1 sections above, v2 wins.

What the references do, and what we take from each:
- YC: one centred serif sentence as the whole first screen, with a superscript footnote marker and a small italic footnote under it. We take the footnote.
- Sequoia: one sentence hook, with a hand-drawn ellipse that draws itself around one word. We take the drawn annotation.
- a16z and Lux: a cinematic dark act, very large type, motion. We take one dark section (the thesis statement) and a larger type scale.
- Founders Fund: full-bleed imagery under bold type. We take scale and confidence, not their imagery.

### Hook (hero)
- The h1 is a one-sentence hook: "We back the founders the market has not learned to hear." A brass/accent hand-drawn ellipse draws around "hear" after load (SVG stroke-dashoffset, about 900 ms, spring-like ease). A superscript footnote marker "1" sits after the sentence.
- The footnote (small, italic serif, YC style, under the buttons): "1. Bach died in 1750. For most of the next eighty years his large works went unperformed. Mendelssohn revived the St Matthew Passion in 1829."
- Subhead: "One seed check, one sandwich, and no fund clock."
- Display size goes up to clamp(3rem, 1.6rem + 6vw, 7rem) for the h1.
- Bach portrait stays (LCP element, preloaded). The layout stays split on desktop. On mobile the portrait sits above the h1 at reduced size.

### Interactive background: the strings
- Replaces the aurora. A full-bleed canvas behind the hero draws three staves of five horizontal lines each (fifteen strings), ink at about 14 percent opacity.
- Each string is a damped 1D wave (about 64 points). A pointer or touch that crosses a string plucks it at that x, with an amplitude based on the crossing speed. Near the pluck, the line tints toward the accent and fades back as the energy decays. When idle, a very small ambient travelling wave keeps it alive on phones.
- Performance: a separate lazy chunk, started in requestIdleCallback after load so it never competes with LCP. DPR capped at 2. rAF runs only while the hero is on screen, the tab is visible, and the strings carry energy or the ambient wave is on. Under prefers-reduced-motion or saveData, draw one static frame and attach no listeners. Pointer events pass through to the content: listen on window, map to canvas coordinates.
- aria-hidden. No sound.

### Apple feel
- Nav: a floating liquid-glass capsule (inset from the edges, rounded-full, backdrop-filter blur(20px) saturate(180%), paper at about 60 percent, 1px inner highlight on the top edge, soft shadow). The mobile Menu opens the existing bottom sheet.
- Buttons: pills (rounded-full), press scale 0.97 with a spring-feeling transition, hover lift of 1px.
- Cards: only cards that open a page (the Writing cards) carry the pointer-follow glow (data-glow). A card without a destination does nothing on hover.
- The hero fits the first screen: headline, subhead, buttons and the program line above the fold at 1440x900, 1280x800, 390x844 and 375x667, and the footnote too on desktop. Short screens take smaller steps of the 4px scale. The nav's Apply pill (and Menu) ends on the right content line.
- Scroll-driven reveals: sections and cards fade and rise 24px using CSS animation-timeline: view() inside @supports. Content is fully visible without support. Nothing under reduced motion.
- Thesis statement act: a dark ink section (bg ink, text paper). The statement is set very large, and each word moves from 38 percent to 100 percent opacity as the section scrolls (38 percent keeps the dim words above 3 to 1, the WCAG floor for large text) (CSS scroll timeline with a sticky container, so no JS scroll listeners). Without support, it is fully visible.
- Pillars: four sticky stacking cards. Each card sticks below the nav and the next one slides over it, while the previous one scales to 0.96 and dims slightly (scroll timeline). Roman numerals I to IV. On mobile, the same, with smaller offsets. Without support, under reduced motion, or on a viewport too short to show a whole card below its sticky offset (under 640 px tall, or under 540 px from 768 px wide), a plain stacked list. The sticky statement stage follows the same rule, except that from 1440 px wide it needs 640 px of height (DECISIONS.md 59).
- Cards (programs, pillars, team): radius 24px, an elevated surface (white at 55 percent over paper, 1px rule ring, shadow-floating), and a pointer-follow soft highlight on hover-capable devices only.

### Thesis copy structure
- Eyebrow: "Our investment thesis"
- Statement: "Great work is often heard late. Bach Square invests early in founding teams and holds until the market catches up."
- Lead-in to the pillars: "The thesis rests on four pillars."
- Pillars: the four existing pillars, unchanged. The Longevity coda is removed.

### Team
- One card per partner, with equal visual weight: portrait on top at 4:5 (the largest crop the square sources allow, DECISIONS.md 36), then name, role, Bach title, bio, fun fact, and a LinkedIn icon button (accessible name "{name} on LinkedIn"). The visible profile URL text is removed. Bios are rewritten to equal length and the same sentence shape.

### Unchanged
Palette tokens, fonts, forms, sheets, routes, the copy rules and the lint, and every QA gate in CONSTRAINTS.md (Lighthouse mobile perf at least 95, a11y/BP/SEO 100, axe 0, first-load JS under 150 KB gzip, CLS under 0.01).

## v3 (2026-12-10, operator direction): fuller page

The operator liked v2. They asked for a nicer, less sparse thesis section, a larger program line under the hero buttons, the notes of a famous Bach piece on the background staves, relevant images for each pillar, and more VC-site sections tailored to us.

### Score on the staves
- Notes from the opening of the Prelude of Cello Suite No. 1 in G major, BWV 1007, in bass clef, drawn on the three hero staves as noteheads, stems and beams in groups of four, with a bass clef at the start of each staff. They are ink at the strings' opacity and ride the string displacement, so a pluck moves the notes too. Pitches come from src/content/score.ts, verified against a public-domain edition.
- No visible credit names the piece (the operator removed the footer staff credit, DECISIONS.md 73). The source stays in the score.ts comment and qa/factcheck.md.
- **The notes sound** (operator, 2026-12-10). A pill toggle ("Sound off" / "Sound on", aria-pressed, a drawn speaker icon, 44px tall) sits on the staves: top right beside the portrait on phones, under the portrait from 768px. It is absolutely placed, so it never moves the hero. Sound is off by default and never remembered. Turning it on loads src/lib/sound.ts (its own chunk, fetched when the toggle is hovered or focused) and creates the AudioContext inside that press. From then on a pointer within 10px of a notehead (14px for a finger, which may also tap or cross it) plays the note's equal-temperament pitch (A4 = 440 Hz, G2 = 98.00 Hz). A note sounds again only after the pointer leaves it, and not within 150ms. Moves are tested as segments, so a sweep plays a bar in order. The tone: one oscillator with a warm sawtooth-like spectrum (upper partials rolled off), a low-pass that closes from about nine times the pitch to 2.4 times over 0.4s, an 8ms attack and an exponential decay of 0.7 to 1.2s. At most six voices, master gain 0.25 into a gentle compressor. A sounding note flashes accent and plucks its line a little; under reduced motion only the sound remains. Shift and Enter on the toggle plays bar 1. Verified by qa/sound.mjs with an AudioContext spy.

### Home page order
Hero, figures band, thesis act, pillars, programs, process, writing teaser, team, voices, questions, about, footer. (The catalogue, "Prior work by the namesake", was removed by the operator on 2026-12-10.)

### New sections, each tailored from a reference
- **Figures band** (YC's "$1.3 Trillion" line, Sequoia stats). Four or five large serif numbers with small labels, from facts already on the site: 1,128 catalogued works, $1,685 seed check, 79 years from death to revival, 250 miles to Lübeck.
- **Thesis act, fuller.** It keeps the eyebrow and the word-by-word statement. On desktop, a timeline column runs beside the statement inside the dark act (in the style of a firm's "our history" strip):
  - 1685, born in Eisenach
  - 1705, walks to Lübeck
  - 1727, St Matthew Passion first performed
  - 1750, dies in Leipzig
  - 1829, Mendelssohn conducts the Passion in Berlin
  - 1850, Bach-Gesellschaft founded
  - 1950, Schmieder publishes the BWV catalogue

  On mobile, the timeline follows the statement.
- **Pillar images.** Each pillar card carries a treated public-domain image tied to its story. They are graded and grained to match the Bach portrait, so the four read as one set. Attribution is in public/pillars/attribution.txt.
- **Catalogue** (removed 2026-12-10, operator direction). It was a list of famous works as very large serif lines.
- **Voices** (YC's "In founders' words"). Two or three verified historical remarks about Bach. Never invented. Sources stay in qa/factcheck.md; the page shows the speaker only.
- **Set quotations** (the voices and the hero bubble): curly double marks around the italic serif text, the opening mark hung outside the text edge (.quote-open, -0.4em) so the letters keep the line. In the voices, the speaker follows under the text in the sans at UI size, 24px above, after an em dash in ink-soft (.quote-attribution, the dash and the name on one baseline, the name wrapping under itself). No decorative large mark. The bubble shows the remark alone, because the speaker is the portrait; his name is in the bubble as screen reader text.
- **Questions** (an FAQ accordion, common on firm sites). Five or six deadpan questions and answers built only from facts and terms already on the site (the sandwich, the check, the cap, the term, scouts, the walk). Native details/summary elements, styled.

## v4 (2026-12-10, operator direction): philosophers, one image style, Writing

### Image style, site-wide
Every editorial image (pillar images, philosophers, writing covers) uses one treatment, called "ink plate":
- Monochrome duotone mapped from ink #161310 (shadows) to paper #F4EFE6 (highlights), with a slight warm midtone toward brass #D9C7A3.
- Lifted blacks, no pure black or white. Film grain matching the hero grain.
- Sculpture and portraits sit on near-ink backgrounds with soft, directional, museum-style light (the operator's references are marble busts on black). Manuscripts and engravings keep their paper ground in the same duotone.
- No colour except the Bach hero portrait (identity) and the team photographs (real people), which stay as they are.

### Philosophers
Public-domain photographs of classical busts and public-domain portraits from Wikimedia Commons, matched to the operator's references: Socrates, Plato, Aristotle, Seneca, Marcus Aurelius, Swami Vivekananda (1893 Chicago photograph) and Adi Shankara (Raja Ravi Varma, 1904). They appear as covers and figures in Writing, and in the home Writing teaser.

### Writing
- **Routes:** /writing (index) and /writing/{slug} (post). Each is prerendered to its own HTML with route meta by scripts/build-404.mjs. The nav gains "Writing".
- **Lead piece:** an essay signed by both general partners, "the investment thesis in full". It is linked from the thesis act on the home page.
- **Notes:** four shorter notes, each tying one philosopher's documented idea to the firm's terms. Every quote is verified and sourced in qa/factcheck.md.
- **Post page:** long-form reading typography (serif body at about 65ch, a drop cap, pull quotes, full-bleed figures in ink plate, byline with partner portraits, date and reading time), then "More writing" at the end.
- **Home teaser:** a Sequoia-style card grid of the latest posts with ink-plate covers, placed before the team section.

### Playable staff (operator request)
When sound is on, hovering over a note (or crossing or tapping it on touch) plays its pitch with a synthesised plucked or bowed tone (Web Audio, no files), so sweeping across a bar plays the Prelude's arpeggio. Sound is off by default and turned on by a labelled toggle near the staves, because browsers allow audio only after a user action and WCAG 1.4.2 requires user control of audio. The setting is never persisted.

### The coda (operator request, 2026-12-10)
The excerpt no longer stops on bar 8's E minor arpeggio. After it comes Bach's own close of the Prelude, verbatim: bar 41, the dominant seventh over the open D string, and bar 42, the final G major chord (G2 B3 G4) under a fermata.
- Drawn: staff 4 ends with a thin double bar (the cut), the chord as three whole notes on one column with three ledger lines above, the fermata over it and a final bar line (thin, then thick). Desktop shows bars 7 and 8 before the cut, phones bar 4. Bar 41 is not drawn: three bars of sixteenths on one staff would put the heads closer than one head width, so it sounds behind the cut, and the cut glows while it plays.
- Played: clef runs, Shift and Enter and the last staff's band continue through the coda. The last four sixteenths before the chord broaden by 3.75, 7.5, 11.25 and 15 percent, a breath of one sixteenth follows, the notes still ringing are damped (time constant 60 ms), and the chord is rolled from the bottom, 50 ms between onsets. Its notes have a 30 ms attack, settle to 62 percent by 0.45 s and fade to silence over 3.3 s, through a low-pass that opens from 5 to 7 times the pitch over 0.3 s and then closes slowly. Their peaks sum to 0.85 of a single note's (a line note's peak). The playhead holds the chord lit for the 2.6 s fermata, then it fades. Hovering the chord plays it rolled.

