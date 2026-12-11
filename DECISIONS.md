# Decisions

Choices made without the operator, with the reason for each.

## Process and tooling

1. Third-party skills were not installed. taste-skill, impeccable, logo-design-skill, humanizer, apple-design, agent-skills and react-background-animation-studio were absent from this session. Installing them means running unvetted third-party code, and a skill added mid-session would not load until a restart. Each skill's described technique from the brief is applied by hand. SPEC, PLAN and CONSTRAINTS follow the agent-skills shape. DESIGN.md records the apple-design answers. The consistency and audit gates have stand-ins defined in CONSTRAINTS.md.
2. The operator added heydamir/unslop as a design ruleset mid-build. It is summarized in docs/UNSLOP.md and applied by hand. Where it conflicts with the brief (grain and aurora, italic Bach titles, verbatim copy), the brief wins.
3. The brief is kept in docs/BRIEF.md for subagents. It sits outside the repo root so the copy lint, which scans root markdown, does not trip on the banned word list it quotes.
4. The Claude Design canvas was not available. DESIGN.md is the visual reference.
5. The project was started on the external drive /Volumes/ExtremeSSD/bachsquare. The drive disconnected once during setup. Work restarted from scratch with nothing lost.

## Build and deploy

6. Besides dist/404.html, the build writes dist/apply/index.html, dist/scouts/index.html and dist/portfolio/index.html with route titles and descriptions. Direct loads then return HTTP 200, which Lighthouse SEO needs. The 404 copy still covers anything else.
7. Unknown routes redirect to the home page. The brief has no copy for a not found page.
8. Route meta descriptions reuse copy already in the brief. Home uses the hero subhead, /apply and /scouts use their intros, /portfolio uses its body.
9. The site URL is derived at build time. With customDomain set it is the custom domain. Otherwise it is the GitHub Pages address from the owner in site.github plus basePath. site.config.ts gains no new fields.
10. QA tooling (Playwright, axe, Lighthouse) lives in qa/package.json so the Pages workflow installs only what the build needs.
11. Secondary routes are lazy loaded to keep first load JavaScript small.

## Copy

12. The copy lint applies banned words to all of src/, code included. Components use NavLink for routes and avoid banned words in identifiers.
13. The colon rule exempts URLs (the scheme separator) and times. Table cells are not strings in src/content, so no further exemption is needed.
14. Short interface strings the brief does not supply were written in the same voice. These are the skip anchor, the word required, the select placeholder, the character counter, field error messages, the menu close control and image alt text. They are in src/content/site.ts.
15. Copy is used verbatim. The humanizer pass was done by reading against the thesis voice sample. Only the short interface strings in item 14 were open to change. See item 17 for brief copy that was flagged and kept.

17. Brief copy that the copy agent flagged against the brief's own style rules stays verbatim, because the brief says its copy is final. This covers groups of three, the two spellings of the catalogue name, and the acronyms SAFE, BSV and BWV.
18. The partner profile URLs are shown without the scheme, for example linkedin.com/in/aneesh-mazumder. The anchor target is the full https address. The shorter form is still a URL and sits better in a card.
19. The four Bach quiz questions are not required fields. A wrong answer shows the note and never blocks submission, so a blank answer should not block it either.
20. The footer email template uses the placeholder {email}, filled from site.contactEmail.

## Team

16. Superseded by 34. No photos were present in public/team/ at the first build. Partner cards show the ink-soft silhouette on paper-deep. The group photo block is not rendered while group.* is missing, because an empty full-width panel would break the illusion. It appears as soon as the file is dropped in and scripts/prepare-team.mjs is run.

## Identity

