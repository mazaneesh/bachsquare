# Spec

Source of truth for intent is docs/BRIEF.md. Orchestrator overrides are in DECISIONS.md. Design tokens and motion values are in DESIGN.md. Design technique rules are in docs/UNSLOP.md.

## Objective

A four route static site for Bach Square Ventures, deployed to GitHub Pages at https://mazaneesh.github.io/bachsquare/. Deadpan, polished, phone first and equal on desktop. No backend, no network calls beyond static assets.

## Stack

Vite 6, React 19, TypeScript strict, Tailwind CSS 4 (via @tailwindcss/vite, tokens in @theme), motion (Framer Motion) with LazyMotion and the m component, React Router 7 in library mode with BrowserRouter and basename from import.meta.env.BASE_URL, @fontsource-variable/source-serif-4 and @fontsource-variable/inter. QA tooling lives in qa/ with its own package.json so CI installs stay lean.

## Routes

| Path | Page | Loading |
|---|---|---|
| / | Home | eager |
| /apply | Phi Beta Jeta application | React.lazy |
| /scouts | Beta Lambda Tau application | React.lazy |
| /portfolio | Coming soon | React.lazy |
| /writing | Writing index (the essay card, then the notes) | React.lazy |
| /writing/:slug | One post from src/content/writing.ts; an unknown slug shows a not found page | React.lazy |
| anything else | redirect to / | |

Every route above except "anything else" is prerendered to static HTML at build time (see Build), so each page has its content before any script runs. GitHub Pages answers an unknown path with 404.html, which has an empty root and renders on the client.

