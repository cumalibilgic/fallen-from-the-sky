import "@fontsource-variable/bricolage-grotesque/opsz.css";
import "./style.css";
import { GROUP_COLOR, GROUP_OF, Catalog, loadJson, type Group, type Meteorite, type Place, type RawFile } from "./data";
import type { Outlines } from "./globe/earth";
import { Globe } from "./globe/globe";
import { formatter, initialLang, rememberLang, strings, type Lang } from "./i18n";
import { StoneViewer } from "./specimen";
import { storyOf } from "./stories";
import { buildSteps, type Step } from "./timeline";
import { h, icon } from "./ui/dom";
import { timeBar } from "./ui/time";
import * as views from "./ui/views";

const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const phone = matchMedia("(max-width: 860px)");
const calm = () => reduced.matches;
const params = () => new URLSearchParams(location.search);

let lang: Lang = initialLang(params());
let t = strings(lang), f = formatter(lang);
let view: views.ViewName = "home";
let current: Meteorite | null = null;
let catalog: Catalog, places: Place[];
let globe: Globe | null = null, viewer: StoneViewer | null = null;
const filter = { hidden: new Set<Group>(), witnessedOnly: false };

// Permanent page structure. Text inside is redrawn when the language changes.
const canvas = h("canvas", { class: "globe", role: "img" });
const label = h("div", { class: "label", hidden: true });
const tip = h("div", { class: "tip", hidden: true });
const stage = h("div", { class: "stage" }, canvas, label, tip);
const head = h("header", { class: "head" });
const nav = h("nav", { class: "nav" });
const panel = h("main", { class: "panel", tabindex: "-1" });
const legend = h("aside", { class: "legend" });
const caption = h("div", { class: "fall-bar", hidden: true });
const timeSlot = h("div", { class: "time-slot", hidden: true });
let time: ReturnType<typeof timeBar> | null = null, steps: Step[] | null = null;
document.querySelector("#app")!.append(stage, head, nav, panel, legend, caption, timeSlot);

const context = (): views.Context => ({ t, f, lang, catalog, places, viewer, open: (m) => void open(m), replay: (m) => void fall(m), flyTo: (lat, lon) => void globe?.flyTo(lat, lon, 1.75), playTime: () => showTime(true) });

function drawHead() {
  const choose = (l: Lang) => h("button", { class: "lang", "aria-pressed": String(l === lang), lang: l, onclick: () => setLang(l) }, l.toUpperCase());
  head.replaceChildren(
    h("button", { class: "brand", "aria-label": `${t.title}. ${t.home}`, onclick: () => show("home") }, t.title),
    h("div", { class: "langs", role: "group", "aria-label": t.language }, choose("en"), choose("tr")));
  const item = (name: views.ViewName, text: string) =>
    h("button", { class: "nav__item", "aria-current": view === name ? "page" : undefined, onclick: () => show(name) }, text);
  nav.setAttribute("aria-label", t.nav.label);
  nav.replaceChildren(item("home", t.nav.stories), item("near", t.nav.near), item("year", t.nav.year), item("search", t.nav.search), item("about", t.nav.about));
}

function drawLegend() {
  const apply = () => { globe?.filter(filter); drawLegend(); };
  const chip = (g: Group) => h("button", {
    class: "chip", style: `--c:${GROUP_COLOR[g]}`, "aria-pressed": String(!filter.hidden.has(g)),
    onclick: () => { if (!filter.hidden.delete(g)) filter.hidden.add(g); apply(); },
  }, h("span", { class: "chip__dot", "aria-hidden": "true" }), t.groups[g]);
  const mode = (only: boolean, text: string) =>
    h("button", { class: "segment", "aria-pressed": String(filter.witnessedOnly === only), onclick: () => { filter.witnessedOnly = only; apply(); } }, text);
  const body = [
    h("div", { class: "segments" }, mode(false, t.legend.all), mode(true, t.legend.seen)),
    h("div", { class: "chips" }, ...(Object.keys(GROUP_COLOR) as Group[]).map(chip)),
    h("p", { class: "legend__key" }, h("span", { class: "dot dot--seen" }), t.legend.seenHint),
    h("p", { class: "legend__key" }, h("span", { class: "dot dot--found" }), t.legend.foundHint),
    h("p", { class: "legend__key" }, t.legend.size),
  ];
  const wasOpen = legend.querySelector("details")?.open ?? innerWidth > 1240;
  legend.setAttribute("aria-label", t.legend.title);
  legend.replaceChildren(h("details", { open: wasOpen }, h("summary", {}, t.legend.title), ...body));
}