21. Source file. The Commons title Johann_Sebastian_Bach.jpg is the 1748 Haussmann replica, so the 1746 original, Johann_Sebastian_Bach_1746.jpg, was used. It is public domain. See public/bach/attribution.txt.
22. Hero mark selection. Both candidates were rendered at hero size on paper (qa/identity/selection.png). Candidate A, the treated portrait, looks far more like a photograph of a person, so it is the hero mark. At 16 px it is an unrecognisable smudge (qa/identity/favicon-16-test.png). So candidate B, the vector mark, is used for the favicon, the app icons, the nav and footer marks and the lockup.
23. Candidate B is concept 2 of three (qa/identity/concepts-contact-sheet.png), a flat silhouette with wig rolls, an open face, ink frames and a jabot. It won on silhouette strength at 32 px. mark-small.svg is redrawn on a 16 px pixel grid for sizes up to 24 px.
24. The glasses are baked into the hero rasters rather than layered at runtime. This keeps the LCP element a single image. The source layer stays in public/bach/glasses.svg. Alignment was checked on zoomed renders (qa/identity/glasses-alignment.png). After one review round the frames gained lens glass, a contact shadow and rim thickness, and sit lower so the eyes are near lens centre.
25. The AVIF and WebP hero files have transparent edges, so the portrait sits on paper and the aurora with no box. The JPEG fallback is flattened onto paper.
26. Honest limit. Up close the wig curls and skin keep painted modelling. At the hero size of 440 px the image holds as a warmly lit studio portrait.
27. The original portrait (4.6 MB) is kept in public/bach/source for provenance and removed from dist at build, so it is never deployed.

## Layout and QA

28. Program cards sit side by side from 1024 px. Between 768 and 1023 px they stack, because two cards with tables are too narrow at that width. The table becomes a definition list below 768 px.
29. Card rows use CSS subgrid, so the tables, eligibility lines and buttons line up across the two program cards. The shorter scout card therefore has open space above its eligibility line.
30. Partner cards show the portrait at 112 px wide on mobile and 160 px from 768 px, beside the name and titles. Full width silhouettes looked like template placeholders.
31. Fonts are subset further than the fontsource files, by scripts/subset-fonts.py (fonttools and brotli). Latin keeps ASCII, the accented letters used in the copy and curly quotes. Greek keeps the five capitals the site uses. Layout features kept include kerning, ligatures and tabular figures. This took the home page from about 90 to 96 on Lighthouse mobile performance. Rerun the script if new copy adds characters outside that set. Text typed into the forms outside the set falls back to the metric matched system font.
32. The taste-skill consistency script and the impeccable audit were not available. They are replaced by qa/consistency.mjs and qa/audit.md, as set in CONSTRAINTS.md.
33. Lighthouse runs three times per route and keeps the median.

## After launch (2026-12-10)

34. The operator sent three photos: a group photo and two portraits. At first the portraits were matched to names by the order they were sent, and that was wrong. The operator corrected it: Aneesh Mazumder is the green-door portrait and Krishna Rajagopal is the grey-backdrop portrait.
35. sharp is now a dev dependency, so npm run team works without a manual install.
36. prepare-team.mjs also keeps the group photo's native width (1536 px) when it falls between the 800 and 1600 px targets. Before this, the group photo was capped at 800 px on wide screens. Portraits are 4:5 crops at 480 and 640 px wide, the largest a 4:5 crop of the 800 px square sources allows without upscaling. The v2 cards show them at up to 540 px.
37. The originals in public/team/ are inputs only. scripts/build-404.mjs removes them from dist, the same way as the Bach source image, so only public/team/web/ is deployed.
38. bachsquare.xyz is unregistered, but registering it costs money every year. The operator asked for the domain only if it is free of cost, so customDomain stays empty and the site stays on mazaneesh.github.io/bachsquare.

## Redesign v2 (operator direction, 2026-12-10)

