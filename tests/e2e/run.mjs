/** End-to-end checks against the production build, in an installed Chrome. Run `npm run build` first. */
import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { preview } from "vite";

const server = await preview({ preview: { port: 4180, strictPort: false }, logLevel: "error" });
const base = server.resolvedUrls.local[0];
const browser = await chromium.launch({ channel: "chrome", args: ["--enable-unsafe-swiftshader", process.env.SOFTWARE_GL ? "--use-angle=swiftshader" : "--ignore-gpu-blocklist"] });
const desktop = { width: 1280, height: 760 }, phone = { width: 390, height: 844 };

async function visit(query, { size = desktop, motion = "reduce", ...options } = {}) {
  const context = await browser.newContext({ viewport: size, reducedMotion: motion, locale: "en-GB", hasTouch: size === phone, isMobile: size === phone, ...options });
  const page = await context.newPage();
  const problems = [], foreign = [];
  page.on("pageerror", (e) => problems.push(e.message));
  page.on("console", (m) => m.type() === "error" && problems.push(m.text()));
  page.on("request", (r) => /^https?:/.test(r.url()) && !r.url().startsWith(base) && foreign.push(r.url()));
  await page.goto(base + query);
  await page.waitForSelector("body.is-ready");
  return { page, context, done: async () => {
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    assert.ok(overflow <= 0, `page scrolls sideways by ${overflow}px`);
    assert.deepEqual(problems, [], "console is clean");
    assert.deepEqual(foreign, [], "nothing is requested from other hosts");
    await context.close();
  } };
}
/** Clicks at once. A normal click waits for steady frames, which can outlast a fall on a machine without a GPU. */
const clickNow = (page, selector) => page.locator(selector).evaluate((el) => el.click());
const heading = async (page) => {
  const title = page.locator("main h1");
  await title.waitFor({ timeout: 15000 });
  return title.innerText();
};

