#!/usr/bin/env node
// Copy lint for Bach Square Ventures. Section 10 of docs/BRIEF.md.
// Scans src/ (ts, tsx, css, json, html, md) and *.md at the repo root.
// Usage: node scripts/lint-copy.mjs [--root <dir>]
// This file is not scanned, so it may name the characters and words it bans.

import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
let root = resolve(here, "..");
const args = process.argv.slice(2);
for (let i = 0; i < args.length; i++) {
  if (args[i] === "--root" && args[i + 1]) root = resolve(args[++i]);
  else if (args[i].startsWith("--root=")) root = resolve(args[i].slice(7));
}

const SRC_EXT = new Set([".ts", ".tsx", ".css", ".json", ".html", ".md"]);
const SKIP_DIRS = new Set(["node_modules", "dist", ".git"]);

// a. forbidden characters, plus their escapes and HTML entities
const FORBIDDEN = new Map([
  ["—", "em dash"],
  ["–", "en dash"],
  ["·", "middle dot"],
  ["•", "bullet"],
  ["…", "ellipsis"],
]);
const FORBIDDEN_ESCAPES =
  /\\u(?:2014|2013|00[bB]7|2022|2026)|\\u\{(?:2014|2013|[bB]7|2022|2026)\}|&(?:mdash|ndash|middot|bull|hellip|centerdot);|&#(?:8212|8211|183|8226|8230|x2014|x2013|xb7|xB7|x2022|x2026);/g;

// a, the one exemption. A quote's attribution is set as an em dash and the speaker's name
// ("— Ludwig van Beethoven"), at the operator's request. The dash is allowed only as the entire
// text of a span with class quote-dash, written exactly as below, in a .tsx file under
// src/components/. Every other em dash, including one in content, a string or a comment, still fails.
const ATTRIBUTION_DASH = /<span className="quote-dash" aria-hidden="true">\u2014<\/span>/g;
const attributionDashes = (rel, text) => {
  const at = new Set();
  if (!/^src\/components\/.*\.tsx$/.test(rel)) return at;
  for (const m of text.matchAll(ATTRIBUTION_DASH)) at.add(m.index + m[0].indexOf("\u2014"));
  return at;
};

// b. letter case and small capitals (src/ only)
const CASE_PATTERNS = [
  [/text-transform\s*:\s*(?:uppercase|capitalize)\b/gi, "text-transform"],
  [/font-variant[\w-]*\s*:[^;}\n]*small-caps/gi, "font-variant small-caps"],
  [/textTransform\s*:\s*["'`](?:uppercase|capitalize)["'`]/g, "textTransform style"],
  [/fontVariant\w*\s*:\s*["'`][^"'`]*small-caps[^"'`]*["'`]/g, "fontVariant style"],
];
const CASE_CLASS = /^!?(?:[\w-]+:|\[[^\]]*\]:)*!?(?:uppercase|capitalize|small-caps)!?$/;

// c. banned words
const BANNED = [
  "stable", "claim", "defensible", "reads", "readout", "link", "arm", "batch",
  "leverage", "synergy", "ecosystem", "unlock", "empower", "seamless",
  "cutting-edge", "world-class", "best-in-class", "thought leader", "disrupt",
  "game-changing", "robust", "holistic", "journey", "elevate", "passionate",
  "innovative",
];
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const BANNED_RE = new RegExp(
  `(?<![\\p{L}\\p{N}])(?:${BANNED.map((w) => escapeRe(w).replace(/ /g, "\\s+")).join("|")})(?![\\p{L}\\p{N}])`,
  "giu",
);

