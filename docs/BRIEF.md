# Bach Square Ventures website, build brief (operator's original, kept for agents)

Note from the orchestrator: this file is the operator's brief, copied verbatim for subagents. It is in docs/ so the copy lint (root markdown and src/) does not scan it. Overrides decided by the orchestrator are in DECISIONS.md at the repo root and win over this file where they differ.

1. What this is

A satirical venture firm website that presents as a polished, official, real firm. The satire is deadpan throughout. Nothing on the site winks, explains the joke, or breaks character. Every joke is delivered as firm policy in the voice of a serious Sand Hill Road site.

The firm is Bach Square Ventures, written as Bach² in the wordmark and BSV in short form. The name is the mathematical operation, Bach squared. The firm is in Cambridge, Massachusetts.

Two programs exist.

| Program | Greek | For | Benefits |
|---|---|---|---|
| Phi Beta Zeta | ΦΒΖ | founding teams (the fellowship) | one peanut butter and jelly sandwich and a $1,685 seed check |
| Beta Lambda Tau | ΒΛΤ | scouts | one bacon, lettuce and tomato sandwich per qualifying introduction, and a finder's note |

The site must work equally well on a phone and a desktop. It is hosted free on GitHub Pages from the repo mazaneesh/bachsquare.

2. Operating rules
- No questions to the operator. Decide, record in DECISIONS.md, continue.
- This brief wins over any skill default on palette, typography, copy, structure, and the no-questions rule. Skills win on technique, motion physics, QA method, and file hygiene.
- Work in thin vertical slices. Commit after each slice. Push to GitHub when the first deployable version exists, then after every green QA pass.
- All copy on the site is in section 6 and section 7. Use it verbatim after the humanizer and lint passes. Do not add sections, taglines, testimonials, stats rows, or logos of other companies.
- Never insert stock photography, placeholder avatars from the internet, or any image you did not make or that is not in public/team/. The only outside image is the public domain Haussmann portrait of Bach described in section 5.
- Delegation table: identity (opus) logo, portrait treatment, glasses overlay, wordmark, favicon and icon set, OG image. copy (opus) all site copy, Bach fact check against appendix B, humanizer pass, copy lint. scaffold (sonnet) Vite, React, TypeScript, Tailwind, Framer Motion, routing, fonts, GitHub Actions, Pages config. components (sonnet) nav, hero with animated background, thesis, programs, team, about, footer, portfolio page. forms (sonnet) the two forms, validation, confirmation sheets, no backend. qa (sonnet) Playwright screenshots, axe, Lighthouse, taste finish gate, audits, fix loop.

3. Skills (see DECISIONS.md: third-party skills are not installed; their described techniques are applied by hand. docs/UNSLOP.md is an added design ruleset from the operator.)
- agent-skills: SPEC.md, PLAN.md with acceptance criteria per task, CONSTRAINTS.md with the quality bars in section 11.
- impeccable: PRODUCT.md and DESIGN.md from appendix A. Audit and critique after each page. Before ship, responsive, typeset, quieter, harden, optimize, polish passes.
- taste-skill: classify the page as service. Screen-by-screen plan and equal-edges rule. Do not accept its palette or fonts. Do not let it insert photos.
- logo-design-skill: workflow in section 5.
- react-background-animation-studio: hero background only, aurora plus noise grain, parameters in section 8.
- apple-design: answers to the questions in section 8 applied to sheets, springs, materials, optical sizing, reduced motion.
- humanizer: final pass on every string in src/content/, thesis copy as voice sample. Then the copy lint in section 10.

4. Repo and stack

Repo mazaneesh/bachsquare, public, default branch main.

Stack
- Vite 6, React 19, TypeScript strict
- Tailwind CSS 4
- Framer Motion (package motion)
- React Router 7 with BrowserRouter, basename from config
- @fontsource-variable/source-serif-4 and @fontsource-variable/inter, self hosted, subset to Latin plus Greek
- Playwright, axe-core, Lighthouse CI for QA
- No backend, no analytics, no cookies, no third party scripts

