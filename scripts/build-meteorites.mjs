/** data/meteorites-raw.csv + data/corrections.json -> public/data/meteorites.json (columnar, to stay small). */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { parseCsv } from "./csv.mjs";
import { KINDS, classify } from "./classify.mjs";
import { countryAt } from "./countries.mjs";

const root = new URL("../", import.meta.url);
const raw = parseCsv(readFileSync(new URL("data/meteorites-raw.csv", root), "utf8"));
const fixes = JSON.parse(readFileSync(new URL("data/corrections.json", root), "utf8"));

const num = (v) => (v === "" || v === "NA" ? null : Number(v));
const excluded = new Set(fixes.exclude.map((e) => e.id));
const yearFix = new Map(fixes.year.map((y) => [y.id, y.to]));
const stats = { raw: raw.length, noLocation: 0, excluded: 0, yearShifted: 0, moved: 0 };

const records = [];
for (const r of raw) {
  const m = {
    id: Number(r.id), name: r.name.trim(), class: r.class.trim(), mass: num(r.mass) || null,
    fell: r.fall === "Fell", year: num(r.year), lat: num(r.lat), lon: num(r.long),
  };
  if (excluded.has(m.id)) { stats.excluded++; continue; }
  // (0, 0) is how the source writes "unknown place".
  if (m.lat === null || m.lon === null || (m.lat === 0 && m.lon === 0)) { stats.noLocation++; continue; }
  for (const c of fixes.coordinates)
    if (m.name.startsWith(c.prefix) && m.lat === c.from.lat && m.lon === c.from.lon) {
      m.lat = c.to.lat; m.lon = c.to.lon; stats.moved++;
    }
  if (yearFix.has(m.id)) m.year = yearFix.get(m.id);
  if (m.year !== null && m.year < fixes.yearShift.before) { m.year += fixes.yearShift.add; stats.yearShifted++; }
  records.push(m);
}
for (const { source: _s, note: _n, ...m } of fixes.add) records.push(m);

const indexer = () => {
  const values = [], seen = new Map();
  return { values, of: (v) => { if (!seen.has(v)) { seen.set(v, values.length); values.push(v); } return seen.get(v); } };
};
const classes = indexer(), countries = indexer();
const round = (v) => Math.round(v * 1e4) / 1e4;
const places = new Map();
const country = (m) => {
  const key = `${m.lat},${m.lon}`;
  if (!places.has(key)) places.set(key, countryAt(m.lat, m.lon));
  const code = places.get(key);
  return code ? countries.of(code) : -1;
};

const out = {
  id: records.map((m) => m.id),
  name: records.map((m) => m.name),
  class: records.map((m) => classes.of(m.class)),
  mass: records.map((m) => m.mass),
  fell: records.map((m) => Number(m.fell)),
  year: records.map((m) => m.year),
  lat: records.map((m) => round(m.lat)),
  lon: records.map((m) => round(m.lon)),
  country: records.map(country),
};
const file = {
  kinds: KINDS,
  classes: classes.values,
  classKind: classes.values.map((c) => KINDS.indexOf(classify(c))),
  countries: countries.values,
  ...out,
};
mkdirSync(new URL("public/data/", root), { recursive: true });
writeFileSync(new URL("public/data/meteorites.json", root), JSON.stringify(file));

const unknown = classes.values.filter((c) => classify(c) === "unknown");
console.log({ ...stats, kept: records.length, witnessed: records.filter((m) => m.fell).length,
  noCountry: out.country.filter((c) => c < 0).length, unknownClasses: unknown.join(" | ") });
