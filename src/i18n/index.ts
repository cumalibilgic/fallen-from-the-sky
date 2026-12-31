import { en, type Strings } from "./en";
import { tr } from "./tr";

export type Lang = "en" | "tr";
export type { Strings };
const DICTIONARY: Record<Lang, Strings> = { en, tr };
const KEY = "fallen.lang";

const isLang = (v: unknown): v is Lang => v === "en" || v === "tr";
const stored = () => { try { return localStorage.getItem(KEY); } catch { return null; } };

/** A shared link may carry a language; otherwise the last choice, otherwise English. */
export function initialLang(params: URLSearchParams): Lang {
  const linked = params.get("lang"), saved = stored();
  return isLang(linked) ? linked : isLang(saved) ? saved : "en";
}

export function rememberLang(lang: Lang) {
  try { localStorage.setItem(KEY, lang); } catch { /* Private mode: the choice lasts for this visit. */ }
}

export const strings = (lang: Lang) => DICTIONARY[lang];

export interface Format {
  number(v: number): string;
  mass(grams: number): string;
  km(v: number): string;
  country(code: string): string;
  date(iso: string): string;
  /** Day and month, from month * 100 + day. */
  day(code: number): string;
  months(): string[];
  length(cm: number): string;
  coordinates(lat: number, lon: number): string;
}

export function formatter(lang: Lang): Format {
  const locale = lang === "tr" ? "tr-TR" : "en-GB";
  const plain = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 });
  const short = new Intl.NumberFormat(locale, { maximumSignificantDigits: 3 });
  const regions = new Intl.DisplayNames([locale], { type: "region" });
  const day = new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC", calendar: "gregory" });
  const dayMonth = new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", timeZone: "UTC" });
  const month = new Intl.DateTimeFormat(locale, { month: "long", timeZone: "UTC" });
  const degree = new Intl.NumberFormat(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const compass = lang === "tr" ? { n: "K", s: "G", e: "D", w: "B" } : { n: "N", s: "S", e: "E", w: "W" };
  return {
    number: (v) => plain.format(v),
    mass: (g) =>
      g >= 1e6 ? `${short.format(g / 1e6)} ${lang === "tr" ? "ton" : "tonnes"}`
        : g >= 1000 ? `${short.format(g / 1000)} kg` : `${short.format(g)} g`,
    km: (v) => `${v < 10 ? short.format(Math.max(1, Math.round(v))) : plain.format(v)} km`,
    country: (code) => regions.of(code) ?? code,
    date: (iso) => {
      // Dates before 1582 are Julian and must not be converted, so only the month name comes from Intl.
      const [y, m, d] = iso.split("-").map(Number);
      return day.formatToParts(Date.UTC(2000, m - 1, d)).map((p) => (p.type === "year" ? String(y) : p.value)).join("");
    },
    day: (code) => dayMonth.format(Date.UTC(2000, Math.floor(code / 100) - 1, code % 100)),
    months: () => Array.from({ length: 12 }, (_, i) => month.format(Date.UTC(2000, i, 1))),
    length: (cm) => {
      const two = new Intl.NumberFormat(locale, { maximumSignificantDigits: 2 });
      return cm < 1 ? `${two.format(cm * 10)} mm` : cm < 100 ? `${two.format(cm)} cm` : `${two.format(cm / 100)} m`;
    },
    coordinates: (lat, lon) =>
      `${degree.format(Math.abs(lat))}° ${lat < 0 ? compass.s : compass.n}, ${degree.format(Math.abs(lon))}° ${lon < 0 ? compass.w : compass.e}`,
  };
}
