# Logo CSS and TSX patch (for the code agent)

From the identity pass of 2026-12-10 (qa/audits/logo-design.md, accepted items in qa/audits/TRIAGE.md). The asset files are already in place: public/bach/mark-reversed.svg, lockup.svg, lockup-reversed.svg, mark-tile.svg and the rebuilt icons. Nothing in src/ was touched. Line numbers are as of this writing. Other agents are editing site.css, so find each spot by its selector.

## 1. One superscript rule in the nav and footer wordmark (H2)

The rule (also in qa/identity/usage.md): the 2 is Source Serif 4 at opsz 16 and weight 600, 0.60 of the cap height, its top on the h ascender line, and 0.08 em of the base word from the h's right stem. lockup.svg is outlined to the same rule.

### 1a. Let the site font reach weight 600

The latin face is subset to weights 400 to 500, so `font-weight: 600` would fall back to synthetic bold. Two changes, then rerun the script (`python3 scripts/subset-fonts.py`). Measured cost: source-serif-4-latin-normal.woff2 goes from 43.3 KB to 45.4 KB (+2.1 KB).

- scripts/subset-fonts.py:25, the source-serif-4-latin-opsz-normal job: `{"wght": (400, 500)}` becomes `{"wght": (400, 600)}`.
- src/styles/fonts.css:6 (the first `@font-face`, Source Serif 4 Variable, normal, latin): `font-weight: 400 500;` becomes `font-weight: 400 600;`.

Leave the Greek and Inter faces alone. If the 2 KB is not wanted, the alternative is a separate face holding only U+0032 at a static opsz 16, wght 600 instance (about 1 KB) declared as `font-family: "Source Serif 4 Variable"; font-weight: 600; unicode-range: U+0032;`. Option one is simpler.

### 1b. Replace the `.wordmark sup` block (src/styles/site.css:277)

Current:

```css
  .wordmark sup {
    position: relative;
    top: -0.1em;
    margin-left: 1px;
    font-size: 0.55em;
    line-height: 0;
    vertical-align: super;
    color: var(--color-accent);
    font-weight: 500;
  }
```

New:

```css
  /* The superscript rule (qa/identity/usage.md). Em values here are the sup's own em, 0.612 of the
     wordmark: 0.612em makes the figure 0.60 of the cap height, 0.551em puts its top on the h
     ascender, and -0.048em leaves a 0.08em gap from the h stem. */
  .wordmark sup {
    position: static;
    margin-left: -0.048em;
    font-size: 0.612em;
    line-height: 0;
    vertical-align: 0.551em;
    font-weight: 600;
    font-variation-settings: "opsz" 16;
    font-synthesis-weight: none;
    color: var(--wordmark-sup, var(--color-accent));
  }
```

Measured in Chromium with the full variable font at 24 px and 8x device pixels: figure height 0.60 of the cap, top within 0.13 px of the h ascender, gap 0.078 em (one device pixel under 0.08). See qa/audits/logo/after-11-nav-superscript-proposal.png and after-10-lockup-superscript.png.

Notes:
- `top: -0.1em` and `vertical-align: super` must both go. Their combined shift is what floated the old 2 above the ascender.
- The values assume the base word keeps `font-optical-sizing: auto` (opsz 24 at 24 px, as now). If audit item M6 is resolved by setting the wordmark to `"opsz" 60`, change `vertical-align` to `0.557em` (the opsz 60 ascender is 0.741 em, not 0.737). Margin and size stay.
- The negative margin was measured in Chromium, which adds `letter-spacing` (-0.01em on .wordmark) after the h as well. Engines have differed on that trailing spacing, so recheck the gap once in Safari and Firefox. The difference is at most 0.01 em (0.24 px at 24 px).
- After the font change in 1a, re-measure once on the built site at 24 px: the 2's top should be level with the top of the h.

## 2. The 2 on the dark nav (H1)

In `@keyframes nav-over-dark` (src/styles/site.css:207) add one declaration to each keyframe group:

```css
  @keyframes nav-over-dark {
    0%,
    100% {
      --nav-ring: var(--color-accent);
      --wordmark-sup: var(--color-accent);
      /* ...existing declarations unchanged... */
    }
    1%,
    99% {
      --nav-ring: var(--color-paper);
      --wordmark-sup: #e0a196; /* the accent lifted for dark grounds, 8.6 to 1 on ink */
      /* ...existing declarations unchanged... */
    }
  }
```

The literal is needed because `--accent-dark` (site.css:532) is only defined inside `.thesis-act`, and the nav is not inside it. The cleaner option is to add `--color-accent-dark: #E0A196;` next to `--color-accent` in src/styles/index.css:13 and use `var(--color-accent-dark)` both here and in `.thesis-act`. This is the same discrete flip already used for `--nav-ring`, so no `@property` is needed. If apple-design H2 has already moved the keyframe colours into custom properties, add `--wordmark-sup` to that same set so prefers-reduced-transparency keeps the flip.

