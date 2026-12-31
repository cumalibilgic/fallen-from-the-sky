import { GROUP_COLOR, GROUP_OF, LIST_ENDS, fold, type Catalog, type Meteorite, type Place } from "../data";
import type { Format, Lang, Strings } from "../i18n";
import { sampleName, type Specimen, type StoneViewer } from "../specimen";
import { STORIES, storyOf } from "../stories";
import { h, icon } from "./dom";

export type ViewName = "home" | "near" | "year" | "search" | "about" | "record";

export interface Context {
  t: Strings;
  f: Format;
  lang: Lang;
  catalog: Catalog;
  places: Place[];
  viewer: StoneViewer | null;
  open: (m: Meteorite) => void;
  replay: (m: Meteorite) => void;
  flyTo: (lat: number, lon: number) => void;
}

const REPO = "https://github.com/cumalibilgic/fallen-from-the-sky";
const dot = (m: Meteorite) =>
  h("span", { class: `dot ${m.fell ? "dot--seen" : "dot--found"}`, style: `--c:${GROUP_COLOR[GROUP_OF[m.kind]]}`, "aria-hidden": "true" });

const placeOf = (m: Meteorite, { f }: Context) => (m.country ? f.country(m.country) : null);
const storyDate = (m: Meteorite, { f }: Context) => {
  const s = storyOf(m.id);
  return s ? f.date(s.date) : m.year === null ? null : String(m.year);
};

function row(m: Meteorite, c: Context, note?: string) {
  const details = [note, storyDate(m, c), m.mass ? c.f.mass(m.mass) : null, note ? null : placeOf(m, c)].filter(Boolean).join(" · ");
  return h("li", {}, h("button", { class: "row", onclick: () => c.open(m) }, dot(m), h("span", { class: "row__name" }, m.name), h("span", { class: "row__info" }, details)));
}

export function home(c: Context) {
  const { t, f, lang, catalog } = c;
  return h("section", { class: "view home" },
    h("h1", { class: "home__title" }, t.title),
    h("p", { class: "lead" }, t.tagline(f.number(catalog.all.length), f.number(catalog.witnessed.length))),
    h("p", { class: "quiet" }, t.start),
    h("ul", { class: "stories" }, ...STORIES.map((s) => {
      const m = catalog.get(s.id);
      return m && h("li", {}, h("button", { class: "story-link", onclick: () => c.open(m) },
        h("span", { class: "story-link__title" }, s.title[lang]),
        h("span", { class: "story-link__info" }, `${s.teaser[lang]} · ${f.date(s.date)}`)));
    })));
}

function fact(label: string, value: string, detail?: string) {
  return h("div", { class: "fact" }, h("dt", {}, label), h("dd", {}, value, detail ? h("span", { class: "fact__detail" }, detail) : null));
}

function stone(m: Meteorite, c: Context) {
  const { t, f, viewer } = c;
  if (!viewer) return null;
  const caption = h("p", { class: "stone__caption", "aria-live": "polite" }, t.stone.loading);
  const label = h("span", {}, t.stone.expand);
  const toggle = h("button", { class: "text-button", "aria-expanded": "false" }, icon("expand"), label);
  const figure = h("figure", { class: "stone" }, viewer.canvas, h("figcaption", {}, caption, toggle));
  toggle.addEventListener("click", () => {
    const large = figure.classList.toggle("stone--large");
    toggle.setAttribute("aria-expanded", String(large));
    label.textContent = large ? t.stone.shrink : t.stone.expand;
  });
  viewer.canvas.setAttribute("role", "img");
  viewer.canvas.setAttribute("aria-label", `${t.stone.title}. ${t.stone.hint}`);
  const describe = ({ scan, widthCm }: Specimen) => {
    caption.textContent = scan
      ? `${t.stone.scan(sampleName(scan), t.stone.samples[scan])} ${widthCm ? t.stone.width(f.number(Math.max(1, Math.round(widthCm)))) : ""}`
      : t.stone.model;
  };
  // Let the panel appear before the work of building a stone begins.
  requestAnimationFrame(() => setTimeout(() => viewer.show(m).then(describe, () => (caption.textContent = t.stone.failed)), 30));
  return figure;
}

