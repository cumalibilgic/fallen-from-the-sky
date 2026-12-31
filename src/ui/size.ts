import { GROUP_COLOR, GROUP_OF, type Meteorite } from "../data";
import type { Format, Strings } from "../i18n";
import { ballCm, REFERENCE_CM, referenceFor, type Reference } from "../size";
import { h } from "./dom";

const NS = "http://www.w3.org/2000/svg";
const shape = (tag: string, attributes: Record<string, string | number>) => {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attributes)) el.setAttribute(k, String(v));
  return el;
};

/** Each reference is drawn in a box one unit high, standing on y = 0 with y pointing up as negative. */
function drawReference(kind: Reference): SVGElement[] {
  if (kind === "person")
    return [
      shape("circle", { cx: 0, cy: -0.925, r: 0.068 }),
      shape("path", { d: "M-.075-.835h.15q.06 0 .066.06l.03.33q.003.04-.03.043t-.04-.035l-.028-.25v.22l.022.43q.002.037-.036.037t-.042-.035L0-.4l-.017.365Q-.02 0-.059 0t-.036-.037l.022-.43v-.22l-.028.25q-.007.038-.04.035t-.03-.043l.03-.33q.006-.06.066-.06z" }),
    ];
  if (kind === "ball")
    return [
      shape("circle", { cx: 0, cy: -0.5, r: 0.5 }),
      shape("path", { class: "size__seam", d: "M0-.68l.17.124-.065.2h-.21l-.065-.2zM0-.68V-1M.17-.556l.3-.1M.105-.356l.19.26M-.105-.356l-.19.26M-.17-.556l-.3-.1" }),
    ];
  return [shape("circle", { cx: 0, cy: -0.5, r: 0.5 }), shape("circle", { class: "size__seam", cx: 0, cy: -0.5, r: 0.34 })];
}

/** The recovered mass as one ball, drawn to scale beside something familiar. */
export function sizeFigure(m: Meteorite, t: Strings, f: Format) {
  if (!m.mass) return null;
  const cm = ballCm(m.mass, m.kind), reference = referenceFor(cm), other = REFERENCE_CM[reference];
  const W = 360, H = 132, scale = (H - 12) / Math.max(cm, other), gap = 36;
  const refWidth = other * scale * (reference === "person" ? 0.36 : 1), ball = cm * scale;
  const start = (W - refWidth - gap - ball) / 2;
  const svg = shape("svg", { viewBox: `0 0 ${W} ${H}`, class: "size__drawing", "aria-hidden": "true" });
  const familiar = shape("g", { class: "size__reference", transform: `translate(${start + refWidth / 2} ${H - 4}) scale(${other * scale})` });
  familiar.append(...drawReference(reference));
  const x = start + refWidth + gap + ball / 2, y = H - 4 - ball / 2;
  svg.append(
    shape("path", { class: "size__ground", d: `M0 ${H - 3.5}H${W}` }), familiar,
    shape("circle", { cx: x, cy: y, r: Math.max(1, ball / 2), fill: GROUP_COLOR[GROUP_OF[m.kind]] }));
  return h("figure", { class: "size" }, svg as unknown as Node, h("figcaption", {}, t.size.text(f.length(cm), t.size.beside[reference])));
}
