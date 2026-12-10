# Plan

Orchestrator writes the plan, holds the review gate and commits. Subagents never commit. Each phase ends with a fresh-context adversarial review before acceptance.

## Phase 1, in parallel

### T1 scaffold (sonnet)
Owns package.json, configs, index.html, site.config.ts, src/main.tsx, src/App.tsx, src/styles/index.css, src/lib/motion.ts, src/components/Sheet.tsx, src/components/Layout.tsx (with placeholder nav and footer slots), page stubs, scripts/build-404.mjs, scripts/prepare-team.mjs, .github/workflows/pages.yml, README.md.
Acceptance
- npm ci, npm run build pass with TypeScript strict.
- dist/404.html and dist/apply/index.html, dist/scouts/index.html, dist/portfolio/index.html exist with route titles from src/content/meta.json.
- Fonts self hosted, Latin and Greek subsets only, the Latin woff2 for both families preloaded.
- Tokens from DESIGN.md exist as Tailwind theme values.
- Sheet primitive supports bottom and adaptive (bottom below 768px, centred dialog above) presentation, drag to dismiss with projected momentum, focus trap, Escape, scroll lock, reduced motion.
- Workflow runs lint before build and deploys with actions/deploy-pages.

### T2 identity (opus)
Owns public/bach/, public/icons/, public/og.jpg, public/site.webmanifest, .work/identity/ (ignored scratch).
Acceptance
- attribution.txt with Commons metadata.
- Candidate A rasters at two widths in AVIF, WebP, JPEG, glasses aligned, grain light.
- Candidate B vector mark with three concepts explored and the 16px, one colour and reversed tests done.
- Side by side screenshot of both at hero size on paper saved to qa/identity/.
- favicon.svg, favicon.ico, apple-touch-icon, 192, 512 and maskable icons, manifest, OG image.
- Notes for DECISIONS.md written to .work/identity/notes.md.

### T3 copy (opus)
Owns src/content/ (except team-photos.json), scripts/lint-copy.mjs, qa/factcheck.md.
Acceptance
- Every string from the brief present verbatim in the shapes in SPEC.md.
- Lint implements all five rules from section 10 of the brief, with the URL and time exemptions recorded in DECISIONS.md.
- Lint passes on src/ and root markdown.
- Fact check table maps every date and number to appendix B.

## Phase 2, after phase 1 review, in parallel

### T4 components (sonnet)
Owns src/components/ (except Sheet.tsx and forms/), src/pages/Home.tsx, src/pages/Portfolio.tsx, Layout nav and footer.
Acceptance
- Every home section per brief section 6, responsive per DESIGN.md, tables become definition lists under 768px.
- Hero aurora per DESIGN.md with IntersectionObserver pause, reduced motion and saveData static.
- Nav material bar, mobile bottom sheet via Sheet.
- Hero mark is a picture element with AVIF and WebP sources, srcset, sizes, width and height, fetchpriority high.
- Team cards with silhouettes when photos are missing.

### T5 forms (sonnet)
Owns src/pages/Apply.tsx, src/pages/Scouts.tsx, src/components/forms/.
Acceptance
- All fields per brief section 7 from src/content/forms.ts.
- Validation, quiz notes, counter, sticky mobile submit bar, confirmation via Sheet adaptive, deterministic n.
- Zero network requests on submit.

## Phase 3

### T6 qa (sonnet)
Owns qa/ and fixes anywhere in src/ needed to pass the gates in CONSTRAINTS.md. Loops until green.

## Phase 4, orchestrator
Screenshot review, push, Pages enable, live verification, final report.