function drawPanel(focus = false) {
  const c = context();
  const body = view === "record" && current ? views.record(current, c)
    : view === "near" ? views.near(c) : view === "year" ? views.year(c)
    : view === "search" ? views.search(c) : view === "about" ? views.about(c) : views.home(c);
  panel.replaceChildren(view === "home" ? "" : h("button", { class: "close", "aria-label": t.close, onclick: () => show("home") }, icon("close")), body);
  panel.scrollTop = 0;
  document.body.dataset.view = view;
  document.title = view === "record" && current ? `${current.name} · ${t.title}` : t.title;
  if (!focus) return;
  const field = panel.querySelector("input");
  // On touch screens the keyboard would cover the panel straight away.
  if (field && matchMedia("(hover: hover)").matches) field.focus(); else panel.focus({ preventScroll: true });
}

function setUrl(push: boolean) {
  const q = new URLSearchParams();
  if (view === "record" && current) q.set("m", String(current.id));
  if (view === "time") q.set("view", "time");
  if (lang !== "en") q.set("lang", lang);
  const url = q.size ? `?${q}` : location.pathname;
  if (push && url !== (location.search || location.pathname)) history.pushState(null, "", url);
  else history.replaceState(null, "", url);
}

function setLang(next: Lang) {
  lang = next;
  t = strings(lang);
  f = formatter(lang);
  rememberLang(lang);
  document.documentElement.lang = lang;
  canvas.setAttribute("aria-label", t.globeLabel);
  setUrl(false);
  drawHead(); drawLegend();
  if (view === "time") showTime(false, false, time?.index()); else drawPanel();
  if (current) label.textContent = current.name;
}

function endFallScreen() {
  caption.hidden = true;
  document.body.classList.remove("is-falling");
}

function endTime() {
  if (!time) return;
  time.stop();
  time = null;
  timeSlot.hidden = true;
  timeSlot.replaceChildren();
  globe?.setYear(null);
  globe?.follow(null);
  layout();
}

function showTime(autoplay: boolean, push = true, at?: number) {
  globe?.stopFall();
  endFallScreen();
  time?.stop();
  const entering = view !== "time" || !time;
  view = "time";
  current = null;
  globe?.select(null);
  document.body.dataset.view = view;
  document.title = `${t.time.title} · ${t.title}`;
  if (push) setUrl(true);
  drawHead();
  steps ??= buildSteps(catalog);
  time = timeBar({
    steps, t, f, lang, autoplay, at,
    onYear: ({ year, falls }, flash, told) => {
      globe?.setYear(year, flash);
      if (flash) globe?.follow(told ? [told] : falls, told ? 1 : 0.22);
    },
    onOpen: (id) => { const m = catalog.get(id); if (m) void open(m); },
    onExit: () => show("home"),
  });
  timeSlot.replaceChildren(time.element);
  timeSlot.hidden = false;
  layout();
  if (entering) globe?.overview(autoplay ? 60 : undefined);
  if (push) timeSlot.querySelector<HTMLElement>(".time__play")?.focus({ preventScroll: true });
}

function show(name: views.ViewName, push = true) {
  endTime();
  globe?.stopFall();
  endFallScreen();
  view = name;
  current = null;
  globe?.select(null);
  if (push) setUrl(true);
  drawHead();
  drawPanel(push);
}

async function open(m: Meteorite, push = true) {
  endTime();
  view = "record";
  document.body.dataset.view = view;
  current = m;
  label.textContent = m.name;
  if (push) setUrl(true);
  drawHead();
  if (globe && !calm()) await fall(m);
  else { drawPanel(true); globe?.select(m); void globe?.flyTo(m.lat, m.lon, 1.9); }
}