export function record(m: Meteorite, c: Context) {
  const { t, f, lang } = c;
  const story = storyOf(m.id);
  const [kind, about] = t.kinds[m.kind];
  const share = h("button", { class: "button" }, icon("link"), h("span", { "aria-live": "polite" }, t.record.share));
  share.addEventListener("click", async () => {
    const text = share.querySelector("span")!;
    try { await navigator.clipboard.writeText(location.href); text.textContent = t.record.shared; }
    catch { text.textContent = t.record.shareFailed; }
    setTimeout(() => (text.textContent = t.record.share), 2600);
  });

  const others = m.site.members.filter((o) => o !== m);
  const list = h("ul", { class: "rows" });
  const more = h("button", { class: "text-button" }, t.record.more);
  let shown = 0;
  const grow = () => {
    list.append(...others.slice(shown, shown + 12).map((o) => row(o, c)));
    shown += 12;
    more.hidden = shown >= others.length;
  };
  more.addEventListener("click", grow);
  grow();

  const when = storyDate(m, c);
  return h("article", { class: "view record" },
    h("p", { class: `status ${m.fell ? "status--seen" : ""}` }, dot(m), [m.fell ? t.record.seen : t.record.found, when, placeOf(m, c)].filter(Boolean).join(" · ")),
    h("h1", { class: "record__title" }, story ? story.title[lang] : m.name),
    story && h("p", { class: "record__name" }, m.name),
    h("div", { class: "actions" },
      h("button", { class: "button button--main", onclick: () => c.replay(m) }, icon("fall"), m.fell ? t.record.replay : t.record.replayFound), share),
    ...(story ? story.body[lang].map((p) => h("p", { class: "prose" }, p)) : []),
    stone(m, c),
    h("p", { class: "prose" }, h("strong", {}, `${kind}. `), about),
    !story && h("p", { class: "quiet" }, t.record.noStory),
    h("dl", { class: "facts" },
      fact(t.record.mass, m.mass ? f.mass(m.mass) : t.record.unknown),
      fact(t.record.class, m.class),
      fact(m.fell ? t.record.year : t.record.yearFound, m.year === null ? t.record.unknown : String(m.year)),
      fact(t.record.coordinates, f.coordinates(m.lat, m.lon))),
    story && h("div", { class: "sources" }, h("h2", {}, t.record.sources),
      h("ul", {}, ...story.sources.map((s) => h("li", {}, h("a", { href: s.url, target: "_blank", rel: "noopener" }, s.label))))),
    m.id < 900000
      ? h("p", {}, h("a", { href: `https://www.lpi.usra.edu/meteor/metbull.php?code=${m.id}`, target: "_blank", rel: "noopener" }, t.record.catalogue))
      : /provisional/.test(m.name) && h("p", { class: "quiet" }, t.record.provisional),
    others.length > 0 && h("div", {}, h("h2", {}, t.record.others(f.number(others.length))), list, more));
}

export function near(c: Context) {
  const { t, f, catalog, places } = c;
  const result = h("div", { class: "result", "aria-live": "polite" });
  const options = h("ul", { class: "options", id: "city-options", role: "listbox" });
  const input = h("input", {
    id: "city", type: "text", autocomplete: "off", placeholder: t.near.placeholder,
    role: "combobox", "aria-expanded": "false", "aria-controls": "city-options", "aria-autocomplete": "list",
  });
  const index = places.map((p) => fold(p[0]));
  let active = -1;
  let matches: Place[] = [];

  const show = (lat: number, lon: number) => {
    const [seen] = catalog.nearest(lat, lon, 1, true);
    const all = catalog.nearest(lat, lon, 7);
    const card = (label: string, hit: typeof seen) => h("div", { class: "nearest" }, h("h2", {}, label), h("p", { class: "nearest__km" }, t.near.away(f.km(hit.km))), h("ul", { class: "rows" }, row(hit.meteorite, c)));
    const rest = all.slice(1).filter((n) => n.meteorite !== seen.meteorite);
    result.replaceChildren(
      card(t.near.seen, seen),
      ...(all[0].meteorite === seen.meteorite ? [] : [card(t.near.any, all[0])]),
      h("h2", {}, t.near.list), h("ul", { class: "rows" }, ...rest.map((n) => row(n.meteorite, c, f.km(n.km)))));
    c.flyTo(lat, lon);
  };
  const choose = (p: Place) => { input.value = p[0]; close(); show(p[2], p[3]); };
  const close = () => { matches = []; active = -1; options.replaceChildren(); input.setAttribute("aria-expanded", "false"); input.removeAttribute("aria-activedescendant"); };
  const mark = (i: number) => {
    active = i;
    [...options.children].forEach((o, k) => o.setAttribute("aria-selected", String(k === i)));
    if (i >= 0) input.setAttribute("aria-activedescendant", `city-${i}`);
  };
  input.addEventListener("input", () => {
    const q = fold(input.value.trim());
    close();
    if (!q) return;
    const pick = (test: (n: string) => boolean) => places.filter((_, i) => test(index[i]));
    matches = [...pick((n) => n.startsWith(q)), ...pick((n) => !n.startsWith(q) && n.includes(q))].slice(0, 7);
    if (!matches.length) return void options.replaceChildren(q.length > 2 ? h("li", { class: "quiet" }, t.near.none) : "");
    options.replaceChildren(...matches.map((p, i) => h("li", { role: "option", id: `city-${i}`, "aria-selected": "false", onpointerdown: (e: Event) => { e.preventDefault(); choose(p); } }, p[0], h("span", { class: "row__info" }, f.country(p[1])))));
    input.setAttribute("aria-expanded", "true");
    mark(0);
  });
  input.addEventListener("keydown", (e) => {
    if (!matches.length) return;
    if (e.key === "ArrowDown") mark((active + 1) % matches.length);
    else if (e.key === "ArrowUp") mark((active - 1 + matches.length) % matches.length);
    else if (e.key === "Enter") choose(matches[Math.max(0, active)]);
    else if (e.key === "Escape") { close(); e.stopPropagation(); } else return;
    e.preventDefault();
  });
  input.addEventListener("blur", close);

  const locate = h("button", { class: "button", type: "button" }, icon("pin"), h("span", {}, t.near.locate));
  locate.addEventListener("click", () => {
    const text = locate.querySelector("span")!;
    text.textContent = t.near.locating;
    const denied = () => { text.textContent = t.near.locate; result.replaceChildren(h("p", {}, t.near.denied)); };
    if (!navigator.geolocation) return denied();
    navigator.geolocation.getCurrentPosition(({ coords }) => { text.textContent = t.near.locate; show(coords.latitude, coords.longitude); }, denied, { timeout: 10000, maximumAge: 600000 });
  });
  return h("section", { class: "view" }, h("h1", {}, t.near.title),
    h("div", { class: "field" }, h("label", { for: "city" }, t.near.city), h("div", { class: "combo" }, input, options)),
    locate, h("p", { class: "quiet" }, t.near.privacy), result);
}

