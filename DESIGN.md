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
- Container max width 1200px, page gutters clamp(20px, 5vw, 48px).
- Section padding block clamp(64px, 8vw + 32px, 128px). Sections are separated by a 1px rule hairline.
- Radius: inputs and buttons 8px, cards 12px, bottom sheet 20px top corners, centred dialog 16px.
- Depth: surface steps (paper to paper-deep) and hairlines. Floating surfaces (sheet, dialog) take 0 8px 24px rgba(22,19,16,0.06).
- Buttons: hero buttons 48px tall, nav Apply 44px tall, side padding 20px. Primary is accent fill with accent-ink text. Secondary is a 1px ink outline on transparent with ink text.
- Focus ring: 2px solid accent, offset 3px, on every interactive element (focus-visible).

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
| button press feedback (scale 0.97) | CSS transform transition 140ms cubic-bezier(0.22, 1, 0.36, 1) on press, 220ms on release | | | |

All springs are critically damped. Nothing overshoots.

Sheet behaviour (question 1 and 2)
- Interruptible. The sheet position is a single motion value. Opening, closing and dragging all animate that value from wherever it is, with the current velocity carried in. Tapping Menu again mid-close reverses the same spring.
- Drag to dismiss on the y axis only, drag from anywhere on the sheet (the grabber is the visual cue). Upward drag is rubber-banded (offset times 0.2).
- Projected momentum on release. projected = offset + velocity times 0.2 (equivalent to UIScrollView normal deceleration rate 0.998 over its decay, scaled to px per second). Dismiss when projected is above 40 percent of the sheet height, otherwise spring back. The release velocity seeds the spring.
- Escape key, scrim tap and the Close button dismiss. Focus is trapped inside while open and returns to the trigger on close. Body scroll is locked while open.
- At 768px and above, the confirmation sheet presents as a centred dialog with opacity 0 to 1 and scale 0.96 to 1 on the dialog spring. The nav sheet only exists below 768px.

Safe areas (question 5)
- index.html uses viewport-fit=cover.
- Bottom sheet inner padding-bottom is calc(24px + env(safe-area-inset-bottom)). The sheet extends 40px below the viewport edge (with matching negative margin) so an upward rubber-band never shows a gap.
- Sticky submit bar padding-bottom is calc(12px + env(safe-area-inset-bottom)), with the paper material behind it and a top hairline. The form gets matching bottom padding so the last field can scroll clear of the bar.
- The nav bar padding-top includes env(safe-area-inset-top).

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
