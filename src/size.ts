import type { Kind } from "./data";

/** Assumed typical densities in g/cm3. The diameter depends on the cube root, so a 15% error here is only 5% there. */
const DENSITY: Partial<Record<Kind, number>> = { iron: 7.8, stonyIron: 5, carbonaceous: 2.7 };
const STONE = 3.3;

/** Diameter in centimetres if the whole recovered mass were one ball. */
export const ballCm = (grams: number, kind: Kind) => 2 * ((3 * grams) / (4 * Math.PI * (DENSITY[kind] ?? STONE))) ** (1 / 3);

export type Reference = "coin" | "ball" | "person";
/** Real sizes in centimetres: a one-euro coin, a football and a person. */
export const REFERENCE_CM: Record<Reference, number> = { coin: 2.3, ball: 22, person: 170 };
export const referenceFor = (cm: number): Reference => (cm < 6 ? "coin" : cm < 55 ? "ball" : "person");