site.config.ts holds every value the operator may change later and nothing else.

```ts
export const site = {
  name: "Bach Square Ventures",
  shortName: "BSV",
  basePath: "/bachsquare/",   // set to "/" when a custom domain is added
  customDomain: "",           // e.g. "bachsquare.xyz"; when set, write public/CNAME
  city: "Cambridge, Massachusetts",
  contactEmail: "",           // empty means the footer shows the no-inbox line
  seedCheck: 1685,
  safeCap: 1128000,
  github: "https://github.com/mazaneesh/bachsquare",
};
```

Routes

| Path | Page |
|---|---|
| / | Home (hero, thesis, programs, process, team, about the name, footer) |
| /apply | Phi Beta Zeta application |
| /scouts | Beta Lambda Tau application |
| /portfolio | Coming soon |

GitHub Pages serves a single page app only with the 404 trick. At build, copy dist/index.html to dist/404.html.

Folder layout

```
public/
  team/            operator drops headshots and the group photo here
  bach/            portrait source, treated outputs, attribution.txt
  icons/           favicon set from the logo skill
src/
  content/         every string on the site lives here, nothing hardcoded in components
  components/
  pages/
  styles/
scripts/
  lint-copy.mjs
  build-404.mjs
.github/workflows/pages.yml
DECISIONS.md
SPEC.md  PLAN.md  CONSTRAINTS.md  PRODUCT.md  DESIGN.md
```

5. Identity

The Bach mark

No photograph of Bach exists. Build two candidates, then pick one.

Candidate A, treated portrait. Download the 1746 Elias Gottlob Haussmann portrait of Bach from Wikimedia Commons through the Commons API (the file is Johann_Sebastian_Bach.jpg, public domain, artist died 1774). Save the attribution in public/bach/attribution.txt. Crop to head and shoulders. Grade it so it looks like a photograph taken in warm indoor light rather than a painting. Keep the full tonal range. Add a light SVG grain. Then add glasses as a separate SVG layer aligned to the eyes. The glasses are thick-rimmed matte black acetate frames of the kind used for camera glasses, rectangular with soft corners, with one small light dot at the outer hinge. No brand marks, no logos, no text on the frames. Align by rendering and screenshotting until the bridge sits on the nose and the temples disappear under the wig. Export at 2x for the hero as AVIF and WebP with a JPEG fallback.

Candidate B, vector illustration. Run the logo-design-skill brief for a flat or line-art portrait of Bach in the same glasses, derived from the portrait's silhouette (wig, jabot, frames). Three concepts, SVG audit, 16 px test, one colour test, reversed test, competitor check against VC marks in its reference library.

Selection rule. Render both at hero size on the cream background and screenshot them. The hero mark is the candidate that looks most like a real modern photograph of a person. That will almost certainly be A. Use B only where A fails the 16 px test, which means favicon, app icons, and the nav mark at small sizes. Record the choice and the screenshots in DECISIONS.md.

Wordmark

"Bach²" set in Source Serif 4 at display optical size, the 2 as a true superscript in the accent colour. The full name "Bach Square Ventures" appears in the nav aria-label, the footer, the page title, and the OG image. The logo skill produces the lockup (mark plus wordmark), the favicon set, a web manifest, and a 1200 by 630 OG image.

Palette

| Token | Hex | Use |
|---|---|---|
| paper | #F4EFE6 | page background |
| paper-deep | #EAE3D6 | cards, table rows, sheet backgrounds |
| ink | #161310 | headlines, body on paper |
| ink-soft | #5B554C | secondary text, Bach titles under names |
| rule | #D8D0C2 | hairlines, borders, table rules |
| accent | #7A2E2B | the superscript 2, focus rings, the one primary button, inline URLs |
| accent-ink | #F4EFE6 | text on accent |

One accent. Nothing else coloured. Contrast of ink on paper is above 12 to 1; ink-soft on paper is above 6 to 1. The qa subagent checks every pair.

