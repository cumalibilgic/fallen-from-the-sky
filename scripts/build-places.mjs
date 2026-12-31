/** GeoNames cities15000 -> public/data/places.json: all 81 Turkish provincial seats, capitals and large cities. */
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const cache = new URL("../.cache/", import.meta.url);
const source = new URL("cities15000.txt", cache);
if (!existsSync(source)) {
  mkdirSync(cache, { recursive: true });
  const zip = new URL("cities15000.zip", cache);
  const res = await fetch("https://download.geonames.org/export/dump/cities15000.zip");
  if (!res.ok) throw new Error(`GeoNames answered ${res.status}`);
  writeFileSync(zip, Buffer.from(await res.arrayBuffer()));
  // bsdtar (Windows, macOS) reads zip files; most Linux systems have unzip.
  const tool = process.platform === "linux" ? ["unzip", ["-oq", fileURLToPath(zip), "-d", fileURLToPath(cache)]]
    : ["tar", ["-xf", fileURLToPath(zip), "-C", fileURLToPath(cache)]];
  execFileSync(tool[0], tool[1]);
}

const MIN_POPULATION = 250_000;
const places = readFileSync(source, "utf8").trim().split("\n").map((l) => l.split("\t"))
  .map((c) => ({ name: c[1], lat: +c[4], lon: +c[5], feature: c[7], country: c[8], population: +c[14] }))
  .filter((p) => p.feature !== "PPLX")
  .filter((p) => p.feature === "PPLC" || p.population >= MIN_POPULATION ||
    (p.country === "TR" && p.feature === "PPLA"))
  .sort((a, b) => b.population - a.population)
  .map((p) => [p.name, p.country, Math.round(p.lat * 1e3) / 1e3, Math.round(p.lon * 1e3) / 1e3]);

writeFileSync(new URL("../public/data/places.json", import.meta.url), JSON.stringify(places));
console.log(`${places.length} places, ${places.filter((p) => p[1] === "TR").length} in Türkiye`);
