/**
 * German Wikipedia "Liste der Meteoritenfälle" -> data/falls.json
 *
 * The list repeats every observed fall in the Meteoritical Bulletin, with the exact day and the
 * catalogue number, and is kept up to date. It gives us the day of each fall and the falls after 2013.
 * It has no coordinates, so those of new falls come from the linked article: the meteorite's own
 * article if it has one, otherwise the town. Needs the network; the result is committed.
 */
import { readFileSync, writeFileSync } from "node:fs";

const root = new URL("../", import.meta.url);
const TITLE = "Liste der Meteoritenfälle";
const headers = { "User-Agent": "fallen-from-the-sky-data-build/1.0" };
const api = async (params) => {
  const url = `https://de.wikipedia.org/w/api.php?${new URLSearchParams({ format: "json", formatversion: "2", ...params })}`;
  const res = await fetch(url, { headers });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return res.json();
};

const page = (await api({ action: "query", prop: "revisions", rvprop: "ids|timestamp|content", rvslots: "main", titles: TITLE })).query.pages[0].revisions[0];
const plain = (s) => s.replace(/<ref[^>]*\/>|<ref[\s\S]*?<\/ref>/g, "").replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, "$1").replace(/'''?/g, "").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
const links = (s) => [...s.replace(/<ref[\s\S]*?<\/ref>/g, "").matchAll(/\[\[([^\]|#]+)[^\]]*\]\]/g)].map((m) => m[1]);
/** Cell attributes such as data-sort-value="472" come before a single pipe. */
const cell = (s) => {
  const m = /^\s*((?:[\w-]+="[^"]*"\s*)+)\|/.exec(s);
  return { sort: m && /data-sort-value="([^"]*)"/.exec(m[1])?.[1], text: m ? s.slice(m[0].length) : s };
};

const GERMAN = [[/-Schmelzbrekzie/g, "-melt breccia"], [/Gewöhnlicher Chondrit/g, "Ordinary chondrite"], [/Eukrit/g, "Eucrite"], [/Howardit/g, "Howardite"], [/Diogenit/g, "Diogenite"], [/Aubrit/g, "Aubrite"],
  [/Ureilit/g, "Ureilite"], [/Angrit/g, "Angrite"], [/Lodranit/g, "Lodranite"], [/Acapulcoit/g, "Acapulcoite"], [/Winonait/g, "Winonaite"], [/Pallasit/g, "Pallasite"], [/Mesosiderit/g, "Mesosiderite"],
  [/Eisenmeteorit|Eisen(?=[, -]|$)/g, "Iron"], [/Mars(?:meteorit)?/g, "Martian"], [/Mond(?:meteorit)?/g, "Lunar"], [/Shergottit/g, "shergottite"], [/Chondrit/g, "Chondrite"], [/Achondrit/g, "Achondrite"]];
const english = (s) => GERMAN.reduce((t, [a, b]) => t.replace(a, b), s);

const falls = [];
for (const block of page.slots.main.content.split(/^\|-/m).slice(1)) {
  const code = /metbull\.php\?code=(\d+)/g;
  const cells = block.split(/\n\|(?![-}])/).slice(1).map(cell);
  if (cells.length < 7) continue;
  const id = Number([...cells.at(-1).text.matchAll(code)].at(-1)?.[1]);
  if (!id) { console.warn("no catalogue number:", plain(cells[0].text)); continue; }
  const [name, date, place, country, type, mass] = cells;
  // The sort value fills unknown months and days with 01, so the printed text decides the precision.
  const words = plain(date.text), sort = /^(\d{4})-(\d\d)-(\d\d)/.exec(date.sort ?? "");
  if (!sort) { console.warn("no date:", id, plain(name.text), words); continue; }
  const precise = /^\d{1,2}\. \p{L}+ \d{3,4}$/u.test(words);
  falls.push({
    id, name: plain(name.text), date: precise ? sort[0] : null, year: Number(sort[1]),
    class: english(plain(type.text)), mass: Number(mass.sort?.replace(",", ".")) || null,
    place: plain(place.text), country: plain(country.text), links: { name: links(name.text)[0], place: links(place.text), first: links(place.text.split(",")[0])[0] },
  });
}

const known = new Set(readFileSync(new URL("data/meteorites-raw.csv", root), "utf8").split("\n").map((l) => Number(/^(?:"(?:[^"]|"")*"|[^,]*),(\d+),/.exec(l)?.[1])));
const fresh = falls.filter((f) => !known.has(f.id));
const titles = [...new Set(fresh.flatMap((f) => [f.links.name, ...f.links.place]).filter(Boolean))];
const found = new Map();
for (let i = 0; i < titles.length; i += 50) {
  const { query } = await api({ action: "query", prop: "coordinates", colimit: "500", redirects: "1", titles: titles.slice(i, i + 50).join("|") });
  const by = new Map(query.pages.filter((p) => p.coordinates).map((p) => [p.title, p.coordinates[0]]));
  const go = new Map([...(query.normalized ?? []), ...(query.redirects ?? [])].map((r) => [r.from, r.to]));
  for (const t of titles.slice(i, i + 50)) {
    let to = t;
    for (let n = 0; n < 4 && go.has(to); n++) to = go.get(to);
    if (by.has(to)) found.set(t, by.get(to));
  }
}
const manualFile = new URL("data/fall-places.json", root);
const { places: manual, region, drop } = JSON.parse(readFileSync(manualFile, "utf8"));
const round = (v) => Math.round(v * 1e4) / 1e4;
const out = { days: {}, added: [], unplaced: [] };
for (const f of falls) if (known.has(f.id)) out.days[f.id] = f.date ?? String(f.year);
for (const { links: l, country, ...f } of fresh) {
  const own = found.get(l.name), town = found.get(l.first), hand = manual[f.id];
  const at = hand ?? own ?? town;
  if (at && !drop[f.id]) out.added.push({ ...f, country, lat: round(at.lat), lon: round(at.lon), precision: region.includes(f.id) ? "region" : own && !hand ? "site" : "town" });
  else out.unplaced.push({ ...f, country });
}
writeFileSync(new URL("data/falls.json", root), JSON.stringify({
  source: `https://de.wikipedia.org/w/index.php?title=${encodeURIComponent(TITLE.replace(/ /g, "_"))}&oldid=${page.revid}`, licence: "CC BY-SA 4.0", updated: page.timestamp.slice(0, 10), ...out }, null, 1) + "\n");
console.log({ rows: falls.length, exactDays: falls.filter((f) => f.date).length, matched: Object.keys(out.days).length, added: out.added.length, unplaced: out.unplaced.length });
