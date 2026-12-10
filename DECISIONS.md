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

16. No photos were present in public/team/ at build time. Partner cards show the ink-soft silhouette on paper-deep. The group photo block is not rendered while group.* is missing, because an empty full-width panel would break the illusion. It appears as soon as the file is dropped in and scripts/prepare-team.mjs is run.

## Identity

(Mark selection and screenshots are added after the identity phase.)
