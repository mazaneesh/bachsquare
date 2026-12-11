#!/usr/bin/env python3
"""Subset and narrow the variable fonts. Run once after changing copy that adds new characters.

Needs fonttools and brotli (pip install fonttools brotli). Writes src/fonts/*.woff2.
Latin faces keep ASCII, a few accented letters and typographic quotes. Greek faces keep the five letters the site uses (phi, beta, zeta, lambda, tau), capital and lowercase. The site sets them in lowercase.
Weight axes are limited to the weights the design uses, which shrinks the files a good deal. The upright
Source Serif latin face reaches 600 for the wordmark's superscript 2 (qa/identity/usage.md).
The italic is only set small (the hero footnote, Bach titles), so its optical size axis is pinned to 16.
"""
from io import BytesIO
from pathlib import Path
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

root = Path(__file__).resolve().parent.parent
files = root / "node_modules/@fontsource-variable"
out = root / "src/fonts"
out.mkdir(parents=True, exist_ok=True)

# ASCII, no-break space, copyright, the accented vowels and sharp s that German and French names need,
# c cedilla (Selçuk, in an art credit), and curly quotes.
latin = list(range(0x20, 0x7F)) + [0xA0, 0xA9, 0xC4, 0xD6, 0xDC, 0xDF, 0xE4, 0xE7, 0xE9, 0xE8, 0xF6, 0xFC, 0x2018, 0x2019, 0x201C, 0x201D]
greek = [0x0392, 0x0396, 0x039B, 0x03A4, 0x03A6, 0x03B2, 0x03B6, 0x03BB, 0x03C4, 0x03C6]

jobs = [
    ("source-serif-4/files/source-serif-4-latin-opsz-normal.woff2", "source-serif-4-latin-normal.woff2", latin, {"wght": (400, 600)}),
    ("source-serif-4/files/source-serif-4-latin-opsz-italic.woff2", "source-serif-4-latin-italic.woff2", latin, {"wght": 400, "opsz": 16}),
    ("source-serif-4/files/source-serif-4-greek-opsz-normal.woff2", "source-serif-4-greek-normal.woff2", greek, {"wght": (400, 600)}),
    ("inter/files/inter-latin-wght-normal.woff2", "inter-latin-normal.woff2", latin, {"wght": (400, 500)}),
    ("inter/files/inter-greek-wght-normal.woff2", "inter-greek-normal.woff2", greek, {"wght": (400, 500)}),
]

for src, name, chars, limits in jobs:
    font = TTFont(files / src)
    opts = subset.Options()
    opts.hinting = False
    opts.flavor = "woff2"
    opts.layout_features = ["kern", "liga", "calt", "ccmp", "locl", "mark", "mkmk", "tnum", "case", "ss01"] if "inter" in name else ["kern", "liga", "ccmp", "locl", "mark", "mkmk", "tnum", "lnum", "onum", "case"]
    opts.notdef_outline = True
    opts.name_IDs = [1, 2]
    sub = subset.Subsetter(opts)
    sub.populate(unicodes=chars)
    sub.subset(font)
    buf = BytesIO()
    font.save(buf)
    buf.seek(0)
    font = instancer.instantiateVariableFont(TTFont(buf), limits)
    dest = out / name
    font.flavor = "woff2"
    font.save(dest)
    print(f"{name}: {dest.stat().st_size / 1024:.1f} KB")
