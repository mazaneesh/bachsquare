// Keyboard only: both forms, sheets, mobile menu, menu item focus target.
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { ensureServer, essayRoute, gotoRoute, here, launch, newPage, routeName, urlFor } from "./lib.mjs";

const stop = await ensureServer();
const browser = await launch();
const results = [];
const rec = (name, pass, detail = "") => results.push({ name, pass, detail });

const active = (page) =>
  page.evaluate(() => {
    const a = document.activeElement;
    return a ? { tag: a.tagName, type: a.getAttribute("type"), name: a.getAttribute("name"), id: a.id, text: (a.textContent || "").trim().slice(0, 30), multi: a.tagName === "SELECT" } : null;
  });

async function completeForm(page, route, width) {
  await gotoRoute(page, route);
  await page.locator("h1").focus().catch(() => {});
  // start from the page top: focus the first control by tabbing from the h1
  await page.evaluate(() => document.querySelector("main h1")?.setAttribute("tabindex", "-1"));
  await page.evaluate(() => document.querySelector("main h1").focus());
  const fieldNames = await page.$$eval("form .form-control", (els) => els.map((e) => ({ name: e.name, tag: e.tagName, type: e.type })));
  let steps = 0;
  const filled = [];
  for (const f of fieldNames) {
    // tab until focus lands on this field
    let guard = 0;
    while (guard++ < 12) {
      await page.keyboard.press("Tab");
      const a = await active(page);
      if (a && a.name === f.name) break;
    }
    steps += guard;
    const a = await active(page);
    if (!a || a.name !== f.name) {
      rec(`${routeName(route)} ${width}: reach ${f.name}`, false, "not reached by Tab");
      continue;
    }
    if (f.tag === "SELECT") {
      // Type-ahead selects an option on every platform without opening the native popup.
      const label = await page.evaluate((n) => [...document.getElementsByName(n)[0].options].filter((o) => o.value)[1].text, f.name);
      await page.keyboard.type(label);
    } else if (f.tag === "TEXTAREA") {
      await page.keyboard.type("Counterpoint and sandwiches.");
    } else if (f.type === "email") await page.keyboard.type("ada@example.com");
    else if (f.type === "url") await page.keyboard.type("https://example.com");
    else if (f.type === "number") await page.keyboard.type("3");
    else if (f.name === "founderNames") await page.keyboard.type("Ada Lovelace and Grace Hopper");
    else await page.keyboard.type("Counterpoint");
    filled.push(f.name);
  }
  rec(`${routeName(route)} ${width}: every field reached and filled by keyboard`, filled.length === fieldNames.length, `${filled.length}/${fieldNames.length}`);
  await page.keyboard.press("Tab");
  const sub = await active(page);
  rec(`${routeName(route)} ${width}: submit button reached by Tab`, sub?.tag === "BUTTON" && /Submit/.test(sub.text), JSON.stringify(sub));
  await page.keyboard.press("Enter");
  if (process.env.QA_DEBUG) console.log(await page.$$eval("form .form-control", (els) => els.map((e) => `${e.name}=${e.value}|${e.getAttribute("aria-invalid")}`)));
  await page.getByRole("dialog").waitFor({ timeout: 3000 }).catch(() => {});
  await page.waitForTimeout(600);
  const open = await page.getByRole("dialog").count();
  rec(`${routeName(route)} ${width}: sheet opens on Enter`, open === 1);
  const inside = await page.evaluate(() => !!document.activeElement?.closest('[role="dialog"]'));
  rec(`${routeName(route)} ${width}: focus moves into the sheet`, inside);
  // focus trap: tab several times stays inside
  for (let i = 0; i < 4; i++) await page.keyboard.press("Tab");
  const still = await page.evaluate(() => !!document.activeElement?.closest('[role="dialog"]'));
  rec(`${routeName(route)} ${width}: focus trapped in sheet`, still);
  await page.keyboard.press("Escape");
  await page.waitForTimeout(1000);
  rec(`${routeName(route)} ${width}: Escape closes the sheet`, (await page.getByRole("dialog").count()) === 0);
  const back = await active(page);
  rec(`${routeName(route)} ${width}: focus returns to submit button`, back?.tag === "BUTTON" && /Submit/.test(back.text), JSON.stringify(back));
}

for (const width of [390, 1280]) {
  for (const route of ["/apply", "/scouts"]) {
    const page = await newPage(browser, width);
    await completeForm(page, route, width);
    await page.context().close();
  }
}

// invalid submit focuses first invalid field
{
  const page = await newPage(browser, 390);
  await gotoRoute(page, "/apply");
  await page.locator(".submit-bar button").focus();
  await page.keyboard.press("Enter");
  await page.waitForTimeout(900);
  const a = await active(page);
  rec("apply 390: invalid submit focuses first invalid field", a?.name === "companyName", JSON.stringify(a));
  await page.context().close();
}

