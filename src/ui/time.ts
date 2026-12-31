import type { Meteorite } from "../data";
import type { Format, Lang, Strings } from "../i18n";
import { storyOf } from "../stories";
import { holdFor, type Step } from "../timeline";
import { h, icon } from "./dom";

interface Options {
  steps: Step[]; t: Strings; f: Format; lang: Lang; autoplay: boolean; at?: number;
  onYear: (step: Step, flash: boolean, told?: Meteorite) => void;
  onOpen: (id: number) => void;
  onExit: () => void;
}

/** The bar that plays the falls year by year. `stop` must be called before it leaves the page. */
export function timeBar({ steps, t, f, lang, autoplay, at, onYear, onOpen, onExit }: Options) {
  const last = steps.length - 1;
  let index = at ?? (autoplay ? 0 : last), timer = 0, playing = false;
  const year = h("p", { class: "time__year" });
  const names = h("p", { class: "time__names" });
  const count = h("p", { class: "time__count" });
  const toggle = h("button", { class: "button button--main time__play" });
  const slider = h("input", { type: "range", min: "0", max: String(last), step: "1", class: "time__slider", "aria-label": t.time.slider });

  const most = Math.max(...steps.map((s) => s.falls.length));
  const bars = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  bars.setAttribute("viewBox", `0 0 ${steps.length} 1`);
  bars.setAttribute("preserveAspectRatio", "none");
  bars.setAttribute("class", "time__bars");
  bars.setAttribute("aria-hidden", "true");
  const outline = (upto: number) => steps.slice(0, upto).map((s, i) => `M${i} 1h.72v${-(s.falls.length / most).toFixed(3)}h-.72z`).join("");
  const all = document.createElementNS(bars.namespaceURI, "path") as SVGPathElement, done = all.cloneNode() as SVGPathElement;
  all.setAttribute("d", outline(steps.length));
  done.setAttribute("class", "time__done");
  bars.append(all, done);

  const draw = (flash: boolean) => {
    const s = steps[index], told = s.falls.find((m) => storyOf(m.id));
    year.textContent = String(s.year);
    count.textContent = t.time.total(f.number(s.total));
    slider.value = String(index);
    slider.setAttribute("aria-valuetext", `${s.year}. ${t.time.total(f.number(s.total))}`);
    done.setAttribute("d", outline(index + 1));
    const link = (id: number, text: string) => h("button", { class: "time__name", onclick: () => onOpen(id) }, text);
    // While years rush by, only the ones with a story are worth naming.
    if (told) names.replaceChildren(link(told.id, storyOf(told.id)!.title[lang]));
    else if (playing) names.replaceChildren();
    else names.replaceChildren(...s.falls.slice(0, 3).map((m) => link(m.id, m.name)), s.falls.length > 3 ? h("span", {}, t.time.more(s.falls.length - 3)) : "");
    onYear(s, flash, told);
  };
  const setPlaying = (on: boolean) => {
    playing = on;
    clearTimeout(timer);
    toggle.replaceChildren(icon(on ? "pause" : "play"), on ? t.time.pause : t.time.play);
  };
  const tick = () => {
    draw(true);
    if (index >= last) { setPlaying(false); return; }
    timer = window.setTimeout(() => { index++; tick(); }, holdFor(steps[index], steps[index].falls.some((m) => storyOf(m.id))));
  };
  const play = () => { if (index >= last) index = 0; setPlaying(true); tick(); };
  toggle.addEventListener("click", () => { if (playing) { setPlaying(false); draw(false); } else play(); });
  slider.addEventListener("input", () => { const to = Number(slider.value), ahead = to > index; index = to; setPlaying(false); draw(ahead); });

  const element = h("section", { class: "time", "aria-label": t.time.title },
    h("div", { class: "time__now" }, year, h("div", { class: "time__text" }, names, count)),
    h("div", { class: "time__track" }, bars as unknown as Node, slider),
    h("div", { class: "time__actions" }, toggle, h("button", { class: "button", onclick: onExit }, t.time.exit)));
  if (autoplay) play(); else { setPlaying(false); draw(false); }
  return { element, stop: () => clearTimeout(timer), index: () => index };
}