39. The operator found v1 bland. They asked for a hook at the top, an interactive background and more of the Apple feel, with YC, Sequoia, a16z, Lux and Founders Fund as references. The spec is in DESIGN.md under "Redesign v2". It overrides the brief's rule that the aurora is the only ambient motion, and its hero headline.
40. The hook is a one-sentence promise in the YC and Sequoia pattern. The 1750 and 1829 story moves into a YC-style footnote, so the dates the brand rests on are still on the first screen.
41. The interactive background is a field of plucked strings (three staves of five lines). Strings fit the brand, work with touch, and cost a few KB of canvas code. A WebGL scene would cost the performance gate.
42. The page stays cream paper. The thesis statement is the one dark act. A dark hero would put the cream-backed Bach portrait on black.
43. The thesis is one overarching statement and exactly four pillars, as the operator asked. The Longevity coda is removed.
44. Team members are cards of equal weight. The bios were rewritten to the same length (within 5 percent) and the same four-sentence shape, using only facts already on the site. The visible LinkedIn URL is replaced by an icon button with an accessible name.
45. The fellowship's written name is Phi Beta Jeta. The Greek letters are set in lowercase everywhere (φβζ and βλτ), so the zeta does not read as a Z and the beta does not read as a Latin B. Every apply and join button uses the Greek letters only ("Apply to φβζ", "Join βλτ"). Body copy, card names, form headings and page titles keep the written names. The font subset gained the five lowercase Greek letters.

## v3 (operator direction, 2026-12-10)