export function year(c: Context) {
  const { t, catalog } = c;
  const min = 1800, max = new Date().getFullYear();
  const input = h("input", { id: "year", type: "text", inputmode: "numeric", maxlength: "4", autocomplete: "off", placeholder: "1990" });
  const result = h("div", { class: "result", "aria-live": "polite" });
  const show = (y: number) => {
    input.value = String(y);
    const falls = catalog.fellIn(y);
    result.replaceChildren(
      h("p", {}, falls.length ? t.year.result(falls.length, y) : t.year.none(y)),
      falls.length
        ? h("ul", { class: "rows" }, ...falls.map((m) => row(m, c)))
        : h("div", { class: "actions" }, ...catalog.yearsAround(y).map((n) => h("button", { class: "button", onclick: () => show(n) }, String(n)))),
      y > LIST_ENDS ? h("p", { class: "quiet" }, t.year.late) : "");
  };
  const form = h("form", { class: "field", onsubmit: (e: Event) => {
    e.preventDefault();
    const y = Number(input.value);
    if (!Number.isInteger(y) || y < min || y > max) return result.replaceChildren(h("p", {}, t.year.invalid(min, max)));
    show(y);
  } }, h("label", { for: "year" }, t.year.label), h("div", { class: "inline" }, input, h("button", { class: "button button--main" }, t.year.go)));
  return h("section", { class: "view" }, h("h1", {}, t.year.title), form, result);
}

export function search(c: Context) {
  const { t, catalog } = c;
  const result = h("div", { class: "result", "aria-live": "polite" });
  const input = h("input", { id: "name", type: "search", autocomplete: "off", placeholder: t.search.placeholder });
  input.addEventListener("input", () => {
    const hits = catalog.search(input.value, 20);
    result.replaceChildren(hits.length ? h("ul", { class: "rows" }, ...hits.map((m) => row(m, c))) : input.value.trim().length > 2 ? h("p", {}, t.search.none) : "");
  });
  return h("section", { class: "view" }, h("h1", {}, t.search.title),
    h("div", { class: "field" }, h("label", { for: "name" }, t.search.label), input), h("p", { class: "quiet" }, t.search.hint), result);
}

export function about({ t }: Context) {
  return h("section", { class: "view" }, h("h1", {}, t.about.title),
    ...t.about.paragraphs.map((p) => h("p", { class: "prose" }, p)),
    h("h2", {}, t.about.credits),
    h("p", { class: "quiet" }, "The Meteoritical Society · NASA Open Data · NASA Astromaterials 3D · Natural Earth · GeoNames (CC BY 4.0) · three.js · Bricolage Grotesque"),
    h("p", {}, h("a", { href: REPO, target: "_blank", rel: "noopener" }, t.about.code)));
}
