# Bach Square Ventures: identity usage sheet

One page for anyone placing the mark. The files are in public/bach/ and public/icons/. The tests behind every number are in qa/audits/logo/after-*.png, and the competitor shelf test is qa/identity/shelf-test.png.

## The parts

| File | What it is | Use it for |
|---|---|---|
| bach/mark.svg | The bust in ink (`currentColor`, default #161310) | Paper and other light grounds, 28 px and up |
| bach/mark-reversed.svg | The same silhouette in paper. Face and lenses stay light. The frames, a 2 unit channel round the face and the jabot are cut through to the ground | Ink and other dark grounds, 28 px and up. Swaps in place for mark.svg (same outer silhouette) |
| bach/mark-tile.svg | mark.svg at 80 percent on a paper rounded tile (radius 22 percent) | Photographs, patterns and any ground that is light in one place and dark in another, 32 px and up |
| bach/mark-small.svg | The 16 px cut, drawn on the pixel grid: two curls per side, 3 by 2 px lenses | 16 to 24 px only. Never above 32 px |
| bach/lockup.svg | Mark plus outlined "Bach" and the accent superscript 2 | Paper and light grounds, 24 px tall and up |
| bach/lockup-reversed.svg | Reversed mark, paper "Bach", the 2 in #E0A196 | Ink and dark grounds, 24 px tall and up |
| icons/favicon.svg, favicon.ico | mark-small on the paper tile. The ICO holds 16 and 32 (same drawing as the SVG) and 48 (full mark) | Browser tabs and bookmarks |
| icons/icon-192.png, icon-512.png, apple-touch-icon.png | Full mark on paper, shoulders on the bottom edge | Home screen and app icons |
| icons/icon-maskable-512.png | Full mark centred for platform masks, coat run to the bottom edge | Android adaptive icons only |
| og.jpg | Hero portrait plus the wordmark under the superscript rule | Link previews only |

## Clear space

Keep clear on every side a space equal to the wig wall: 9 units of the mark's 64 unit height, about one seventh of the mark's height. For the lockup use the same 9 units, measured at the lockup's height (64 units). Nothing, including other type, image edges and container edges, enters that space. The tile already carries its own margin, so it needs only half that (4.5 units of 64) to the next element.

## Minimum sizes

From the size ladders (after-01-size-ladder.png, after-01b-lockup-ladder.png) and the 1-bit print test at 300 dpi (after-06-mono-print.png).

| Version | Screen minimum | Print minimum (height) | What fails below it |
|---|---|---|---|
| mark.svg | 28 px | 6 mm | Lens holes go grey and the glasses read as one bar (24 px and down) |
| mark-reversed.svg | 28 px | 6 mm tested in 1-bit. Use 10 mm on press, since reversed ink spreads into the channel | The face channel turns into a grey haze (24 px and down) |
| mark-tile.svg | 32 px | not tested in print. 8 mm suggested (the bust inside is then 6.4 mm) | The bust inside the tile is under 26 px. Use favicon.svg instead |
| mark-small.svg, favicon.svg | 16 px (designed for 16 to 24 px) | not for print | Above 32 px the pixel drawing looks crude. Switch to mark.svg |
| lockup.svg, lockup-reversed.svg | 24 px tall (cap height 11.5 px, the 2 at 6.9 px) | 6 mm tall | At 20 px the 2 is under 6 px, at 16 px it is a smudge. Use the mark alone |

## Which version on which ground

| Ground | Mark | Lockup | Notes |
|---|---|---|---|
| Paper #F4EFE6, paper-deep #EAE3D6, white | mark.svg | lockup.svg | The default. The 2 in accent #7A2E2B (8.1 to 1 on paper) |
| Ink #161310 or black | mark-reversed.svg | lockup-reversed.svg | The 2 in #E0A196 (8.6 to 1 on ink). Never use a CSS invert or filter |
| Accent #7A2E2B | mark-reversed.svg | lockup-reversed.svg, sparingly | Ink on accent is only 2.0 to 1, so never use mark.svg here. The 2 in #E0A196 is 4.3 to 1 |
| Photo, uniformly dark area | mark-reversed.svg | lockup-reversed.svg | Checked on the Mendelssohn portrait (after-09-photo-grounds.png) |
| Photo, light or mixed area, patterns | mark-tile.svg | Do not place the lockup on a photo. Put it on a paper band | The tile is the only version that held on every pillar image |
| Browser chrome, light or dark | favicon.svg / favicon.ico | n/a | The paper tile carries the mark on dark tabs (after-07-favicon-tab.png) |

Colours are only ink #161310, paper #F4EFE6 and the accent pair #7A2E2B (light grounds) and #E0A196 (dark grounds). The accent belongs to the 2. Never colour the mark itself in the accent.

## The superscript rule

One rule for every Bach² (lockup.svg, lockup-reversed.svg, og.jpg and the live nav and footer wordmark):

- The figure 2 is set in Source Serif 4 at optical size 16 and weight 600, so its strokes match the stems of "Bach" (the base word is weight 500).
- Its height is 0.60 of the cap height of "Bach" (the B). In lockup.svg that is 18.41 of 30.68 units.
- Its top sits on the ascender line, the top of the h. Not above it.
- The gap from the outer edge of the h's right stem to the left edge of the 2 is 0.08 em of the base word. In lockup.svg that is 3.68 units (the base word is 46 units).
- Colour: #7A2E2B on light grounds, #E0A196 on dark grounds. Never ink, never paper.
- In files the 2 is outlined, never live text. On the web it is live text with the CSS in qa/audits/logo-css-patch.md, which was measured in Chromium to match the lockup.

after-10-lockup-superscript.png shows the guides.

## Do not

- Invert, filter, outline, shadow, rotate, stretch or recolour any version.
- Rebuild the lockup from parts, change the gap between mark and word, or move the 2.
- Use mark-small.svg above 32 px, or mark.svg below 28 px.
- Put the plain mark on a photo without checking the ground. When in doubt, use the tile.