// Mobile menu
{
  const page = await newPage(browser, 390);
  await gotoRoute(page, "/");
  const btn = page.getByRole("button", { name: "Menu" });
  await btn.focus();
  await page.keyboard.press("Enter");
  await page.getByRole("dialog").waitFor();
  await page.waitForTimeout(600);
  rec("menu 390: Enter opens the menu", true);
  rec("menu 390: aria-expanded true and aria-controls present", (await btn.getAttribute("aria-expanded")) === "true" && !!(await btn.getAttribute("aria-controls")));
  await page.keyboard.press("Escape");
  await page.waitForTimeout(1000);
  rec("menu 390: Escape closes", (await page.getByRole("dialog").count()) === 0);
  rec("menu 390: focus returns to Menu button", (await active(page))?.text === "Menu");
  rec("menu 390: aria-controls absent when closed", (await btn.getAttribute("aria-controls")) === null);
  // choose an item by keyboard
  await page.keyboard.press("Enter");
  await page.getByRole("dialog").waitFor();
  await page.waitForTimeout(600);
  const items = page.getByRole("dialog").getByRole("link", { name: "Programs" });
  await items.focus();
  await page.keyboard.press("Enter");
  await page.waitForTimeout(1800);
  const f = await page.evaluate(() => ({ id: document.activeElement?.id, y: window.scrollY }));
  rec("menu 390: choosing Programs moves focus to #programs", f.id === "programs", JSON.stringify(f));
  rec("menu 390: aria-current location only on matching item", await page.evaluate(() => {
    const c = [...document.querySelectorAll('[aria-current="location"]')].map((e) => e.textContent.trim());
    return c.length > 0 && c.every((t) => t === "Programs");
  }));
  await page.context().close();
}

// Desktop nav tab order reaches Apply, skip link first
{
  const page = await newPage(browser, 1280);
  await gotoRoute(page, "/");
  await page.keyboard.press("Tab");
  rec("home 1280: first Tab stop is the skip link", (await active(page))?.text === "Skip to content");
  const seen = [];
  for (let i = 0; i < 8; i++) {
    await page.keyboard.press("Tab");
    seen.push((await active(page))?.text);
  }
  rec("home 1280: nav items and Apply reachable by Tab", ["Thesis", "Programs", "Team", "Writing", "Portfolio", "Apply"].every((t) => seen.includes(t)), seen.join(", "));
  await page.context().close();
}
// v3 home: the portrait button and its speech bubble, and the questions.
for (const width of [390, 1280]) {
  const page = await newPage(browser, width);
  await gotoRoute(page, "/");
  const btn = page.locator(".hero-portrait");
  // Tab from the skip link until the portrait button has focus.
  let reached = false;
  for (let i = 0; i < 14 && !reached; i++) {
    await page.keyboard.press("Tab");
    reached = await page.evaluate(() => document.activeElement?.classList.contains("hero-portrait") ?? false);
  }
  rec(`home ${width}: portrait button reached by Tab`, reached);
  await page.keyboard.press("Enter");
  await page.waitForTimeout(600);
  const first = await page.evaluate(() => document.querySelector(".bach-bubble")?.textContent?.trim() ?? "");
  rec(`home ${width}: Enter opens the speech bubble`, (await btn.getAttribute("aria-expanded")) === "true" && first.length > 0, first.slice(0, 40));
  rec(`home ${width}: focus stays on the portrait button`, await page.evaluate(() => document.activeElement?.classList.contains("hero-portrait") ?? false));
  await page.keyboard.press("Enter");
  await page.waitForTimeout(400);
  const second = await page.evaluate(() => document.querySelector(".bach-bubble")?.textContent?.trim() ?? "");
  rec(`home ${width}: a second press shows the next remark`, second.length > 0 && second !== first);
  await page.keyboard.press("Escape");
  await page.waitForTimeout(600);
  rec(`home ${width}: Escape closes the bubble`, (await btn.getAttribute("aria-expanded")) === "false");

  // Questions: summary opens with Enter and closes with Space.
  const q = page.locator(".faq-q").first();
  await q.focus();
  await page.keyboard.press("Enter");
  await page.waitForTimeout(300);
  const opened = await page.evaluate(() => document.querySelector(".faq-item").open);
  await page.keyboard.press("Space");
  await page.waitForTimeout(300);
  const closed = await page.evaluate(() => !document.querySelector(".faq-item").open);
  rec(`home ${width}: a question opens with Enter and closes with Space`, opened && closed);
  await page.context().close();
}

