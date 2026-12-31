import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { Catalog, fold, GROUP_OF, type Place, type RawFile } from "../src/data";
import { ballCm, referenceFor } from "../src/size";
import { STORIES } from "../src/stories";
import { buildSteps, holdFor } from "../src/timeline";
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
    expect(catalog.all.length).toBe(32327);
    expect(catalog.witnessed.length).toBe(1244);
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

describe("falls after 2013", () => {
  it("adds them with their day and an honest position", () => {
    const flensburg = named("Flensburg");
    expect(flensburg).toMatchObject({ fell: true, year: 2019, day: 912, mass: 24.5, precision: "spot" });
    expect(named("Novo Mesto").precision).toBe("town");
    expect(named("Tana River").precision).toBe("region");
  });

  it("agrees with the days the stories give", () => {
    for (const s of STORIES) expect(catalog.get(s.id)?.day, s.slug).toBe(Number(s.date.slice(5, 7)) * 100 + Number(s.date.slice(8)));
  });

  it("names official falls it could not place, and does not map them", () => {
    expect(catalog.unplacedIn(2018)).toContain("Ozerki");
    expect(named("Ozerki")).toBeUndefined();
    expect(catalog.unplacedIn(1954)).toEqual([]);
  });

  it("never measures a distance to the middle of a region", () => {
    const tana = named("Tana River");
    expect(catalog.nearest(tana.lat, tana.lon, 5).some((n) => n.meteorite === tana)).toBe(false);
  });

  it("keeps links from before Sarıçiçek got its official number", () => expect(catalog.get(900001)?.id).toBe(62806));

  it("lists falls by calendar day", () => {
    expect(catalog.fellOn(2, 15).map((m) => m.name)).toContain("Chelyabinsk");
    expect(catalog.fellOn(2, 30)).toEqual([]);
  });
});

describe("timeline", () => {
  const steps = buildSteps(catalog);
  it("runs from the oldest fall to the newest and counts every one", () => {
    expect(steps[0].year).toBe(861);
    expect(steps.at(-1)!.total).toBe(catalog.witnessed.length);
    expect(steps.every((s, i) => s.falls.length > 0 && (i === 0 || s.year > steps[i - 1].year))).toBe(true);
  });
  it("has a link preview picture for every story", () => {
    for (const s of STORIES) expect(existsSync(new URL(`../public/cards/${s.slug}.jpg`, import.meta.url)), `preview picture of ${s.slug}`).toBe(true);
  });
  it("plays in under a minute and a half", () => {
    const told = new Set(STORIES.map((s) => s.id));
    const total = steps.reduce((sum, s) => sum + holdFor(s, s.falls.some((m) => told.has(m.id))), 0);
    expect(total).toBeGreaterThan(30_000);
    expect(total).toBeLessThan(90_000);
  });
});

describe("size", () => {
  it("turns mass into a sensible diameter", () => {
    expect(ballCm(12570, "ordinary")).toBeCloseTo(19.4, 0);
    expect(ballCm(60_000_000, "iron")).toBeCloseTo(245, -1);
    expect(referenceFor(ballCm(24.5, "carbonaceous"))).toBe("coin");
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
