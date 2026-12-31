import { distanceKm } from "./geo";

export type Kind =
  | "ordinary" | "enstatite" | "carbonaceous" | "vesta" | "achondrite"
  | "martian" | "lunar" | "iron" | "stonyIron" | "unknown";

/** Colour groups on the map. Ten kinds would be too many colours to tell apart. */
export type Group = "chondrite" | "carbonaceous" | "achondrite" | "planetary" | "iron" | "stonyIron" | "unknown";

export const GROUP_OF: Record<Kind, Group> = {
  ordinary: "chondrite", enstatite: "chondrite", carbonaceous: "carbonaceous",
  vesta: "achondrite", achondrite: "achondrite", martian: "planetary", lunar: "planetary",
  iron: "iron", stonyIron: "stonyIron", unknown: "unknown",
};

export const GROUP_COLOR: Record<Group, string> = {
  chondrite: "#e6d3a8",
  carbonaceous: "#9a86d8",
  achondrite: "#f08a4b",
  planetary: "#f2536b",
  iron: "#6fb4d6",
  stonyIron: "#b9d24a",
  unknown: "#8b9088",
};

export interface Meteorite {
  id: number;
  name: string;
  class: string;
  kind: Kind;
  /** Total recovered mass in grams. */
  mass: number | null;
  /** True when somebody saw it fall; otherwise it was found later. */
  fell: boolean;
  /** Year of the fall when witnessed, otherwise the year it was found. */
  year: number | null;
  lat: number;
  lon: number;
  country: string | null;
  /** Calendar day of a witnessed fall as month * 100 + day, when known. */
  day: number | null;
  /** How well the place is known: the recorded spot, the named town, or only a wider region. */
  precision: "spot" | "town" | "region";
  site: Site;
}

/** All meteorites that share one coordinate. Dense collection areas hold thousands. */
export interface Site {
  index: number;
  lat: number;
  lon: number;
  members: Meteorite[];
  /** The one shown on the map: witnessed falls first, then the heaviest. */
  lead: Meteorite;
}

export interface RawFile {
  kinds: Kind[]; classes: string[]; classKind: number[]; countries: string[];
  id: number[]; name: string[]; class: number[]; mass: (number | null)[]; fell: number[];
  year: (number | null)[]; lat: number[]; lon: number[]; country: number[];
  days: Record<string, number>; town: number[]; region: number[]; unplaced: [name: string, year: number][];
}

export type Place = [name: string, country: string, lat: number, lon: number];

/** Ids used in links shared before the entry got its official number. */
const MOVED: Record<number, number> = { 900001: 62806 };

export const fold = (s: string) =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ı/g, "i").replace(/ø/gi, "o").replace(/ł/gi, "l").toLowerCase();

const rank = (a: Meteorite, b: Meteorite) =>
  Number(b.fell) - Number(a.fell) || (b.mass ?? 0) - (a.mass ?? 0) || a.id - b.id;

export class Catalog {
  readonly all: Meteorite[] = [];
  readonly sites: Site[] = [];
  readonly witnessed: Meteorite[];
  private readonly byId = new Map<number, Meteorite>();
  private readonly folded: string[];
  private readonly unplaced: RawFile["unplaced"];

  constructor(raw: RawFile) {
    const sites = new Map<string, Site>();
    const town = new Set(raw.town), region = new Set(raw.region);
    this.unplaced = raw.unplaced;
    for (let i = 0; i < raw.id.length; i++) {
      const lat = raw.lat[i], lon = raw.lon[i], key = `${lat},${lon}`;
      let site = sites.get(key);
      if (!site) {
        site = { index: this.sites.length, lat, lon, members: [], lead: undefined! };
        sites.set(key, site);
        this.sites.push(site);
      }
      const m: Meteorite = {
        id: raw.id[i], name: raw.name[i], class: raw.classes[raw.class[i]],
        kind: raw.kinds[raw.classKind[raw.class[i]]], mass: raw.mass[i], fell: raw.fell[i] === 1,
        year: raw.year[i], lat, lon, country: raw.countries[raw.country[i]] ?? null, site,
        day: raw.days[i] ?? null, precision: town.has(i) ? "town" : region.has(i) ? "region" : "spot",
      };
      site.members.push(m);
      this.all.push(m);
      this.byId.set(m.id, m);
    }
    for (const s of this.sites) {
      s.members.sort(rank);
      s.lead = s.members[0];
    }
    this.witnessed = this.all.filter((m) => m.fell);
    this.folded = this.all.map((m) => fold(m.name));
  }

  get(id: number) { return this.byId.get(MOVED[id] ?? id); }

  /** Nearest first, one entry per site, so a single field cannot fill the list. */
  nearest(lat: number, lon: number, count: number, witnessedOnly = false) {
    return this.sites
      // A distance to the middle of a region would be made up.
      .filter((s) => (!witnessedOnly || s.lead.fell) && s.lead.precision !== "region")
      .map((s) => ({ meteorite: s.lead, km: distanceKm(lat, lon, s.lat, s.lon) }))
      .sort((a, b) => a.km - b.km)
      .slice(0, count);
  }

  /** Witnessed falls only: for finds, the year says when it was picked up, not when it fell. */
  fellIn(year: number) { return this.witnessed.filter((m) => m.year === year).sort(rank); }

  /** Official falls of a year whose place could not be confirmed. */
  unplacedIn(year: number) { return this.unplaced.filter((u) => u[1] === year).map((u) => u[0]); }

  /** Witnessed falls on a calendar day of any year, newest first. */
  fellOn(month: number, day: number) {
    return this.witnessed.filter((m) => m.day === month * 100 + day).sort((a, b) => b.year! - a.year!);
  }

  /** Closest years that do have a witnessed fall, before and after. */
  yearsAround(year: number): number[] {
    const years = [...new Set(this.witnessed.map((m) => m.year!))].sort((a, b) => a - b);
    return [years.filter((y) => y < year).at(-1), years.find((y) => y > year)].filter((y) => y !== undefined);
  }

  search(query: string, count = 8): Meteorite[] {
    const q = fold(query.trim());
    if (q.length < 2) return [];
    const starts: Meteorite[] = [], contains: Meteorite[] = [];
    this.folded.forEach((name, i) => {
      if (name.startsWith(q)) starts.push(this.all[i]);
      else if (name.includes(q)) contains.push(this.all[i]);
    });
    return [...starts.sort(rank), ...contains.sort(rank)].slice(0, count);
  }
}

export async function loadJson<T>(path: string): Promise<T> {
  const res = await fetch(new URL(path, document.baseURI));
  if (!res.ok) throw new Error(`${path}: ${res.status}`);
  return res.json() as Promise<T>;
}
