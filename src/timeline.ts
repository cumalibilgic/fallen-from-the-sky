import type { Catalog, Meteorite } from "./data";

export interface Step { year: number; falls: Meteorite[]; total: number }

/** One step per year that has a witnessed fall. Empty years are skipped, or the first centuries would take forever. */
export function buildSteps(catalog: Catalog): Step[] {
  const years = [...new Set(catalog.witnessed.map((m) => m.year!))].sort((a, b) => a - b);
  let total = 0;
  return years.map((year) => {
    const falls = catalog.fellIn(year);
    total += falls.length;
    return { year, falls, total };
  });
}

/** Milliseconds a step stays on screen while playing. Years with a story get time to be read. */
export const holdFor = (step: Step, hasStory: boolean) => 90 + 20 * step.falls.length + (hasStory ? 1700 : 0);
