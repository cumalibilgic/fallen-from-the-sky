/** Coastlines and shared country borders as flat [lon, lat] polylines -> public/data/outlines.json. */
import { readFileSync, writeFileSync } from "node:fs";
import { mesh } from "topojson-client";

const read = (name) => JSON.parse(readFileSync(new URL(`../node_modules/world-atlas/${name}.json`, import.meta.url)));
const land = read("land-50m"), countries = read("countries-50m");
const flat = (geometry) => geometry.coordinates.map((line) => line.flatMap(([x, y]) => [+x.toFixed(2), +y.toFixed(2)]));
// Segments that only follow the map's own edge are not coast.
const isEdge = (x) => Math.abs(Math.abs(x) - 180) < 0.02;
const split = (lines) => lines.flatMap((l) => {
  const parts = [[]];
  for (let i = 0; i < l.length; i += 2) {
    const jump = i > 0 && (Math.abs(l[i] - l[i - 2]) > 180 || (isEdge(l[i]) && isEdge(l[i - 2])) || (l[i + 1] < -89 ));
    if (jump) parts.push([]);
    parts.at(-1).push(l[i], l[i + 1]);
  }
  return parts.filter((p) => p.length > 2);
});
const out = {
  coast: split(flat(mesh(land, land.objects.land))),
  borders: split(flat(mesh(countries, countries.objects.countries, (a, b) => a !== b))),
};
const json = JSON.stringify(out);
writeFileSync(new URL("../public/data/outlines.json", import.meta.url), json);
console.log(`${out.coast.length} coast lines, ${out.borders.length} borders, ${Math.round(json.length / 1024)} KB`);