Type
- Display and headings, Source Serif 4 Variable with font-optical-sizing: auto. Tighten tracking by 1 to 2 percent above 48 px.
- Body and UI, Inter Variable. Tabular figures for every number and dollar amount.
- Both families cover Greek. Verify Φ Β Ζ Λ Τ render in the display face at 16 px and at 96 px and that the Greek glyphs match the Latin weight. If they do not, swap the display face for EB Garamond and record it.
- Sizes follow a fluid scale with clamp(). Body never below 17 px on mobile. Inputs never below 16 px, so iOS does not zoom.
- No text-transform anywhere. No small caps anywhere. No all caps strings in content. The Greek capitals in program names are single letters and are the one exemption.

Punctuation and copy rules. These apply to every string on the site, every commit message, and every file the operator will read.
- No em-dashes and no en-dashes used as dashes. Use a comma or a full stop. Hyphens inside compound words are fine.
- No middle dots or bullet characters as separators in text. Use line breaks or commas.
- No colons inside running copy. Tables, code, and times are exempt.
- No exclamation marks. No emoji. No ellipses used to trail off.
- Banned words anywhere in copy: stable, claim, defensible, reads, readout, link, arm, batch, leverage, synergy, ecosystem, unlock, empower, seamless, cutting-edge, world-class, best-in-class, thought leader, disrupt, game-changing, robust, holistic, journey, elevate, passionate, innovative. Say "URL" or "address" where you would have said link.
- No antithesis constructions ("not X, it's Y"). No abstractions as agents ("the thesis shows"). No hedging. No rhetorical groups of three. No dramatic one-line closers. Simple sentences. No subordinate clauses added for rhythm.
- The copy never acknowledges that the site is satire, except in the one legal line in the footer.

6. Home page, section by section, with copy

Nav
Left, the mark and "Bach²". Right on desktop, Thesis, Programs, Team, Portfolio, then an "Apply" button in accent. On mobile, the mark and a "Menu" button that opens a bottom sheet with the same items and Apply at the bottom above the safe area. The nav is a translucent material bar (backdrop blur, paper at 72 percent opacity) and content scrolls under it.

Hero
Left on desktop, the Bach mark large. Above the fold on mobile, the mark at reduced size above the headline.
- Headline: Bach died in 1750. The revival came in 1829.
- Subhead: Bach Square Ventures backs founding teams whose work the market has not learned to hear. One seed check, one sandwich, and no fund clock.
- Buttons: Apply to Phi Beta Zeta (primary, accent) / Join Beta Lambda Tau (secondary, outlined)
- Small line under the buttons: ΦΒΖ for founding teams. ΒΛΤ for scouts.

Thesis
Section heading: What we underwrite
Four pillars, each a short heading and one paragraph, laid out as a two by two grid on desktop and a single column on mobile. The first pillar is the headline pillar and may be set slightly larger.

- Rediscovered in 1829 | For most of eighty years after Bach's death his large works went unperformed. Then Mendelssohn conducted the St Matthew Passion in Berlin and the catalogue came back. Venture funds are built to return capital inside ten years. Bach Square has no fund clock. We underwrite to the revival.
- Counterpoint | A fugue has no lead voice. Each line enters on its own and the piece holds because the lines are independent. We back teams of two or more founders who can hold a disagreement and keep playing. We have never funded a soloist.
- Unfashionable forms | By the 1740s the fugue was out of style and Bach kept writing them. The Art of Fugue was unfinished when he died. We fund categories the market has filed as finished, boring, or solved. Every deck containing the word platform is still reviewed, slowly.
- 250 miles to Lübeck | In 1705 Bach walked from Arnstadt to Lübeck, about 250 miles, to hear Buxtehude play. He had four weeks of leave and stayed about three months. Diligence at Bach Square is done in person. If the work is worth hearing, a partner will come to where you are.

