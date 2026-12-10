# Design audit

Checked against docs/UNSLOP.md final checklist and the brief, on the build served by npm run preview. Evidence is in qa/screenshots, qa/consistency.json, qa/axe.json and qa/lighthouse/summary.json.

## Result

No high severity findings open.

## Fixed in this pass

| Severity | Finding | Fix |
|---|---|---|
| High | Wordmark anchor failed axe label-content-name-mismatch | aria-label removed, visible text aria-hidden, sr-only home label |
| High | CLS 0.18 on direct load of /portfolio | Section reserves the same min height as the Suspense fallback. CLS is 0 on all routes at 390 and 1280 |
| High | Sticky submit bar covered focused fields on phones | scroll-padding-bottom of 96px plus safe area while the bar exists |
| High | Silhouette panels read as placeholders (520 by 693) | Portrait capped at 112px (mobile) and 160px (md up), beside name and title, same for photos |
| Medium | Form column not aligned with the nav container | FormPage uses page-container, left edge matches the wordmark |
| Medium | aria-current location on every hash item | Set only when the URL hash matches |
| Medium | tabular-nums on whole table and list | Figures only, via the Figures component |
| Medium | Focus returned to Menu after choosing a section | Target section takes focus after the scroll |
| Low | Shipped CSS held utilities from docs and scripts | Tailwind source restricted to src. No text-transform in dist CSS |
| Low | Process grid | md 2 columns, lg 4 |
| Low | Legends were not headings, aria-controls always set, footer Team target narrow | h2 inside legends, aria-controls only while open, min 44px targets |
| Low | Hero sizes mismatched, blend mode and mask on the portrait | sizes mirrors .hero-figure at every breakpoint (verified at 7 widths), blend and mask removed |
| Low | Program card internals uneven | Subgrid at lg aligns body, table, fine print, eligibility and button rows |

## Performance work worth knowing

The fonts were the bottleneck for FCP and LCP on a throttled phone. scripts/subset-fonts.py now narrows the variable fonts to weights 400 to 500 and to the characters the site uses (plus a few accented letters). Serif latin went from 122 KB to 43 KB, Inter from 48 KB to 16 KB, Greek files to under 4 KB. Home Lighthouse performance moved from 84 to 96.

## Remaining findings

| Severity | Finding | Note |
|---|---|---|
| Low | Home performance is 96, a thin margin over the 95 gate | LCP 2.6 s is bound by the 90 KB gzip main chunk (React, router). Further gains need pre-rendering |
| Low | Thesis lead pillar heading is larger than its siblings, so the first two headings do not share a baseline | Intentional hierarchy from the earlier design pass |
| Low | Card text lengths differ, so the two partner cards end at different heights | Content driven. Padding and top alignment match |
| Info | Missing characters in future copy fall back to Georgia or Arial | Re-run scripts/subset-fonts.py after adding characters |
| Info | No partner photos in public/team, so silhouettes show | Intentional, see DECISIONS.md item 16 |

## Checklist against docs/UNSLOP.md

- 4px spacing, equal siblings: pass (consistency gate, 93 of 93)
- One accent, one primary plus at most one secondary per view: pass
- No gradients outside the aurora, no glows, no emoji, no case transforms: pass
- Weights 400 to 500, no negative tracking on small text: pass
- First screen has no dead band, hero has a true visual, secondary button above the fold at 360 by 740: pass
- Motion limited to transform and opacity, no bouncy springs: pass
- Portrait sits on the aurora with no hard edge: pass (AVIF and WebP transparent edges, blend and mask removed)
