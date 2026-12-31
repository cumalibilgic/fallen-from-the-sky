/**
 * Link preview pictures -> public/cards/<slug>.jpg, taken from the fall animation just after the flash.
 * Needs Chrome, a graphics card and `npm run dev` in another terminal. Name slugs to make only those.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "playwright-core";
import { STORIES } from "../src/stories.ts";

/** The catalogue spells this one Sariçiçek. The village is Sarıçiçek. */
const NAMES = { saricicek: "Sarıçiçek" };
const only = process.argv.slice(2);
const out = new URL("../public/cards/", import.meta.url);
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: "chrome", args: ["--ignore-gpu-blocklist"] });

async function card({ id, slug, date }) {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, reducedMotion: "no-preference" });
  await page.goto(`http://localhost:4173/?m=${id}`);
  await page.waitForSelector("body.is-falling");
  await page.addStyleTag({ content: `
    .head, .nav, .legend, .panel, .fall-bar, .label, .tip { display: none !important; }
    .card { position: fixed; left: 56px; top: 44px; z-index: 99; color: #ece9dc; letter-spacing: -0.03em;
      font: 800 76px/1 "Bricolage Grotesque Variable"; }
    .card b { display: block; margin-top: 10px; color: #f08a4b; font-size: 44px; }` });
  await page.evaluate(([name, year]) => {
    const text = document.createElement("div"), b = document.createElement("b");
    text.className = "card";
    b.textContent = year;
    text.append(name ?? document.querySelector(".fall-bar strong").textContent, b);
    document.body.append(text);
  }, [NAMES[slug], date.slice(0, 4)]);

  const shots = [];
  while (await page.locator("body.is-falling").count()) shots.push(await page.screenshot({ type: "jpeg", quality: 84 }));
  const light = await page.evaluate((list) => Promise.all(list.map(async (data) => {
    const picture = await createImageBitmap(await (await fetch(`data:image/jpeg;base64,${data}`)).blob());
    const c = new OffscreenCanvas(60, 32).getContext("2d");
    c.drawImage(picture, 0, 0, 60, 32);
    return c.getImageData(0, 0, 60, 32).data.reduce((a, b) => a + b, 0);
  })), shots.map((s) => s.toString("base64")));
  // A little after the peak the flash no longer hides the land.
  const peak = light.indexOf(Math.max(...light));
  writeFileSync(new URL(`${slug}.jpg`, out), shots[Math.min(peak + 3, shots.length - 1)]);
  console.log(slug);
  await page.close();
}

const queue = STORIES.filter((s) => !only.length || only.includes(s.slug));
await Promise.all(Array.from({ length: 3 }, async () => {
  for (let next = queue.shift(); next; next = queue.shift()) await card(next);
}));
await browser.close();