## 3. Use mark-reversed.svg instead of the CSS invert (M1)

`grep -rn invert src` finds one hit:

- src/styles/site.css:240, `filter: invert(0.93) sepia(0.15);` inside `@keyframes nav-mark-over-dark` (site.css:233 to 242), applied by `.nav-capsule .wordmark img` (site.css:256 to 260) inside the `@supports (animation-timeline: view())` block.

The filter turns the face dark and the frames white, in an off-palette grey. Replace it with a swap of two images.

### 3a. src/components/Nav.tsx:30

Current:

```tsx
          <img src={`${base}bach/mark.svg`} alt="" width={28} height={28} className="size-7" />
```

New:

```tsx
          <span className="wordmark-mark">
            <img src={`${base}bach/mark.svg`} alt="" width={28} height={28} className="size-7" />
            <img src={`${base}bach/mark-reversed.svg`} alt="" width={28} height={28} className="size-7 wordmark-mark-dark" />
          </span>
```

src/components/Footer.tsx:33 stays as it is. The footer sits on paper.

### 3b. src/styles/site.css

Delete `@keyframes nav-mark-over-dark` (233 to 242) and the `.nav-capsule .wordmark img { animation: ... }` rule (256 to 260). Add, outside any `@supports`:

```css
  /* The nav mark: the positive mark on light glass, mark-reversed.svg on dark glass. Both share one
     grid cell, so the swap never moves layout. */
  .wordmark-mark {
    display: grid;
    flex: none;
  }
  .wordmark-mark > img {
    grid-area: 1 / 1;
  }
  .wordmark-mark-dark {
    opacity: 0;
  }
  @keyframes nav-mark-over-dark {
    0%,
    100% {
      opacity: 0;
    }
    1%,
    99% {
      opacity: 1;
    }
  }
  @keyframes nav-mark-over-light {
    0%,
    100% {
      opacity: 1;
    }
    1%,
    99% {
      opacity: 0;
    }
  }
```

And inside the existing `@supports (animation-timeline: view()) and (...)` block, where the old img rule was:

```css
    .nav-capsule .wordmark-mark > img:first-child {
      animation: nav-mark-over-light linear;
      animation-timeline: --act;
      animation-range: exit-crossing 0% exit-crossing 100%;
    }
    .nav-capsule .wordmark-mark-dark {
      animation: nav-mark-over-dark linear;
      animation-timeline: --act;
      animation-range: exit-crossing 0% exit-crossing 100%;
    }
```

Where scroll timelines are not supported the capsule never turns dark, and the reversed image stays at opacity 0. If prefers-reduced-transparency or prefers-contrast rules (apple-design H2 and H3) keep a dark capsule state, they need the same pair of animations.

Optional: add `"bach/mark.svg"` and `"bach/mark-reversed.svg"` to the `referenced` list in vite.config.ts (about line 90) so a missing file fails the build.

## 4. Greek sub-brand letters in buttons set in the display serif (M3)

The labels "Apply to φβζ" and "Join βλτ" (src/content/site.ts:27 and 28, programs.ts:32 and 55, portfolio.ts:6) render through src/components/Button.tsx:16 in Inter. The cards and hero set the same letters in Source Serif 4 (`.hero-greek`, site.css:445; `.program-greek`, site.css:1021).

### 4a. src/components/Button.tsx

Replace line 16, `{action.label}`, with `<ButtonLabel text={action.label} />`, and add above the default export:

```tsx
/** Sets the Greek program letters in the display serif, as .hero-greek does in the hero line. */
function ButtonLabel({ text }: { text: string }) {
  return (
    <>
      {text.split(/([Ͱ-Ͽ]+)/u).map((part, i) =>
        i % 2 === 1 ? (
          <span key={i} className="btn-greek">
            {part}
          </span>
        ) : (
          part
        ),
      )}
    </>
  );
}
```

The accessible name does not change, because the span is plain text. TextCta.tsx labels carry no Greek today. Apply the same wrapper there if one ever does.

### 4b. src/styles/site.css, after `.btn-secondary`

```css
  /* Greek program letters inside buttons, in the display serif like the cards and the hero line.
     Same size step as .hero-greek. The colour is inherited, so the letters stay paper or ink, never
     the accent. */
  .btn-greek {
    font-family: var(--font-display);
    font-optical-sizing: auto;
    font-size: 1.12em;
    line-height: 1;
  }
```

1.12em matches `.hero-greek`, so the letters are one size everywhere. The audit suggested 1.08em. Use 1.12em unless the button height changes, and check that `.btn` keeps `min-height: 48px` at 200 percent text.

## 5. Check after the patch

- Nav over the thesis act (light, crossing, dark): the 2 reads #E0A196 on dark glass, the mark is mark-reversed.svg (light face, dark frames), and nothing shifts by a pixel at the flip.
- The 24 px wordmark: the 2's top is level with the h.
- Hero and program buttons: φβζ and βλτ match the card letterforms.
- `grep -rn "invert" src` returns nothing.