Home sections and anchor ids, in order: hero (#top), thesis (#thesis), programs (#programs), process (#process), team (#team), about the name (#name), then the footer. Nav items Thesis, Programs, Team go to /#thesis, /#programs, /#team. A ScrollToHash helper in the layout scrolls to the hash after navigation (instant under reduced motion) and scrolls to top on a route change without a hash. Section scroll-margin-top equals the nav height.

## Directory layout

```
site.config.ts                 operator values only (exact object from the brief)
index.html                     viewport-fit=cover, meta, preloads injected by a vite plugin
vite.config.ts                 base from site.basePath, html placeholder plugin, CNAME writer
public/bach/                   portrait source, treated hero outputs, vector mark, attribution.txt
public/icons/                  favicon set, web manifest icons
public/team/                   operator photos; public/team/web/ holds prepared variants
public/og.jpg                  1200 by 630
src/main.tsx  src/App.tsx      client entry (hydrates a prerendered page, else renders) and routes
src/entry-server.tsx           prerender entry, StaticRouter plus react-dom/static prerenderToNodeStream
src/content/                   every visible string, plus meta.json and team-photos.json
src/components/                shared and home components
src/components/forms/          form field components
src/pages/                     Home.tsx Apply.tsx Scouts.tsx Portfolio.tsx
src/lib/motion.ts              springs and helpers
src/styles/index.css           tailwind import, @theme tokens, base layer
scripts/lint-copy.mjs          copy lint (section 10 of the brief)
scripts/build-404.mjs          404.html plus per route index.html copies with route meta, then the prerender
scripts/prepare-team.mjs       converts and grades photos in public/team, writes src/content/team-photos.json
qa/                            QA scripts, reports, screenshots
```

## Build

npm run build runs four steps:
1. tsc -b, the type check.
2. vite build, the client bundle in dist/.
3. vite build --ssr src/entry-server.tsx --outDir node_modules/.bsv-ssr, the prerender bundle. vite.config.ts gives SSR builds no public files and no manifest. The bundle sits inside the repo so its imports of react, react-dom and react-router resolve to node_modules.
4. node scripts/build-404.mjs, which writes 404.html (empty root), writes one index.html per route with that route's title, description, canonical URL, Open Graph tags and preloads, and then prerenders each route (home, /apply, /scouts, /portfolio, /writing and every post) into its page. The Writing routes come from dist/.vite/writing-routes.json, which the bsv-writing plugin in vite.config.ts writes.

The prerender renders the same tree as the client (StrictMode, a router with the base path, App) at the URL with a trailing slash, as GitHub Pages redirects to it. prerenderToNodeStream waits for every lazy route, so the markup is complete, and an unlimited progressiveChunkSize keeps every resolved Suspense boundary in place with no inline script. The script fails the build if a page is empty or keeps a pending boundary. The root of each prerendered page carries data-path with its URL, and src/main.tsx hydrates (hydrateRoot) only when that matches the address, so a server that answers one path with another page renders afresh instead of hydrating the wrong markup.

Rules for prerendered code: nothing touches window, document, matchMedia, IntersectionObserver or a canvas during render. Browser state goes in effects, or in useSyncExternalStore with a server snapshot (src/lib/useReducedMotion.ts assumes no motion preference until hydration ends, and useNavLocation in src/lib/current.ts leaves the hash empty until then, because the prerendered HTML cannot know it). Every page head keeps meta name="color-scheme" content="only light", and build-404.mjs adds it if index.html ever drops it.

build-404.mjs always starts from dist/index.html with its root emptied, so running it twice gives the same output (the Pages workflow runs it again after npm run build). It takes --outDir and --ssrDir to build somewhere other than dist/ and node_modules/.bsv-ssr.

## Content contract (src/content)

Components import strings only from src/content. All files export typed constants. Types live in src/content/types.ts.

```ts
// types.ts
export type Action = { label: string; to: string };
export type BenefitRow = { benefit: string; terms: string };
export type Pillar = { title: string; body: string };
export type Program = {
  id: "pbz" | "blt";
  greek: string;            // "φβζ"
  name: string;             // "Phi Beta Jeta"
  body: string;
  benefitsHeading: { benefit: string; terms: string };   // "Benefit", "Terms"
  benefits: BenefitRow[];
  finePrint?: string;
  eligibilityLabel: string; // "Eligibility"
  eligibility: string;
  cta: Action;
};
export type Step = { title: string; body: string };    // "Apply." and "The form takes about twelve minutes."
export type Member = {
  slug: string; name: string; role: string; bachTitle: string;
  bio?: string; funFact?: string; profileUrl?: string; profileLabel?: string;
};
export type FieldType = "text" | "email" | "url" | "number" | "textarea" | "select";
export type Field = {
  name: string; label: string; type: FieldType; required: boolean;
  options?: string[]; maxLength?: number; counter?: boolean; help?: string;
  autoComplete?: string; inputMode?: "text" | "email" | "url" | "numeric";
  enterKeyHint?: "next" | "done";
  rule?: "teamNames";        // rejects a single name
  correct?: string;          // quiz questions only
};
export type FieldGroup = { heading: string; fields: Field[] };
export type FormContent = {
  heading: string; intro: string; groups: FieldGroup[]; submit: string;
  sheet: { heading: string; body: string; button: Action };   // body may contain {n}
};
```

Files and exports
- site.ts: nav (ariaLabel, homeLabel, items, apply, menu, close), hero (headline, circled, footnoteMarker, footnote, subhead, primary, secondary, note, markAlt), about (heading, body), footer (withEmail template "Correspondence to {email}.", shown only when contactEmail is set, copyright, profilesHeading if needed; the no-inbox and legal lines were removed by the operator, DECISIONS.md 73), ui (skipToContent, required, selectPlaceholder, counter template "{n} of {max}", quizIncorrect "Incorrect. Noted.", errors: required, email, url, number, tooLong template, teamNames "Phi Beta Jeta admits teams of two or more.").
- thesis.ts: eyebrow, statement, pillarsIntro, pillars (exactly 4). The Longevity coda was removed in v2.
- programs.ts: heading, programs (2).
- process.ts: heading, steps (4).
- team.ts: heading, members (2), funFactLabel, extraDefaults (role "Partner", bachTitle "Organist"), groupPhotoAlt, portraitAlt template "Portrait of {name}".
- forms.ts: apply (FormContent), scouts (FormContent).
- portfolio.ts: heading, body, cta.
- meta.json: per route title and description, plus siteName. Read by the app (document.title) and by scripts/build-404.mjs.
- team-photos.json: generated by scripts/prepare-team.mjs. Empty object when no photos exist.

## Coding rules that follow from the copy lint

The lint scans all of src/ for the banned word list in whole word, case insensitive form. So code identifiers and class names must avoid those words too. Use NavLink from react-router for every internal route and do not import any other anchor component from it. Name the skip anchor class skip-to-content. Never use any Tailwind class or CSS property that changes letter case or sets small capitals (the lint rejects them).

## Forms

Native inputs, labels above, help under, error under in accent, aria-invalid and aria-describedby, validation on blur and submit, first invalid field focused and scrolled with the 0.5s spring. Quiz selects never block. Confirmation number n = (FNV-1a 32 bit hash of the trimmed, lowercased company name) mod 1128 plus 1. Nothing is stored or sent.

## Identity

Hero mark is the treated Haussmann portrait with SVG glasses baked into the exported rasters (AVIF, WebP, JPEG at 1x and 2x widths). Vector mark (candidate B) serves the favicon set, app icons, and the nav mark at small sizes. See DECISIONS.md for the selection record.

## Success criteria

Every gate in CONSTRAINTS.md passes and the live URL serves every route with HTTP 200.
