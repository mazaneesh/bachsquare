# Bach Square Ventures

A four route static site. Vite, React, TypeScript, Tailwind CSS 4. No backend.

## Run locally

```
npm install
npm run dev
```

`npm run build` writes `dist/`. `npm run preview` serves it. `npm run lint` runs the copy lint.

## Deploy

Push to `main`. The workflow in `.github/workflows/pages.yml` lints, builds and publishes to GitHub Pages.

## Change the domain

1. In `site.config.ts`, set `customDomain` to the domain, for example `"bachsquare.xyz"`.
2. In `site.config.ts`, set `basePath` to `"/"`.
3. Point the domain's DNS at GitHub Pages. The build writes the `CNAME` file for you.

## Change the contact email

Set `contactEmail` in `site.config.ts`. While it is empty, the footer shows no correspondence line.

## Add a team member

1. Drop the photo in `public/team/`. Name it after the person, for example `jane-doe.jpg`.
2. Run `npm run team` (sharp is a dev dependency). This writes the prepared images to `public/team/web/` and updates `src/content/team-photos.json`.
3. Add an entry in `src/content/team.ts`. Its `slug` must match the file name without the extension.

The group photo is `public/team/group.jpg` (or any image format the script accepts).

## Fonts

The site ships trimmed font files from src/fonts. If new copy uses a character outside the current set, rerun the subsetter (needs Python with fonttools and brotli).

```bash
python3 scripts/subset-fonts.py
```