Below the grid, one more block set full width in the same heading and paragraph style, separated from the grid by a hairline rule.
- Longevity | Bach died at 65, three months after two operations by a travelling eye surgeon. Bach Square also invests in longevity companies. We would prefer our founders to be rediscovered while they are alive.

Programs
Section heading: Programs
Two cards side by side on desktop, stacked on mobile. Each card has the Greek letters large in the display face, the program name, one paragraph, a benefits table, an eligibility line, and a button.

Card one
- Greek: ΦΒΖ
- Name: Phi Beta Zeta
- Paragraph: Phi Beta Zeta is the Bach Square fellowship for founding teams. Fellows receive a peanut butter and jelly sandwich and a seed check. The fellowship admits teams, never individuals.
- Benefits table (Benefit | Terms):
  - Sandwich | One peanut butter and jelly sandwich, served at the first partner meeting. Crusts at the discretion of the fellow.
  - Seed check | $1,685 on a post-money SAFE with a $1,128,000 cap.
  - Partners | Direct access to both general partners.
  - Catalogue number | Every fellow company receives a BSV catalogue number on admission.
  - Term | Twelve months, renewable at the partners' discretion.
- Fine print under the table: The figures are Bach's birth year and the number of entries in the Bach-Werke-Verzeichnis. They are not negotiated.
- Eligibility: Two or more founders. Pre-seed or seed. Any geography.
- Button: Apply to Phi Beta Zeta

Card two
- Greek: ΒΛΤ
- Name: Beta Lambda Tau
- Paragraph: Beta Lambda Tau is the Bach Square scout program. Scouts introduce founding teams we have not met. Each introduction that reaches a partner meeting earns a sandwich. Each introduction that joins Phi Beta Zeta earns a finder's note.
- Benefits table (Benefit | Terms):
  - Sandwich | One bacon, lettuce and tomato sandwich for each introduction that reaches a partner meeting.
  - Finder's note | Quarter notes are standard. Eighth notes for pre-seed.
  - Standing | Scouts are listed in the firm's chorus and may use the title Scout, Bach Square Ventures.
- Eligibility: Anyone who knows a founding team we have not met.
- Button: Join Beta Lambda Tau

Process
Section heading: How admission works
Four numbered steps in a single row on desktop, a column on mobile.
1. Apply. The form takes about twelve minutes.
2. A partner walks to you. Distance is not a factor.
3. Partner meeting. The sandwich is served at this meeting.
4. Catalogue number assigned. The fellowship begins.

Team
Section heading: General partners
The group photo full width at the top of the section, graded to the palette and grained to match the hero. Below it, the two general partners side by side on desktop and stacked on mobile. Each card has the headshot in a 3 by 4 crop, the name in the display face, "General Partner" in Inter, the Bach title beneath in ink-soft italic, the bio, a fun fact line with the label "Fun fact" in ink-soft, and a LinkedIn URL styled as plain text in accent.
Bios, titles, and fun facts are in appendix C. Use them verbatim.

About the name
A short centred block.
- Heading: Bach, squared
- Body: The name describes an operation. One Bach produced 1,128 catalogued works and the Well-Tempered Clavier. Bach Square is two general partners and a sandwich budget.

Footer
Wordmark. City from config. Nav items. The two LinkedIn URLs. Then
- If contactEmail is empty: Bach Square does not maintain a general inbox. Applications are reviewed through the forms on this site.
- If contactEmail is set: Correspondence to {contactEmail}.
- Legal line, small, ink-soft: Bach Square Ventures is a satirical project. Nothing on this site is an offer of securities, investment advice, or a sandwich.
- Copyright line: © 2026 Bach Square Ventures

7. Other pages, with copy

/apply, Phi Beta Zeta application
- Page heading: Apply to Phi Beta Zeta
- Intro: Applications are reviewed by both general partners in the order received. Teams only.

The form has four groups, each with a heading. Single column. Labels above fields. Help text under fields in ink-soft. Required fields marked with the word required in the label, not an asterisk.

