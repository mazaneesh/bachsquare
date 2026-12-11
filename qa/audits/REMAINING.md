# Final fix pass: work order (after the v4 Writing build lands)

Apply all of these. They live in files the Writing build owned.

## From the a11y agent (apple-design leftovers)
- H5 at 200% text on /: remove `white-space: nowrap` from `.hero-note-part` (use inline-block parts that may wrap), stop the Voices `li.reveal` items overflowing (399px), stop the writing teaser byline date `whitespace-nowrap` overflowing (writing/Byline.tsx, 408px), and change the capsule from a fixed height to `min-height: var(--nav-capsule)` with block padding. Verify with node qa/a11y-states.mjs: 42/42.
- M1: a scroll-edge gradient band above the capsule (`.nav-shell::before`, gradient only, no blur), switched to ink over the dark act by the same scroll timeline, and solid paper under reduced transparency.
- M2: `.nav-shell` inline safe-area padding; `.reading-progress { top: env(safe-area-inset-top) }`.
- L4: remove `.bach-bubble::before` from the backdrop-filter @supports rule; tail fill rgba(244,239,230,0.88).
- L5: the `--ease-spring` comment in index.css should say "response 0.32 s when run over 420 ms".
- L2: add `<meta name="color-scheme" content="only light">` to the head that scripts/build-404.mjs injects, so every prerendered route has it.
- Keep the `nav-over-dark` name and the `.nav-capsule` animation: a11y.css layers `a11y-nav-solid` on top of it.
- DESIGN.md "Safe areas": mention the left and right insets now in --gutter.

## Logo CSS (qa/audits/logo-css-patch.md, apply exactly)
- Widen the font subset to weight 600 (scripts/subset-fonts.py:25, fonts.css:6), rerun the subset, then apply the superscript metrics to `.wordmark sup`.
- `--wordmark-sup` flips to #E0A196 inside nav-over-dark.
- Replace the CSS invert filter (site.css:240) with mark-reversed.svg via Nav.tsx (see the patch).
- Greek letters in buttons in the display serif (ButtonLabel / .btn-greek in Button.tsx).
- DESIGN.md: record the superscript rule (also in qa/identity/usage.md).

## Taste leftovers (qa/audits/TRIAGE.md)
- Hero fits one screen at 1440x900, 1280x800, 390x844 and 375x667: headline, subhead, buttons and the program line above the fold.
- Move the staff credit line from the hero into a footer credits row.
- Pointer-follow glow only on link cards; remove data-glow from non-link cards.
- The nav Apply pill stays inside the right content line; unify the split lines where practical.
- Prerender home HTML for no-JS (static render at build) if it doesn't hurt the gates; otherwise record why not in DECISIONS.
