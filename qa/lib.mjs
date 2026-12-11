// Shared helpers for the QA scripts. Node ESM.
import { spawn } from "node:child_process";
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

export const here = dirname(fileURLToPath(import.meta.url));
export const root = join(here, "..");
export const ORIGIN = (process.env.QA_ORIGIN ?? "http://localhost:4173").replace(/\/$/, "");
export const BASE = process.env.QA_BASE ?? "/bachsquare/";
export const essayRoute = "/writing/underwriting-to-the-revival";
export const routes = ["/", "/apply", "/scouts", "/portfolio", "/writing", essayRoute];
export const widths = [360, 390, 430, 768, 1280, 1536];
export const routeName = (r) => (r === "/" ? "home" : r.slice(1).replace(/\//g, "-"));
// With the trailing slash, as GitHub Pages redirects to it, so the prerendered route HTML is what loads.
// Without it, vite preview answers with the SPA fallback, which is the home page's HTML.
export const urlFor = (route) => `${ORIGIN}${BASE}${route === "/" ? "" : `${route.slice(1)}/`}`;
export const ensureDir = (d) => mkdirSync(d, { recursive: true });

export function arg(name, fallback) {
  const i = process.argv.indexOf(`--${name}`);
  if (i >= 0 && process.argv[i + 1] && !process.argv[i + 1].startsWith("--")) return process.argv[i + 1];
  const eq = process.argv.find((a) => a.startsWith(`--${name}=`));
  return eq ? eq.slice(name.length + 3) : fallback;
}

async function reachable() {
  try {
    const res = await fetch(`${ORIGIN}${BASE}`);
    return res.ok;
  } catch {
    return false;
  }
}

/** Starts npm run preview when nothing answers on ORIGIN. Returns a stop function. */
export async function ensureServer() {
  if (await reachable()) return () => {};
  if (!ORIGIN.includes("localhost")) throw new Error(`${ORIGIN} is not reachable`);
  const child = spawn("npm", ["run", "preview", "--", "--port", "4173", "--strictPort"], { cwd: root, stdio: "ignore" });
  for (let i = 0; i < 50; i++) {
    if (await reachable()) return () => child.kill();
    await new Promise((r) => setTimeout(r, 200));
  }
  child.kill();
  throw new Error("preview server did not start");
}

export async function launch() {
  return chromium.launch();
}

export async function newPage(browser, width, opts = {}) {
  const context = await browser.newContext({
    viewport: { width, height: opts.height ?? (width < 768 ? 844 : 900) },
    deviceScaleFactor: opts.scale ?? 1,
    reducedMotion: opts.reducedMotion ?? "no-preference",
    hasTouch: width < 768,
    isMobile: false,
  });
  const page = await context.newPage();
  return page;
}

export async function settle(page, ms = 600) {
  await page.waitForLoadState("networkidle");
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(ms);
}

export async function gotoRoute(page, route) {
  await page.goto(urlFor(route));
  await settle(page);
}

const sample = (name, type) => {
  if (type === "email") return "ada@example.com";
  if (type === "url") return "https://example.com";
  if (type === "number") return "3";
  if (name === "founderNames") return "Ada Lovelace and Grace Hopper";
  if (name === "companyName") return "Fugue Labs";
  return "Counterpoint";
};

/** Fills every control with valid values using the mouse and fill. Returns nothing. */
export async function fillForm(page) {
  const controls = await page.$$("form .form-control");
  for (const el of controls) {
    const tag = await el.evaluate((n) => n.tagName.toLowerCase());
    const type = await el.evaluate((n) => n.getAttribute("type") ?? "");
    const name = await el.evaluate((n) => n.getAttribute("name") ?? "");
    if (tag === "select") {
      const value = await el.evaluate((n) => [...n.options].filter((o) => o.value)[1]?.value ?? [...n.options][1]?.value);
      await el.selectOption(value);
    } else if (tag === "textarea") {
      await el.fill("A long answer about counterpoint and sandwiches.");
    } else {
      await el.fill(sample(name, type));
    }
  }
}

export async function openMenu(page) {
  await page.getByRole("button", { name: "Menu" }).click();
  await page.getByRole("dialog").waitFor();
  await page.waitForTimeout(700);
}

export async function openSheet(page) {
  await fillForm(page);
  await page.locator(".submit-bar button[type=submit]").click();
  await page.getByRole("dialog").waitFor();
  await page.waitForTimeout(700);
}

export function median(values) {
  const s = [...values].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
}