const tests = {
  async "opens in English and remembers Turkish"() {
    const { page, done } = await visit("");
    assert.match(await heading(page), /Fallen from/);
    await page.click(".lang[lang=tr]");
    assert.match(await heading(page), /Gökten Düşenler/);
    await page.goto(base);
    await page.waitForSelector("body.is-ready");
    assert.match(await heading(page), /Gökten Düşenler/);
    assert.equal(await page.evaluate(() => document.documentElement.lang), "tr");
    await done();
  },
  async "opens a shared link and goes back"() {
    const { page, done } = await visit("?m=10039&lang=tr");
    assert.equal(await heading(page), "Zincire vurulan taş");
    await page.click(".close");
    assert.ok(!page.url().includes("m="));
    await page.goBack();
    await page.waitForFunction(() => document.querySelector("main h1")?.textContent === "Zincire vurulan taş");
    await done();
  },
  async "gives a shared story its own preview and opens it"() {
    const { page, context, done } = await visit("?m=18782&lang=tr", { permissions: ["clipboard-read", "clipboard-write"] });
    await page.click("text=Bağlantıyı kopyala");
    await page.waitForSelector("text=Bağlantı kopyalandı");
    const link = await page.evaluate(() => navigator.clipboard.readText());
    assert.equal(link, `${base}story/peekskill/tr/`);
    const html = await (await context.request.get(link)).text();
    assert.match(html, /og:title" content="300 dolarlık arabanın şansı"/);
    const picture = html.match(/og:image" content="[^"]*\/(cards\/[^"]+)"/)[1];
    assert.match((await context.request.get(base + picture)).headers()["content-type"], /image\/jpeg/);
    await page.goto(link);
    await page.waitForSelector("body.is-ready");
    assert.equal(await heading(page), "300 dolarlık arabanın şansı");
    await done();
  },
  async "ignores a link to a meteorite that does not exist"() {
    const { page, done } = await visit("?m=99999999");
    assert.match(await heading(page), /Fallen from/);
    await done();
  },
  async "plays a fall that can be skipped"() {
    const { page, done } = await visit("?m=900001", { motion: "no-preference" });
    await page.waitForSelector("body.is-falling");
    assert.match(await page.locator(".fall-bar").innerText(), /direction shown/);
    await page.keyboard.press("Escape");
    await page.waitForSelector(".record__title");
    assert.equal(await page.locator("body.is-falling").count(), 0);
    await done();
  },
  async "skips the animation when motion is reduced, but plays it on request"() {
    const { page, done } = await visit("?m=23773");
    assert.equal(await page.locator("body.is-falling").count(), 0);
    await page.click(".button--main");
    await page.waitForSelector("body.is-falling");
    await page.click(".fall-bar .button");
    await page.waitForSelector("body:not(.is-falling)");
    await done();
  },
  async "leaves cleanly in the middle of a fall"() {
    const { page, done } = await visit("", { motion: "no-preference" });
    await page.click(".stories li:nth-child(1) button");
    await page.waitForSelector("body.is-falling");
    await clickNow(page, ".brand");
    assert.equal(await page.locator("body.is-falling").count(), 0);
    assert.match(await heading(page), /Fallen from/);
    assert.ok(await page.locator(".fall-bar").isHidden());
    // Straight into another fall: the first one must not end the second.
    await clickNow(page, ".stories li:nth-child(2) button");
    await page.waitForTimeout(700);
    assert.equal(await page.locator("body.is-falling").count(), 1);
    assert.match(await page.locator(".fall-bar").innerText(), /Peekskill/);
    await page.goBack();
    await page.waitForSelector("body:not(.is-falling)", { timeout: 3000 });
    assert.match(await heading(page), /Fallen from/);
    await done();
  },
  async "finds the nearest fall by city with the keyboard"() {
    const { page, done } = await visit("?lang=tr");
    await page.click(".nav__item:nth-child(2)");
    await page.fill("#city", "bingol");
    await page.keyboard.press("Enter");
    assert.match(await page.locator(".nearest").first().innerText(), /Sariçiçek/);
    await done();
  },
  async "uses the device location without sending it anywhere"() {
    const { page, done } = await visit("", { permissions: ["geolocation"], geolocation: { latitude: 41.28, longitude: -73.92 } });
    await page.click(".nav__item:nth-child(2)");
    await page.click("text=Use my location");
    await page.waitForSelector(".nearest");
    assert.match(await page.locator(".nearest").first().innerText(), /Peekskill/);
    await done();
  },
  async "answers birth years with, without and beyond the list"() {
    const { page, done } = await visit("");
    await page.click(".nav__item:nth-child(3)");
    const ask = async (y) => { await page.fill("#year", y); await page.keyboard.press("Enter"); return page.locator(".result").innerText(); };
    assert.match(await ask("1954"), /Sylacauga/);
    assert.match(await ask("2005"), /No witnessed fall[\s\S]*2004[\s\S]*2006/);
    assert.match(await ask("2018"), /Hamburg[\s\S]*could not confirm where they fell: .*Ozerki/);
    await page.selectOption("#day", "15");
    await page.selectOption("#month", "2");
    assert.match(await ask("1990"), /Fell on 15 February[\s\S]*Chelyabinsk/);
    assert.match(await ask("12"), /between 1800/);
    await done();
  },
  async "plays the falls through time"() {
    const { page, done } = await visit("?view=time");
    const year = () => page.locator(".time__year").innerText();
    assert.equal(await year(), "2026", "waits at the end when motion is reduced");
    await page.click(".time__play");
    assert.equal(await year(), "861");
    await page.waitForFunction(() => Number(document.querySelector(".time__year")?.textContent) > 1000);
    await clickNow(page, ".time__play");
    const stopped = await year();
    await page.waitForTimeout(600);
    assert.equal(await year(), stopped, "pause holds the year");
    await page.focus(".time__slider");
    await page.keyboard.press("End");
    assert.equal(await year(), "2026");
    await page.click(".time__name >> nth=0");
    await page.waitForSelector(".record__title");
    assert.equal(await page.locator(".time").count(), 0);
    await page.goBack();
    await page.waitForSelector(".time");
    await page.keyboard.press("Escape");
    assert.match(await heading(page), /Fallen from/);
    await done();
  },
  async "searches by name and shows the 3D stone"() {
    const { page, done } = await visit("");
    await page.click(".nav__item:nth-child(4)");
    await page.fill("#name", "allende");
    await page.click(".rows .row");
    assert.equal(await heading(page), "Allende");
    await page.locator(".stone").scrollIntoViewIfNeeded();
    await page.waitForFunction(() => /LON 94102,37/.test(document.querySelector(".stone__caption")?.textContent ?? ""));
    await done();
  },
  async "works on a phone"() {
    const { page, done } = await visit("?m=57165&lang=tr", { size: phone });
    assert.equal(await heading(page), "Önce ışık, sonra camlar");
    for (let i = 1; i <= 5; i++) await page.click(`.nav__item:nth-child(${i})`);
    await page.click(".legend summary");
    await page.click(".legend .segment:nth-child(2)");
    assert.equal(await page.locator(".segment[aria-pressed=true]").innerText(), "Düşerken görülen");
    await done();
  },
};

// Independent pages, a few at a time so software rendering is not starved.
// SHARD=1/3 runs every third test, so CI can spread them over several machines.
const [shard, shards] = (process.env.SHARD ?? "1/1").split("/").map(Number);
const queue = Object.entries(tests).filter((_, i) => i % shards === shard - 1);
assert.ok(queue.length > 0, "shard has tests");
let failed = 0;
await Promise.all(Array.from({ length: process.env.CI ? 2 : 4 }, async () => {
  for (let next = queue.shift(); next; next = queue.shift()) {
    const [name, test] = next;
    try { await test(); console.log(`ok    ${name}`); }
    catch (error) { failed++; console.error(`FAIL  ${name}\n      ${error.message.split("\n").slice(0, 6).join("\n      ")}`); }
  }
}));
await browser.close();
await new Promise((resolve) => server.httpServer.close(resolve));
console.log(failed ? `${failed} failed` : "all passed");
process.exit(failed ? 1 : 0);
