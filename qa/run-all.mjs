// Runs every QA script, then prints the gate table. Needs a build in dist/. Starts the preview server when none is running.
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { here, root } from "./lib.mjs";

const run = (cmd, args, cwd = here) => spawnSync(cmd, args, { cwd, encoding: "utf8" });
const rows = [];
const read = (f) => JSON.parse(readFileSync(join(here, f), "utf8"));

const lint = run("npm", ["run", "lint", "--silent"], root);
rows.push(["Copy lint", lint.status === 0, (lint.stdout.trim().split("\n").pop() ?? "").trim()]);

for (const [name, script] of [
  ["Screenshots", "screenshots.mjs"],
  ["axe", "axe.mjs"],
  ["Consistency", "consistency.mjs"],
  ["Keyboard", "keyboard.mjs"],
  ["CLS", "cls.mjs"],
  ["Contrast", "contrast.mjs"],
  ["Bundle", "bundle.mjs"],
  ["Glyphs", "glyphs.mjs"],
  ["A11y states", "a11y-states.mjs"],
  ["Sheet frames", "sheet-frames.mjs"],
  ["Sound", "sound.mjs"],
]) {
  const r = run("node", [script]);
  const last = (r.stdout.trim().split("\n").pop() ?? "").trim() || r.stderr.trim().split("\n").pop();
  rows.push([name, r.status === 0, last]);
}

const lh = run("node", ["lighthouse.mjs", ...process.argv.slice(2)]);
const summaryFile = join(here, "lighthouse/summary.json");
let lhDetail = lh.stdout.trim().split("\n").filter((l) => /perf \d+/.test(l)).join("\n   ");
rows.push(["Lighthouse mobile", lh.status === 0, "\n   " + lhDetail]);

console.log("\nGate table");
for (const [name, ok, detail] of rows) console.log(`${ok ? "PASS" : "FAIL"}  ${name.padEnd(18)} ${detail}`);
const failed = rows.filter((r) => !r[1]);
console.log(failed.length ? `\n${failed.length} gate(s) failing` : "\nAll gates pass");
if (existsSync(summaryFile)) {
  const s = read("lighthouse/summary.json");
  const notes = Object.entries(s.routes).flatMap(([r, v]) => v.failingAudits.filter((f) => f.localHttpOnly).map((f) => `${r}: ${f.id}`));
  if (notes.length) console.log("Audits failing only because of local http:", notes.join(", "));
}
process.exit(failed.length ? 1 : 0);