Group 1, The company (Field | Type | Required | Notes)
- Company name | text | yes
- Website | url | no
- One sentence on what the company does | text, 140 max | yes | live counter
- Where the team is based | text | yes | city and country
- Stage | select | yes | Idea, Pre-product, Pre-revenue, Revenue
- What are you building and why now | textarea | yes | 1,500 max
- Traction so far | textarea | no | 800 max
- How much are you raising | select | yes | Under $250k, $250k to $1M, $1M to $3M, Over $3M, We are raising $1,685
- Deck URL | url | no

Group 2, The founders
- Founder names | text | yes | validation rejects a single name with the message "Phi Beta Zeta admits teams of two or more."
- Primary contact email | email | yes
- Primary contact LinkedIn URL | url | no
- How did you hear about Bach Square | select | no | A scout, A fellow, A sandwich, Search, Other

Group 3, The score
- Key signature of the company | select | yes | C major, D minor, B minor, F sharp major, We are atonal
- Tempo marking for your burn rate | select | yes | Largo, Andante, Allegro, Presto
- Which voice entered first | text | yes | help text "The founder who had the idea."
- Parallel fifths in the cap table | select | yes | None, Some, We will fix them before close
- Jelly | select | yes | Grape, Strawberry, Raspberry, We are a jam company
- Crusts | select | yes | On, Off

Group 4, On Bach
Each question is a select. A wrong answer shows an inline note in ink-soft, "Incorrect. Noted." and does not block submission. A right answer shows nothing.
- In what year was Bach born | 1675, 1685, 1695, 1750 | correct 1685
- How many children did Bach have | 2, 7, 13, 20 | correct 20
- How far did Bach walk to hear Buxtehude | 25 miles, 100 miles, 250 miles, He took a coach | correct 250 miles
- What does BWV stand for | Bach Werke Verzeichnis, Bach Wrote Variations, Berlin Wind Voices, Buxtehude Was Vindicated | correct Bach Werke Verzeichnis

Submit button, sticky on mobile above the safe area: Submit application

Confirmation sheet, rises from the bottom on mobile and appears centred on desktop
- Heading: Catalogued.
- Body: Your application has been assigned provisional number BSV {n} and placed in the archive. Applications are reviewed in the order received. The current wait is shorter than eighty years.
- Button: Back to Bach Square
{n} is deterministic, a hash of the company name mapped to 1 through 1128.

/scouts, Beta Lambda Tau application
- Page heading: Join Beta Lambda Tau
- Intro: Scouts introduce founding teams we have not met. One form per introduction.

Group 1, You
- Your name | text | yes
- Your email | email | yes
- Affiliation | text | no
- Your LinkedIn URL | url | no
- How many founders do you know personally | number | yes

Group 2, The introduction
- Company name | text | yes
- Company website | url | no
- Founder names | text | yes
- Founder email | email | yes
- Why this team | textarea, 800 max | yes
- Has the team heard a fugue | select, Yes, No, Unknown | yes

Group 3, The sandwich
- Bacon | select, Largo, Andante, Allegro, Presto | yes
- Bread | select, Sourdough, White, Rye | yes

Submit button: Submit introduction

Confirmation sheet
- Heading: Noted.
- Body: Your introduction has been entered. If it reaches a partner meeting, a sandwich will follow. The bacon will be prepared as specified.
- Button: Back to Bach Square

/portfolio
- Heading: Portfolio
- Body: Coming soon. The catalogue is being compiled. Historically, entries have been published about eighty years after they were written. We intend to be faster.
- Button: Apply to Phi Beta Zeta

Form behaviour, both forms
- No backend. On submit, validate, then show the confirmation sheet. Nothing is posted anywhere, nothing is stored, no network request is made.
- Native inputs with inputMode, autoComplete, and enterKeyHint set correctly. Minimum 16 px input text. 44 by 44 pt minimum tap targets.
- Validation on blur and on submit. Error text under the field in accent. The first invalid field receives focus and scrolls into view with a spring.
- Keyboard and screen reader complete. Every field has a label element. Errors are announced with aria-describedby and aria-invalid.

