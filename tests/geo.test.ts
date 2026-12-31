import { describe, expect, it } from "vitest";
import { bearingVector, distanceKm, toVector } from "../src/geo";
import { formatter } from "../src/i18n";
import { en } from "../src/i18n/en";
import { tr } from "../src/i18n/tr";
import { sampleName, scanFor } from "../src/specimen";

describe("geo", () => {
  it("measures known distances", () => {
    expect(distanceKm(41.01, 28.98, 39.93, 32.86)).toBeCloseTo(349, -1);
    expect(distanceKm(0, 179.5, 0, -179.5)).toBeCloseTo(111.2, 0);
  });

  it("points bearings the right way", () => {
    const up = toVector(0, 0);
    expect(bearingVector(up, 0).y).toBeCloseTo(1);
    expect(bearingVector(up, 90).x).toBeCloseTo(1);
    const pole = bearingVector(toVector(90, 0), 45);
    expect(pole.length()).toBeCloseTo(1);
  });
});

describe("formatting", () => {
  it("keeps historical dates as written", () => {
    expect(formatter("en").date("1492-11-07")).toBe("7 November 1492");
    expect(formatter("tr").date("2015-09-02")).toBe("2 Eylül 2015");
  });

  it("writes days and lengths", () => {
    expect(formatter("tr").day(1231)).toBe("31 Aralık");
    expect(formatter("en").length(0.42)).toBe("4.2 mm");
    expect(formatter("tr").length(245)).toBe("2,5 m");
  });

  it("scales mass units", () => {
    expect(formatter("en").mass(5560)).toBe("5.56 kg");
    expect(formatter("tr").mass(60_000_000)).toBe("60 ton");
    expect(formatter("en").mass(8)).toBe("8 g");
  });
});

describe("translations", () => {
  const paths = (o: object, base = ""): string[] =>
    Object.entries(o).flatMap(([k, v]) => (v && typeof v === "object" ? paths(v, `${base}${k}.`) : [`${base}${k}:${typeof v}`]));
  it("have the same shape", () => expect(paths(tr)).toEqual(paths(en)));
});

describe("specimens", () => {
  it("uses a scan only where a similar stone was scanned", () => {
    expect(scanFor({ kind: "vesta", class: "Howardite" })).toBe("LAR12326-32");
    expect(scanFor({ kind: "vesta", class: "Eucrite-br" })).toBe("GRO17049-0");
    expect(scanFor({ kind: "ordinary", class: "H4" })).toBeNull();
    expect(sampleName("LAR12326-32")).toBe("LAR 12326,32");
  });
  it("describes every scan in both languages", () =>
    expect(Object.keys(tr.stone.samples)).toEqual(Object.keys(en.stone.samples)));
});