async function fall(m: Meteorite) {
  if (!globe) return;
  const story = storyOf(m.id);
  const note = !m.fell ? t.fall.imagined : story?.from !== undefined ? t.fall.real : t.fall.drawn;
  caption.replaceChildren(
    h("p", {}, h("strong", {}, m.name), h("span", {}, note)),
    h("button", { class: "button", onclick: () => globe?.stopFall() }, t.fall.skip));
  caption.hidden = false;
  document.body.classList.add("is-falling");
  globe.select(null);
  // With reduced motion this only runs when the visitor presses the button.
  await globe.playFall(m, {
    from: story?.from ?? (m.id * 47) % 360,
    pieces: story?.pieces ?? (m.kind === "iron" ? 1 : 1 + (m.id % 4)),
    seconds: story ? 5.6 : m.fell ? 4.6 : 3.4,
  });
  // Another stone or view may have been chosen while this one was falling.
  if (current !== m) return;
  endFallScreen();
  globe.select(m);
  drawPanel(true);
  await globe.flyTo(m.lat, m.lon, 1.9);
}

function readUrl() {
  const m = catalog.get(Number(params().get("m")));
  if (m) void open(m, false);
  else if (params().get("view") === "time") showTime(!calm(), false);
  else show("home", false);
}

function layout() {
  // Tell the globe which part of the screen the panel covers.
  if (view === "time") globe?.setInset({ left: 0, right: 0, top: 24, bottom: phone.matches ? 230 : 150 });
  else if (phone.matches) globe?.setInset({ left: 0, right: 0, top: 40, bottom: innerHeight * 0.46 });
  else globe?.setInset({ left: Math.min(500, innerWidth * 0.36), right: innerWidth > 1240 ? 190 : 0, top: 0, bottom: 0 });
}

async function start() {
  document.documentElement.lang = lang;
  canvas.setAttribute("aria-label", t.globeLabel);
  panel.append(h("p", { class: "loading", role: "status" }, t.loading));
  drawHead();
  try {
    globe = new Globe(canvas, calm);
    viewer = new StoneViewer(calm);
  } catch {
    stage.append(h("p", { class: "no-webgl" }, t.noWebgl));
  }
  layout();
  addEventListener("resize", layout);
  phone.addEventListener("change", () => { legend.replaceChildren(); drawLegend(); });
  const surface = globe?.loadSurface(document.baseURI.replace(/[^/]*$/, ""));
  surface?.catch(() => { /* The outlines alone still make a usable map. */ });

  const [raw, cities, outlines] = await Promise.all([
    loadJson<RawFile>("data/meteorites.json"), loadJson<Place[]>("data/places.json"), loadJson<Outlines>("data/outlines.json"),
  ]);
  catalog = new Catalog(raw);
  places = cities;
  if (globe) {
    const g = globe;
    g.addOutlines(outlines);
    g.setSites(catalog.sites);
    g.onSelect = (s) => void open(s.members.find((m) => !filter.hidden.has(GROUP_OF[m.kind]) && (!filter.witnessedOnly || m.fell)) ?? s.lead);
    g.onHover = (s, x, y) => {
      tip.hidden = !s;
      if (!s) return;
      const info = [s.lead.fell ? t.record.seen : t.record.found, s.lead.day ? `${f.day(s.lead.day)} ${s.lead.year}` : s.lead.year].filter(Boolean).join(" · ");
      tip.replaceChildren(h("strong", {}, s.lead.name), h("span", {}, info), s.members.length > 1 ? h("span", {}, t.record.others(f.number(s.members.length - 1))) : "");
      tip.style.translate = `${x}px ${y}px`;
    };
    g.onTrack = (at) => {
      label.hidden = !at;
      if (at) label.style.translate = `${at.x}px ${at.y}px`;
    };
  }
  drawLegend();
  addEventListener("popstate", () => { globe?.stopFall(); endFallScreen(); readUrl(); });
  addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (globe?.falling) globe.stopFall(); else if (view !== "home") show("home");
  });
  document.body.classList.add("is-ready");
  readUrl();
}

start().catch((error) => {
  console.error(error);
  panel.replaceChildren(h("p", { class: "loading", role: "alert" }, t.failed));
});
