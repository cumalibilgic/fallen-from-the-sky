import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { Catalog, fold, GROUP_OF, type Place, type RawFile } from "../src/data";
import { STORIES } from "../src/stories";
// @ts-expect-error plain JavaScript build helper
import { classify } from "../scripts/classify.mjs";
// @ts-expect-error plain JavaScript build helper
import { parseCsv } from "../scripts/csv.mjs";

const read = <T>(name: string) => JSON.parse(readFileSync(new URL(`../public/data/${name}.json`, import.meta.url), "utf8")) as T;
const catalog = new Catalog(read<RawFile>("meteorites"));
const places = read<Place[]>("places");
const named = (name: string) => catalog.all.find((m) => m.name === name)!;

describe("dataset", () => {
  it("has the counts quoted on the site", () => {
    expect(catalog.all.length).toBe(32187);
    expect(catalog.witnessed.length).toBe(1098);
  });

  it("has valid coordinates, years and kinds everywhere", () => {
    for (const m of catalog.all) {
      expect(Math.abs(m.lat)).toBeLessThanOrEqual(90);
      expect(Math.abs(m.lon)).toBeLessThanOrEqual(180);
      if (m.year !== null) expect(m.year).toBeLessThanOrEqual(new Date().getFullYear());
      expect(GROUP_OF[m.kind]).toBeDefined();
    }
  });

  it("corrects years before the Gregorian reform", () => {
    expect(named("Ensisheim").year).toBe(1492);
    expect(named("Elbogen").year).toBe(1400);
    expect(named("Castrovillari").year).toBe(1583);
    expect(named("Peekskill").year).toBe(1992);
  });

  it("keeps meteorites found on other worlds off the map of Earth", () => {
    expect(named("Meridiani Planum")).toBeUndefined();
    expect(named("Hadley Rille")).toBeUndefined();
  });

  it("puts every Yamato stone in Antarctica", () => {
    for (const m of catalog.all.filter((x) => x.name.startsWith("Yamato "))) expect(m.lat).toBeLessThan(-70);
  });

  it("classifies the common labels", () => {
    const cases = { L6: "ordinary", "LL-melt breccia": "ordinary", EH3: "enstatite", CM2: "carbonaceous", "Iron, IIAB": "iron",
      "Pallasite, PMG": "stonyIron", Howardite: "vesta", Lodranite: "achondrite", "Martian (shergottite)": "martian", "Lunar (anorth)": "lunar", Unknown: "unknown" };
    for (const [label, kind] of Object.entries(cases)) expect(classify(label), label).toBe(kind);
  });
});

describe("queries", () => {
  it("finds the nearest witnessed fall", () => {
    const [name, , lat, lon] = places.find((p) => p[0] === "Bingöl")!;
    expect(name).toBe("Bingöl");
    const [hit] = catalog.nearest(lat, lon, 1, true);
    expect(hit.meteorite.name).toBe("Sariçiçek");
    expect(hit.km).toBeLessThan(20);
  });

  it("lists only witnessed falls for a year and offers neighbours for empty ones", () => {
    expect(catalog.fellIn(1954).some((m) => m.name === "Sylacauga")).toBe(true);
    expect(catalog.fellIn(1954).every((m) => m.fell)).toBe(true);
    expect(catalog.fellIn(2005)).toEqual([]);
    expect(catalog.yearsAround(2005)).toEqual([2004, 2006]);
  });

  it("searches without caring about accents or the Turkish dotless i", () => {
    expect(fold("Sarıçiçek")).toBe(fold("saricicek"));
    expect(catalog.search("saricicek")[0].name).toBe("Sariçiçek");
    expect(catalog.search("Çanakkale")[0].name).toBe("Çanakkale");
    expect(catalog.search("x")).toEqual([]);
  });
});

describe("content", () => {
  it("links every story to a witnessed fall with text in both languages", () => {
    for (const s of STORIES) {
      const m = catalog.get(s.id);
      expect(m?.fell, s.slug).toBe(true);
      expect(m?.year).toBe(Number(s.date.slice(0, 4)));
      expect(s.body.en.length).toBe(s.body.tr.length);
      expect(s.sources.length).toBeGreaterThan(0);
    }
  });

  it("covers all 81 Turkish provincial seats", () => {
    const seats = ["Ankara", "Istanbul", "İzmir", "Bingöl", "Hakkâri", "Şırnak", "Ardahan", "Kırklareli", "Muğla", "Artvin"];
    for (const s of seats) expect(places.some((p) => p[0] === s && p[1] === "TR"), s).toBe(true);
    expect(places.filter((p) => p[1] === "TR").length).toBeGreaterThanOrEqual(81);
  });

  it("parses quoted CSV fields", () => {
    expect(parseCsv('a,b\r\n"x, ""y""",2\n')).toEqual([{ a: 'x, "y"', b: "2" }]);
  });
});
