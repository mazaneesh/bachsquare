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

34. The operator sent three photos: a group photo and two portraits. The portraits were matched to the partners in the order they were sent, which is the order of team.ts: the first (grey backdrop) is Aneesh Mazumder, the second (green door) is Krishna Rajagopal. The group photo was used as sent. To swap, rename the two files in public/team/ and rerun npm run team.
35. sharp is now a dev dependency, so npm run team works without a manual install.
36. prepare-team.mjs also keeps the group photo's native width (1536 px) when it falls between the 800 and 1600 px targets. Before this, the group photo was capped at 800 px on wide screens. Portraits are not upscaled: the 800 px square sources give one 480 by 640 crop, which covers 160 px at 3x.
37. The originals in public/team/ are inputs only. scripts/build-404.mjs removes them from dist, the same way as the Bach source image, so only public/team/web/ is deployed.
38. bachsquare.xyz is unregistered, but registering it costs money every year. The operator asked for the domain only if it is free of cost, so customDomain stays empty and the site stays on mazaneesh.github.io/bachsquare.
