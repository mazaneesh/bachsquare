# Constraints

Quality bars. All must pass before ship. Reports go under qa/.

| Gate | Bar | Report |
|---|---|---|
| Lighthouse mobile, every route | Performance 95 or above, Accessibility 100, Best Practices 100, SEO 100 | qa/lighthouse/ |
| axe-core, every route, at 390 and 1280 | zero violations, including with the nav sheet open and a confirmation sheet open | qa/axe.json |
| Copy lint | zero hits | npm run lint output |
| Consistency gate (stand-in for the taste skill script) | at 390 and 1280, sibling cards share padding and height, section gutters are equal on both edges, no element wider than the viewport | qa/consistency.json |
| Design audit (stand-in for impeccable /audit, plus docs/UNSLOP.md checklist) | no high severity findings open | qa/audit.md |
| Playwright screenshots | widths 360, 390, 430, 768, 1280, 1536 times four routes, reviewed for overflow, orphaned headings, broken Greek glyphs, misaligned glasses | qa/screenshots/ |
| JavaScript | under 150 KB gzipped on first load of / | qa/bundle.txt |
| Fonts | subset, self hosted, preloaded, CLS under 0.01 | qa/lighthouse/ |
| Bach facts | every date and number in copy matches appendix B of the brief | qa/factcheck.md |
| Keyboard | every route and both forms completable with keyboard only | qa/keyboard.json |
| Contrast | every colour pair in DESIGN.md at or above 4.5 to 1 for text | qa/contrast.json |

Hard rules
- Copy is verbatim from docs/BRIEF.md sections 6, 7 and appendix C.
- No added sections, taglines, testimonials, stats rows, or other firms' logos.
- No image except the treated Haussmann portrait, images made in this repo, and operator photos from public/team/.
- No network requests other than same-origin static assets. No analytics, cookies or third party scripts.
- Body text at least 17px on mobile. Inputs at least 16px. Tap targets at least 44 by 44.
- No horizontal overflow at any tested width.