// d. URL and time exemptions for the colon rule
const URL_RE = /[a-z][a-z0-9+.-]*:\/\/[^\s"'`]*/gi;
const TIME_RE = /(?<!\d)\d{1,2}:\d{2}(?!\d)/g;

function walk(dir, out) {
  let entries;
  try {
    entries = readdirSync(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const e of entries) {
    const p = join(dir, e.name);
    if (e.isDirectory()) {
      if (!SKIP_DIRS.has(e.name)) walk(p, out);
    } else if (e.isFile()) {
      const dot = e.name.lastIndexOf(".");
      if (dot >= 0 && SRC_EXT.has(e.name.slice(dot).toLowerCase())) out.push(p);
    }
  }
}

function collectFiles() {
  const files = [];
  for (const e of readdirSync(root, { withFileTypes: true })) {
    if (e.isFile() && e.name.toLowerCase().endsWith(".md")) files.push(join(root, e.name));
  }
  const src = join(root, "src");
  try {
    if (statSync(src).isDirectory()) walk(src, files);
  } catch {
    // no src folder
  }
  return files.sort();
}

function lineStarts(text) {
  const starts = [0];
  for (let i = 0; i < text.length; i++) if (text.charCodeAt(i) === 10) starts.push(i + 1);
  return starts;
}

function position(starts, offset) {
  let lo = 0;
  let hi = starts.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (starts[mid] <= offset) lo = mid;
    else hi = mid - 1;
  }
  return { line: lo + 1, col: offset - starts[lo] + 1 };
}

// Extracts string literals as { start, value } where value is the raw source
// text between the quotes, so offsets map back to the file. Skips comments.
// Template literal expressions are scanned for nested strings.
function stringLiterals(text, allowComments) {
  const out = [];
  let i = 0;
  const n = text.length;
  const braceStack = []; // for template expressions, counts nested braces

  function readQuoted(q) {
    const start = i + 1;
    i++;
    while (i < n && text[i] !== q) {
      if (text[i] === "\\") i++;
      else if (text[i] === "\n") break;
      i++;
    }
    out.push({ start, value: text.slice(start, i) });
    i++;
  }

  function readTemplate() {
    // i is at the opening backtick or just after a closing brace of an expression
    let start = i + 1;
    i++;
    while (i < n) {
      const c = text[i];
      if (c === "\\") {
        i += 2;
        continue;
      }
      if (c === "`") {
        out.push({ start, value: text.slice(start, i) });
        i++;
        return;
      }
      if (c === "$" && text[i + 1] === "{") {
        out.push({ start, value: text.slice(start, i) });
        i += 2;
        braceStack.push(0);
        scanCode(true);
        // scanCode returns with i at the closing brace of the expression
        start = i + 1;
        i++;
        continue;
      }
      i++;
    }
    out.push({ start, value: text.slice(start, i) });
  }

  function scanCode(inExpr) {
    while (i < n) {
      const c = text[i];
      const d = text[i + 1];
      if (allowComments && c === "/" && d === "/") {
        while (i < n && text[i] !== "\n") i++;
      } else if (allowComments && c === "/" && d === "*") {
        const end = text.indexOf("*/", i + 2);
        i = end < 0 ? n : end + 2;
      } else if (c === '"' || c === "'") {
        readQuoted(c);
      } else if (c === "`") {
        readTemplate();
      } else if (inExpr && c === "{") {
        braceStack[braceStack.length - 1]++;
        i++;
      } else if (inExpr && c === "}") {
        if (braceStack[braceStack.length - 1] === 0) {
          braceStack.pop();
          return;
        }
        braceStack[braceStack.length - 1]--;
        i++;
      } else {
        i++;
      }
    }
  }

  scanCode(false);
  return out;
}

const blank = (m) => " ".repeat(m.length);

const problems = [];
const files = collectFiles();

for (const file of files) {
  const rel = relative(root, file).split(sep).join("/");
  const text = readFileSync(file, "utf8");
  const starts = lineStarts(text);
  const seen = new Set();
  const report = (offset, rule, detail) => {
    const { line, col } = position(starts, offset);
    const key = `${line}:${col}:${rule}`;
    if (seen.has(key)) return;
    seen.add(key);
    problems.push({ rel, line, col, rule, detail });
  };

  const inSrc = rel.startsWith("src/");
  const inContent = rel.startsWith("src/content/") && /\.(ts|json)$/.test(rel);
  const isScript = /\.(ts|tsx)$/.test(rel);

  // a
  const allowedDashes = attributionDashes(rel, text);
  for (let k = 0; k < text.length; k++) {
    const name = FORBIDDEN.get(text[k]);
    if (name && !allowedDashes.has(k)) report(k, "forbidden-character", name);
  }
  for (const m of text.matchAll(FORBIDDEN_ESCAPES)) {
    report(m.index, "forbidden-character", `escaped ${m[0]}`);
  }

  // c
  for (const m of text.matchAll(BANNED_RE)) {
    report(m.index, "banned-word", `"${m[0].replace(/\s+/g, " ")}"`);
  }

  if (!inSrc) continue;

  // b, CSS declarations and style objects anywhere in src/
  for (const [re, detail] of CASE_PATTERNS) {
    for (const m of text.matchAll(re)) report(m.index, "letter-case", detail);
  }
  // b, Tailwind class tokens in @apply
  for (const m of text.matchAll(/@apply\s+([^;}\n]+)/g)) {
    const bodyStart = m.index + m[0].indexOf(m[1]);
    for (const t of m[1].matchAll(/\S+/g)) {
      if (CASE_CLASS.test(t[0])) report(bodyStart + t.index, "letter-case", `class ${t[0]}`);
    }
  }
  // b, Tailwind class tokens in class and className strings
  let literals = null;
  if (isScript || inContent) literals = stringLiterals(text, true);
  if (isScript) {
    for (const s of literals) {
      for (const t of s.value.matchAll(/\S+/g)) {
        if (CASE_CLASS.test(t[0])) report(s.start + t.index, "letter-case", `class ${t[0]}`);
      }
    }
  }
  if (/\.(html|md)$/.test(rel)) {
    for (const m of text.matchAll(/\bclass(?:Name)?\s*=\s*(["'])([^"']*)\1/g)) {
      const bodyStart = m.index + m[0].indexOf(m[2], m[0].indexOf(m[1]));
      for (const t of m[2].matchAll(/\S+/g)) {
        if (CASE_CLASS.test(t[0])) report(bodyStart + t.index, "letter-case", `class ${t[0]}`);
      }
    }
  }

  // d and e
  if (inContent) {
    for (const s of literals) {
      const cleaned = s.value.replace(URL_RE, blank).replace(TIME_RE, blank);
      for (let k = 0; k < cleaned.length; k++) {
        if (cleaned[k] === ":") report(s.start + k, "colon-in-string", "colon in content string");
        else if (cleaned[k] === "!") report(s.start + k, "exclamation-in-string", "exclamation mark in content string");
      }
    }
  }
}

problems.sort((a, b) => a.rel.localeCompare(b.rel) || a.line - b.line || a.col - b.col);
for (const p of problems) {
  console.log(`${p.rel}:${p.line}:${p.col}  ${p.rule}  ${p.detail}`);
}
console.log(`copy lint: ${files.length} files, ${problems.length} problems`);
process.exit(problems.length ? 1 : 0);