8. Motion and mobile behaviour

Hero background. Two layers under the hero only.
- Aurora. Three blurred gradient layers in paper, a faint warm rose (#E8D6CC), and a faint brass (#D9C7A3), each at 25 to 35 percent opacity, drift cycle 45 to 60 seconds, transform and opacity only.
- Noise grain on top at 6 to 8 percent opacity.
- Pause the animation when the hero leaves the viewport (IntersectionObserver). Render the static first frame under prefers-reduced-motion and when navigator.connection.saveData is true.
- This is the only ambient motion on the site. Everything else is one hero entrance and one or two moments per page.

Apple-design questions (answered in DESIGN.md): mobile nav bottom sheet with critically damped spring, interruptible, drag to dismiss with projected momentum, translucent material. Confirmation sheet rising on mobile, fade and scale at centre on desktop, same spring. Spring parameters for button press and for scrolling the first invalid field into view. Optical sizing and tracking for Source Serif 4 at 20, 40, 96 px. Safe area handling for the sticky submit bar and bottom sheet on iOS. Reduced motion equivalents for every item.

Mobile rules
- Breakpoints tested at 360, 390, 430, 768, 1280, and 1536 px wide. Nothing overflows horizontally at any of them.
- No hover-only affordances.
- Sticky submit bar on forms with padding-bottom: env(safe-area-inset-bottom).
- Images use srcset and sizes. The hero mark is the LCP element and is preloaded.
- Tables on mobile become stacked definition lists, not horizontally scrolling tables.

9. Deployment
- pages.yml workflow on push to main. Node 22, npm ci, npm run build, node scripts/build-404.mjs, then actions/upload-pages-artifact and actions/deploy-pages.
- After the first push, enable Pages with the workflow source through gh api -X POST repos/mazaneesh/bachsquare/pages -f build_type=workflow. If it already exists, continue.
- Confirm the site answers at https://mazaneesh.github.io/bachsquare/ with a 200 and the right title. Confirm /apply, /scouts, and /portfolio load directly.
- If customDomain is ever set in config, the build writes public/CNAME and basePath must be /. Document this in the README in three lines.

10. Copy lint
scripts/lint-copy.mjs scans src/ and every markdown file at the repo root and fails the build on any of these.
- The characters — – · • … in any string
- text-transform with uppercase or capitalize, and font-variant with small-caps, anywhere in CSS or Tailwind classes
- Any banned word from section 5, case insensitive, matched as a whole word
- A colon inside a string in src/content/ that is not inside a table cell or a time
- An exclamation mark in src/content/
Wire it into npm run lint and into the Pages workflow before build.

11. Quality gates, all must pass before ship
- Lighthouse mobile, every route: Performance 95 or above, Accessibility 100, Best Practices 100, SEO 100
- axe-core, every route: zero violations
- Copy lint: zero hits
- taste consistency gate: pass at 390 and 1280
- audit: no high severity findings open
- Playwright screenshots: six widths times four routes, stored in qa/screenshots/, reviewed for overflow, orphaned headings, broken Greek glyphs, misaligned glasses
- JavaScript: under 150 KB gzipped on first load
- Fonts: subset, self hosted, preloaded, no layout shift
- Bach facts: every date and number in copy matches appendix B
- Keyboard: every route and both forms completable with keyboard only

12. Definition of done
- Repo mazaneesh/bachsquare public, main green, Pages live and verified.
- DECISIONS.md lists every choice made without the operator, including the mark selection with screenshots.
- README.md says how to run locally, how to change the domain, how to change the contact email, and how to add a team member (drop a file in public/team/, add an entry in src/content/team.ts).
- Every gate in section 11 green, with the reports committed under qa/.

Appendix A, impeccable context files

PRODUCT.md
Bach Square Ventures is a satirical seed fund presented as a real one. The site has one job, to convince a visitor for the first thirty seconds that this is a serious firm, and to keep a straight face after that. Audience is founders, students, and people in venture who will share it. Primary action is the Phi Beta Zeta application. Secondary action is the Beta Lambda Tau scout form. The brand voice is deadpan, precise, and unhurried. Success is a visitor completing a form on a phone without friction and a desktop visitor believing the firm exists until the footer.

DESIGN.md
Direction, cream paper and ink. Warm off-white background, near-black type, one serif display face with optical sizing, hairline rules, generous space, one dark red accent used sparingly. Baroque restraint with modern spacing. Interaction and motion follow Apple's fluid interface principles, springs over durations, interruptible transitions, translucent materials for chrome, respect for reduced motion. Palette, type, and tokens are in section 5 of the brief. Spring values are recorded here.

Appendix B, Bach facts the copy relies on
- Born: 21 March 1685, Eisenach
- Died: 28 July 1750, Leipzig, aged 65
- Eye operations: two, in late March and early April 1750, by the travelling English oculist John Taylor; Bach died about three months after the second
- Walk to Lübeck: autumn 1705, from Arnstadt, roughly 250 miles, to hear Dieterich Buxtehude; granted four weeks of leave, stayed about three months
- Revival: Felix Mendelssohn conducted the St Matthew Passion in Berlin on 11 March 1829
- Children: 20 (7 with Maria Barbara Bach, 13 with Anna Magdalena Bach)
- Years in Leipzig: 1723 to 1750
- BWV: Bach-Werke-Verzeichnis, 1,128 entries in the standard numbering
- The Art of Fugue: unfinished at his death
- Well-Tempered Clavier: Book I 1722, Book II around 1742
- Haussmann portrait: Elias Gottlob Haussmann, 1746, public domain
- Bach's title in Weimar: Konzertmeister from 1714
- Bach's title in Köthen: Kapellmeister, 1717 to 1723

Appendix C, team

Files expected in public/team/. Accept jpg, png, heic, or webp. Convert heic. If a file is missing, use a plain ink-soft silhouette on paper-deep and continue; do not stop.

| File | Person |
|---|---|
| aneesh-mazumder.* | Aneesh Mazumder |
| krishna-rajagopal.* | Krishna Rajagopal |
| group.* | the group photo for the top of the team section |

Any additional headshot in the folder becomes a card with the name taken from the filename, the title Partner, the Bach title Organist, no bio.

| | Aneesh Mazumder | Krishna Rajagopal |
|---|---|---|
| Title | General Partner | General Partner |
| Bach title | Kapellmeister | Konzertmeister |
| LinkedIn | https://www.linkedin.com/in/aneesh-mazumder/ | https://www.linkedin.com/in/ksrajagopal |

Aneesh Mazumder bio: Aneesh Mazumder is a General Partner at Bach Square Ventures. He is an A.B. candidate at Harvard College in Neuroscience and Government. He conducts Alzheimer's disease research in the Genetics and Aging Research Unit at Massachusetts General Hospital and works on clinical AI in the MESH Incubator at Mass General Brigham. He co-founded HealthPath Horizons and serves on the board of Paxera Health.

Aneesh Mazumder fun fact: Aneesh is a larper. Kapellmeister is the first title he has held outside a campaign.

Krishna Rajagopal bio: Krishna Rajagopal is a General Partner at Bach Square Ventures. He is an A.B. candidate at Harvard College, Class of 2028, where his work sits at the intersection of embryology, mathematics, and medicine. He is Vice President, Strategy and Growth at the Harvard Aging Initiative, a Harvard College Research Program Fellow, and a co-author of work published in Innovation in Aging. Before Harvard he attended the North Carolina School of Science and Mathematics, and he was a Haydn Academy and Beethoven Academy Fellow at the Smithsonian Institution.

Krishna Rajagopal fun fact: Krishna is a philosophy and music savant. He is the partner who checks the counterpoint.
