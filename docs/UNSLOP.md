# unslop ruleset (applied by hand)

Source: heydamir/unslop by Damir Sokolovsky, CC BY 4.0. Summarized here so agents can apply it without installing it.
Precedence: docs/BRIEF.md wins on palette, typography, copy, structure, the hero aurora and grain, and italic Bach titles. unslop wins on technique where the brief is silent.

## Audit signs to remove
- Hue gradients, gradient text, coloured glows, coloured shadows, neon borders, glass cards with white inner highlight.
  (Exception from the brief: the hero aurora in paper, rose #E8D6CC and brass #D9C7A3, plus 6 to 8% grain. Nothing else.)
- Headings at weight 700 to 900. Use 400 to 500 (600 rarely). Hierarchy from size.
- Uppercase tracked labels. Sentence case. No negative tracking under 16px.
- Mixed number formats. One format, tabular figures.
- Emoji anywhere. Decorative icons. If an icon is ever needed, one line set, 16 or 18px, 1.5 stroke.
- Arbitrary one-off spacing values like mt-[13px]. Use the 4px scale. Equal things share size. Inner gap smaller than outer gap.
- Uneven padding in sibling cards. Uneven vertical rhythm.
- Pill badges above the headline, three or more buttons, avatar rows, social proof, parallax.
- Every element a full pill. Radius by size, nested radius = outer minus padding, never below 4.
- transition-all, hover:scale, animate-pulse, looping floats (hero aurora excepted), bouncy springs with overshoot, animating width/height/top/left.
- Images with a hard edge that does not sit into the page. Text baked into images (the OG image is exempt).
- Trailing periods on buttons and short labels (brief copy that ends in a full stop, like process steps, stays verbatim).

## Tokens
- Spacing scale (px): 4 8 12 16 20 24 32 40 48 64 80 96 128. Landing sections 80 to 128 desktop, 48 to 64 mobile.
- Radius: tag 4 to 6, input and button 8 to 10, card 12 to 16, sheet 14 to 20 (top corners only for the bottom sheet).
- Buttons: hero 44 to 48 tall, nav 36 (tap target still 44 on touch), side padding 16 to 20.
- Hairlines: the rule token #D8D0C2 at 1px.
- Depth (light): small 0 1px 2px rgba(22,19,16,0.05), floating 0 8px 24px rgba(22,19,16,0.06). Prefer surface steps (paper to paper-deep) plus hairlines.
- Tracking: 0 under 16px, -0.01em at 40px, -0.02em at 56px and up (the brief caps tightening at 1 to 2 percent).
- Hero headline 56 to 72 desktop, 36 to 44 mobile, line-height 1.02 to 1.08. Hero subhead 18 to 20 / 28 to 30, max 36rem.
- Motion: one CSS easing curve cubic-bezier(0.22, 1, 0.36, 1). Hover and press 120 to 180ms. Menus 160 to 220ms. Entrances 300 to 500ms, rise 6 to 12px, stagger 40 to 60ms, at most six items. Press scale 0.97 to 0.98. Springs are critically damped (see DESIGN.md).

## Final checklist
- 4px spacing, equal things equal, aligned columns.
- One tinted neutral ramp, text roles ink and ink-soft, one accent used once or twice per screen.
- No glows, gradients (aurora excepted), emoji, uppercase labels.
- Weights 400 to 600. No negative tracking on small text.
- One primary plus at most one secondary action per view.
- First screen has no dead band. Hero has a true visual (the Bach mark).
- No looping or bouncy motion outside the aurora. Only transform and opacity animate.
- Template check: swap the firm name for another. If the screen still fits, push the Bach specifics harder.
