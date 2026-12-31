import { readFileSync } from "node:fs";
import { feature } from "topojson-client";
import iso from "i18n-iso-countries";

const topology = JSON.parse(readFileSync(new URL("../node_modules/world-atlas/countries-50m.json", import.meta.url)));

const shapes = feature(topology, topology.objects.countries).features.flatMap((f) => {
  const code = f.id ? iso.numericToAlpha2(f.id) : undefined;
  if (!code || !f.geometry) return [];
  const polygons = f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates;
  return polygons.map((rings) => {
    const lons = rings[0].map((p) => p[0]), lats = rings[0].map((p) => p[1]);
    return { code, rings, box: [Math.min(...lons), Math.min(...lats), Math.max(...lons), Math.max(...lats)] };
  });
});

const inRing = (ring, x, y) => {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
};

const hit = (lon, lat) =>
  shapes.find(({ box, rings }) =>
    lon >= box[0] && lon <= box[2] && lat >= box[1] && lat <= box[3] &&
    inRing(rings[0], lon, lat) && !rings.slice(1).some((hole) => inRing(hole, lon, lat)))?.code;

/** ISO alpha-2 code at a point. Coastal points may miss the simplified outline, so nearby offsets are tried. */
export function countryAt(lat, lon) {
  if (lat < -60) return "AQ";
  const direct = hit(lon, lat);
  if (direct) return direct;
  for (const r of [0.05, 0.15, 0.3])
    for (let a = 0; a < 8; a++) {
      const near = hit(lon + r * Math.cos((a * Math.PI) / 4), lat + r * Math.sin((a * Math.PI) / 4));
      if (near) return near;
    }
  return null;
}