46. The staves carry the opening bars of the Prelude from Cello Suite No. 1, BWV 1007. It is one of Bach's most recognisable pieces, it is a single melodic line that is clear on a staff, and it is in bass clef, which suits the low strings metaphor. The pitches are verified against a public-domain edition and recorded in qa/factcheck.md.
47. The pillar images are public-domain historical images from Wikimedia Commons, graded and grained to match the Bach portrait, with attribution in public/pillars/attribution.txt. This widens the brief's image rule, at the operator's request for relevant images, in the same way the Bach portrait already did. No stock photography and no AI imagery.
48. The new sections (figures, timeline, catalogue, voices, questions) adapt patterns from YC, Sequoia and Lux. Every fact is from Bach's documented life or from terms already on the site. The voices are verified historical remarks with sources, and none are invented. No fake testimonials, logos or press mentions.
49. The fact check found that 1,128 is the highest BWV number reached by 2008, not a count of works. The catalogue has grown since. The figures band, the programs fine print and the About line now say it accurately. The $1,128,000 cap keeps its figure.
50. The pillar images are Eduard Magnus's Mendelssohn portrait (1846), Bach's autograph of the A-flat fugue BWV 886, the unfinished last page of the Art of Fugue, and Merian's view of Lübeck (1653). All are public domain. Most Bach manuscript scans on Commons are CC BY-SA, so they were skipped.
51. The voices and the Bach popover quotes are verbatim from public-domain English translations, with sources. Anecdotes are marked "Attributed". Mozart's 1789 remark was dropped because the copy rules ban its exclamation mark, and a quotation's punctuation is never altered.
52. The score is engraved with a G major key signature (one sharp on the F line) after each bass clef, as a printed edition would be, so F sharps carry no accidental of their own. Other accidentals (the C sharps in bars 5 to 7) are drawn against the key and hold to the end of the bar. The key signature is derived from the pitches in score.ts, not hard coded. Common time appears on the first staff only. The bars start at the same x on every staff, about three bars a staff on desktop and one on phones, so phones show bars 1 to 3.
53. Noteheads and beams are ink at 18 percent, a touch above the lines. Behind the hero copy they drop to 7.5 percent, so the headline stays the focus and the small text keeps 4.5 to 1. Where such a note sits exactly on a string line, a band about 1px tall, the two inks add up to 4.2 to 1 against the subhead colour. This is recorded in qa/contrast.json as information, not gated.
54. The program line under the hero buttons is lead size with the Greek in the display serif, and each sentence keeps to one line. The staff credit sits under the footnote in the same style, as visible text, because the canvas is decorative and hidden from assistive tech.
55. The pillar cards stack from 768px when the viewport is at least 660px tall (measured: the deepest card needs 628px at 768px wide). Phones always get a plain list, because a card with its image is taller than a phone screen. qa/consistency.mjs now fails if a stuck card would ever be cut off.
56. The timeline draws as each part crosses a line 60 percent down the viewport. From 1024px wide and 780px tall it sticks beside the statement and runs on the statement's own scroll timeline. Dimmed events use paper at 60 percent (6.4 to 1), so every state passes. Without scroll timelines or under reduced motion it is fully drawn.
57. The catalogue notes and the portrait speech bubble are new copy in the firm's voice, listed in the v3 report. The bubble shows the source line clamped to two lines; the full source is in the page.
58. Short v3 interface strings written without the brief: the portrait button name "Hear from Bach", the timeline heading "Track record" and its stage labels, the figure labels, the catalogue intro and portfolio call to action, the voices heading "References", and the questions intro.
59. Review fixes. From 768px the portrait speech bubble is placed by measurement when it opens. It sits above Bach's head, between the nav capsule and the portrait, with the tail pointing down at the face. When that room is short it may cover the crown of the wig, and failing that it sits below the face. It stays inside the portrait column, so it never covers the eyes or the headline. Phones keep it under the face. The portrait button now carries the portrait description as its accessible description, since its name replaces the image alt. The sticky statement stage needs 640px of height from 1440px wide, because its larger type no longer fits 540px there. The figures count-up starts when the band passes three quarters of the screen, which a short screen can always reach.
60. The operator offered eight philosopher images collected from the web. They are not published as supplied. One carries an artist's watermark (@siddhusharma_), and the rest have unknown rights, some looking like generated stock art. The site uses public-domain images of the same subjects from Wikimedia Commons instead, in the operator's chosen look (marble on black), so a public site carries no copyright risk.
61. One "ink plate" treatment (DESIGN v4) now covers every editorial image, including the v3 pillar images, so nothing looks out of place. The Bach hero and the team photos are excluded.
62. Writing is added at the operator's request: one thesis essay signed by both general partners, and four notes. It is static content in src/content/writing.ts, prerendered per route, with no CMS.
63. The operator asked for the humanizer skill on the text. Its SKILL.md (blader/humanizer v4.0.0, MIT) is instructions only, with no code. It is copied with credit to docs/HUMANIZER.md and used as the editing pass for all copy. The brief's own copy rules win where the two differ, for example on curly quotes. This revises item 1 for the humanizer.
64. The operator asked that taste-skill, apple-design and logo-design be read in depth and reflected in the work. Their Markdown instruction files (Leonxlnx/taste-skill, dickwu/apple-design-skill and kaankiziltug/logo-design-skill, all MIT) are in docs/skills/ with credits. Their scripts are not copied or run. A separate auditor studies each skill in full and checks the site against its gates (qa/audits/*.md). The fixes land after the v4 Writing build, with the brief and the operator's directions deciding conflicts. This revises item 1 for these three skills.
65. Identity pass from the logo-design audit:
    - The hinge gaps in mark.svg are closed (anchors down from 83 to 77).
    - New versions: mark-reversed.svg, mark-tile.svg and lockup-reversed.svg. The reversed mark replaces the CSS invert filter on dark grounds.
    - One superscript rule: the 2 is 0.60 of cap height, its top sits on the ascender line, the gap is 0.08 em, and it is set at opsz 16 and weight 600.
    - mark-small.svg has notches cut into the wig sides.
    - The favicons, app icons and og.jpg are regenerated.
    - qa/identity/usage.md gives the minimum sizes and grounds.
    - The shelf test (qa/identity/shelf-test.png) sets the mark and lockup beside the reference firms, whose names are set as plain text. It passes on distinctiveness, because no reference firm uses a portrait. Their real logos were not used.

## Review fixes and operator changes (2026-12-10, evening)

66. Every route is prerendered to static HTML at build time, not only the home page, so no page is blank without scripts. scripts/build-404.mjs renders each route with the SSR build of src/entry-server.tsx (react-dom/static prerenderToNodeStream, StaticRouter) and src/main.tsx hydrates it. 404.html keeps an empty root and renders on the client. The details are in SPEC.md under Build.
67. The "Prior work by the namesake" catalogue section is removed from the home page at the operator's request, with its content file, its types and its QA checks. Removing a section lowers the keyboard and contrast check counts, which is not a weaker gate.
68. Quotes show no hedging source lines. A quote on the page is the remark in quotation marks and the speaker's name after an em dash, for example the name Ludwig van Beethoven under the Beethoven remark. The portrait speech bubble shows the remark only, with the name as a visually hidden label. Sources and the "Attributed" notes are kept as comments in src/content/quotes.ts and in qa/factcheck.md, and are never rendered. The copy lint still bans the em dash everywhere except as the whole text of a span with class quote-dash in a component, written exactly as scripts/lint-copy.mjs gives it. This revises item 51 for source lines.
69. The About text is replaced by the operator's version, which gives the name two meanings: Bach squared as the Bach story run a second time on purpose, and a square as the place where a town gathers to listen. The heading stays "Bach, squared".
70. The first remark in the portrait speech bubble is a satirical line invented by the firm, at the operator's request: "I have reviewed the terms. One sandwich and no fund clock is more than the Leipzig council ever offered me." It plays on Bach's documented disputes with the Leipzig council over pay, for example his letter to Georg Erdmann of 28 October 1730. It is marked as invented in quotes.ts and in qa/factcheck.md. The other bubble remarks stay verbatim historical quotes. This is a stated exception to item 48's rule that no remark is invented.

71. The pillars are renamed to fund principles at the operator's request (No fund clock, Founding teams only, Categories the market calls finished, Diligence in person). The Bach references become a small eyebrow above each title, and the essay's matching subheads use the new titles. The words "Public domain." and licence tags (CC0 and similar) are removed from every rendered image credit and source line in pillar-images.ts and art.ts. Full licence information stays in public/art/attribution.txt and public/pillars/attribution.txt.
72. The Source Serif Greek face must declare the same weight range as the Latin face (400 to 600). Chrome groups @font-face rules by their descriptors. When the Latin face was widened to 600 for the superscript and the Greek face stayed at 500, Chrome stopped using the Greek face, and φβζ and βλτ fell back to Georgia. qa/glyphs.mjs caught it. Keep the weight ranges identical whenever subset-fonts.py changes.
73. The operator removed three footer lines: the no-inbox line, the legal satire line (the satirical-project disclaimer) and the staff credit naming the Prelude. They are not rendered anywhere else. This overrides the brief's requirement for a visible legal line. The correspondence line still appears if site.config.ts ever sets contactEmail. The score's source stays in the score.ts comment and qa/factcheck.md. The operator also removed the partners' LinkedIn links from the footer; they stay on the team cards.
74. The footer is redesigned as a deliberate close on the 12-column grid: the lockup and the hero subhead on columns 1 to 5, the page links and the two program links ("Apply to φβζ", "Join βλτ") in two labelled columns on 7 to 12, then a hairline and a bottom row with the copyright on the left and the city on the right. Phones stack the lockup, the two columns of pages and programs side by side, then the bottom row. It stays on paper: the thesis act is the page's one dark block (item 42), and the About block above is a quiet, centred paper section that a paper footer closes cleanly with a hairline, where a dark slab would compete with the act. No new copy except the group label "Programs", the nav item's own label.
75. The excerpt ends with Bach's own close instead of stopping on bar 8, at the operator's request: bars 41 and 42 of the Prelude, verbatim from the Mutopia source, after a cut. Bar 41 is the shortest span that makes a clear V7 to I cadence with the final chord. On the staves only the chord is drawn, after a thin double bar on staff 4 (bars 7 and 8 on desktop, bar 4 on phones). A third bar of sixteenths on that staff would set the heads closer than their own width at 1280, and compressing bar 41 alone would make it read as a different rhythm, so the dominant bar sounds behind the cut, and the cut glows while it plays. The last staff's band plays the whole coda with its drawn bars, so a click there also ends on a cadence. The ritardando, breath, roll and fermata are in DESIGN.md under The coda.
76. A line or the whole piece keeps playing when the hero scrolls out of view, at the operator's request, so the music can accompany a read of the page. It was stopped on scroll before. The notes are already scheduled on the audio clock, so nothing new is needed to keep them sounding; the canvas loop still sleeps off screen, and on the way back the playhead jumps to the note sounding now. To stop it, the reader scrolls back and clicks the same clef or staff, or turns sound off. Hover and touch on the staves still need the hero on screen.
