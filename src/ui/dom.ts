type Child = Node | string | null | undefined | false;
type Props = Record<string, unknown>;

/** Small element builder: on* keys become listeners, `class` and attributes are set as given. */
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: Props = {}, ...children: Child[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value === undefined || value === null || value === false) continue;
    if (key.startsWith("on") && typeof value === "function") el.addEventListener(key.slice(2).toLowerCase(), value as EventListener);
    else if (key in el && typeof value === "boolean") (el as unknown as Props)[key] = value;
    else el.setAttribute(key, String(value));
  }
  el.append(...children.filter((c): c is Node | string => Boolean(c)));
  return el;
}

const ICONS = {
  close: "M5 5l14 14M19 5L5 19",
  expand: "M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7",
  pin: "M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.500C5 14.800 12 21 12 21zM12 12a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z",
  fall: "M20 4l-9 9M15 4l-6 6M20 9l-6 6M8.500 20a4.500 4.500 0 1 0 0-9 4.500 4.500 0 0 0 0 9z",
  play: "M8 5l11 7-11 7z",
  pause: "M8 5v14M16 5v14",
  link: "M10 14a4 4 0 0 0 5.700 0l3-3a4 4 0 0 0-5.700-5.700l-1 1M14 10a4 4 0 0 0-5.700 0l-3 3a4 4 0 0 0 5.700 5.700l1-1",
};

export function icon(name: keyof typeof ICONS): SVGSVGElement {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("class", "icon");
  svg.setAttribute("aria-hidden", "true");
  const path = document.createElementNS(svg.namespaceURI, "path") as SVGPathElement;
  path.setAttribute("d", ICONS[name]);
  svg.append(path);
  return svg;
}
