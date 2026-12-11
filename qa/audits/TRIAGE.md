# Audit triage (taste-skill, apple-design, logo-design)

Rule: the brief and the operator's v2 to v4 directions win on palette, type, copy, structure and features the operator asked for. The skills win on technique, motion physics, accessibility, QA method and file hygiene.

## Accepted (apply all)

### apple-design (qa/audits/apple-design.md)
- H1: the sheet's first-open jump (Sheet.tsx 84-86). Use jump() and zero velocity on the first open. Add a frame-sampled QA check.
- H2: prefers-reduced-transparency makes the nav, sheet, submit bar and bubble opaque. Move the nav-over-dark keyframe colours into custom properties first.
- H3: prefers-contrast: more uses the stronger rule and ink-soft tokens, makes the glass opaque, and adds 1px ink edges.
- H4: form control borders reach 3:1 or more (WCAG 1.4.11).
- H5: no sideways scroll at 200% text. Fix the footer URL break, the hero-note-part wrap, and the capsule min-height.
- M1: scroll-edge gradient band above the capsule, with no blur, switched over the dark act.
- M2: left and right safe-area insets in --gutter, and the reading-progress top inset.
- M3: a Close control on the confirmation sheet and dialog (reuse nav.close).
- L1/L5: make DESIGN.md match the code (momentum, CSS spring response, button timings), or the code match the doc where the doc is better.
- L2: color-scheme only light (meta and CSS).
- L3: forced-colors borders, and a visible grabber.
- L4: no nested backdrop-filter on the bubble tail; match the tail fill to the body.

### logo-design (qa/audits/logo-design.md)
- Superscript 2 legible on the dark nav (the --wordmark-sup variable flips with nav-over-dark), plus lockup-reversed.svg.
- One superscript rule everywhere (0.60 cap height, top on the ascender line, 0.08em gap, opsz 16, weight 600), applied to the nav CSS, lockup.svg and the og.jpg regeneration.
- Hinge hairline gaps in mark.svg (the report's H3 path edits). Regenerate the lockup, PNG and ICO icons and the favicon.
- mark-reversed.svg (or mark-tile.svg) replaces the CSS invert on dark grounds.
- Greek letters in buttons set in the display serif. Notch mark-small at 16px. Record a competitor shelf test in qa/identity/ and DECISIONS.
- Low: title and id groups in SVGs, an integer lockup viewBox, the favicon.svg and .ico 32px agreement, the maskable icon centring, and a usage sheet (qa/identity/usage.md: clear space, minimum sizes, permitted grounds).

### taste-skill (qa/audits/taste-skill.md)
- Remove the figures count-up. It can be captured mid-count showing wrong figures (for example $1,368), which breaks the fact gate. Static numbers only.
- Stop the random ambient plucks in strings.ts. The strings move only in response to the user (WCAG 2.2.2, and the skill's rule against unprompted motion).
- Hero fits one screen at 1440x900, 1280x800, 390x844 and 375x667: headline, subhead, buttons and the program line above the fold. The footnote may fall below the fold on phones.
- Remove the pointer-follow glow and data-glow from cards that are not links. Keep it only on link cards (Writing cards).
- Edges: the nav Apply pill must not pass the right content line. Reduce the three split lines to a shared grid where practical.
- Prerender the home page HTML (static render at build) so it is not blank without JS, if it can be done without hurting the gates. Otherwise record why not.
- The staff credit line moves from the hero into the footer credits row. Pillar image credits stay (attribution courtesy), set small.

## Rejected (operator direction wins), with reasons
- Removing scroll reveals, stacking pillars or the timeline animation: the operator asked for "the Apple stuff", the interactive background and the timeline animation. Keep them, subtle, with reduced-motion fallbacks.
- Removing the figures band, the FAQ accordion, the voices or the catalogue: the operator asked for more VC-site sections so the page is not sparse.
- Exact one-or-two-screen section heights for every section: this conflicts with the content the operator asked for. Apply it only to the hero.
- Palette, fonts (including Inter), pill buttons, the floating glass nav, the portrait-left hero, the ring, the ink-plate imagery and all copy: brief or operator.
- A full-width dark act in place of the inset box: a stylistic choice, kept.