// Portfolio route
{
  const page = await newPage(browser, 1280);
  await gotoRoute(page, "/portfolio");
  const seen = [];
  for (let i = 0; i < 10; i++) {
    await page.keyboard.press("Tab");
    seen.push((await active(page))?.text);
  }
  rec("portfolio 1280: CTA reachable by Tab", seen.includes("Apply to φβζ"), seen.join(", "));
  await page.context().close();
}

// Writing. Tab from the top of a page until focus lands on an element matching the test.
async function tabTo(page, test, max = 60) {
  for (let i = 0; i < max; i++) {
    await page.keyboard.press("Tab");
    if (await page.evaluate(test)) return true;
  }
  return false;
}

// The thesis act carries the way in to the essay, and Enter opens it with focus visible on the ground.
for (const width of [390, 1280]) {
  const page = await newPage(browser, width);
  await gotoRoute(page, "/");
  await page.evaluate(() => document.querySelector("#thesis").focus());
  const reached = await tabTo(page, () => !!document.activeElement?.closest(".thesis-more"), 20);
  const ring = await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle !== "none");
  rec(`home ${width}: "Read the thesis in full" reached by Tab with a visible focus ring`, reached && ring);
  await page.keyboard.press("Enter");
  await page.waitForURL((u) => u.pathname.endsWith(essayRoute), { timeout: 5000 }).catch(() => {});
  await page.waitForSelector("h1#post-title", { timeout: 5000 }).catch(() => {});
  rec(`home ${width}: Enter opens the essay`, page.url().endsWith(essayRoute) && (await page.locator("h1#post-title").count()) === 1, page.url());
  await page.context().close();
}

// The Writing index: every card's title is a Tab stop, and Enter opens the post.
for (const width of [390, 1280]) {
  const page = await newPage(browser, width);
  await gotoRoute(page, "/writing");
  const cards = await page.$$eval(".post-card-target", (as) => as.map((a) => a.textContent.trim()));
  const seen = [];
  for (let i = 0; i < 30 && seen.length < cards.length; i++) {
    await page.keyboard.press("Tab");
    const t = await page.evaluate(() => (document.activeElement?.classList.contains("post-card-target") ? document.activeElement.textContent.trim() : null));
    if (t && !seen.includes(t)) seen.push(t);
  }
  rec(`writing ${width}: every card reached by Tab, in order`, seen.join("|") === cards.join("|"), seen.join(", "));
  const ring = await page.evaluate(() => getComputedStyle(document.activeElement.closest(".post-card")).outlineStyle !== "none");
  rec(`writing ${width}: the focused card shows a focus ring`, ring);
  const title = await page.evaluate(() => document.activeElement.textContent.trim());
  await page.keyboard.press("Enter");
  await page.waitForSelector("h1#post-title", { timeout: 5000 }).catch(() => {});
  const h1 = await page.evaluate(() => document.querySelector("h1#post-title")?.textContent.trim());
  rec(`writing ${width}: Enter on a card opens its post`, h1 === title, `${title} -> ${h1}`);
  await page.context().close();
}

// A post: the cards under More writing and the way back to /writing are reachable, and Enter goes back.
for (const width of [390, 1280]) {
  const page = await newPage(browser, width);
  await gotoRoute(page, essayRoute);
  const more = await tabTo(page, () => !!document.activeElement?.closest(".post-more .post-card"));
  rec(`essay ${width}: More writing cards reached by Tab`, more);
  const back = await tabTo(page, () => document.activeElement?.closest(".post-more") && document.activeElement.getAttribute("href")?.endsWith("/writing"), 10);
  rec(`essay ${width}: All writing reached by Tab`, back);
  await page.keyboard.press("Enter");
  await page.waitForSelector(".writing-title", { timeout: 5000 }).catch(() => {});
  rec(`essay ${width}: Enter on All writing returns to the index`, new URL(page.url()).pathname.replace(/\/$/, "").endsWith("/writing"), page.url());
  await page.context().close();
}

// An unknown post shows the quiet not-found state, with the way back.
{
  const page = await newPage(browser, 390);
  await page.goto(urlFor("/writing/no-such-post"));
  await page.waitForSelector("h1", { timeout: 5000 }).catch(() => {});
  const back = await tabTo(page, () => document.activeElement?.closest("main") && document.activeElement.getAttribute("href")?.endsWith("/writing"), 12);
  rec("unknown post 390: not-found state with All writing reached by Tab", (await page.locator("h1").count()) === 1 && back);
  await page.context().close();
}

await browser.close();
stop();
const failed = results.filter((r) => !r.pass);
writeFileSync(join(here, "keyboard.json"), JSON.stringify({ pass: failed.length === 0, total: results.length, failed: failed.length, results }, null, 2));
for (const f of failed) console.log("FAIL", f.name, f.detail);
console.log(`keyboard: ${results.length - failed.length}/${results.length} passed`);
process.exit(failed.length ? 1 : 0);
