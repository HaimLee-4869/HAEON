type SvgElementName = "circle" | "line" | "path";
type SvgNode = readonly [SvgElementName, Readonly<Record<string, string>>];

const SVG_NAMESPACE = "http://www.w3.org/2000/svg";

const icons = {
  anchor: [["path", { d: "M12 6v16" }], ["path", { d: "m19 13 2-1a9 9 0 0 1-18 0l2 1" }], ["path", { d: "M9 11h6" }], ["circle", { cx: "12", cy: "4", r: "2" }]],
  alert: [["circle", { cx: "12", cy: "12", r: "10" }], ["line", { x1: "12", x2: "12", y1: "8", y2: "12" }], ["line", { x1: "12", x2: "12.01", y1: "16", y2: "16" }]],
  ship: [["path", { d: "M12 10.189V14" }], ["path", { d: "M12 2v3" }], ["path", { d: "M19 13V7a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2v6" }], ["path", { d: "M19.38 20A11.6 11.6 0 0 0 21 14l-8.188-3.639a2 2 0 0 0-1.624 0L3 14a11.6 11.6 0 0 0 2.81 7.76" }], ["path", { d: "M2 21c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1s1.2 1 2.5 1c2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1" }]],
  user: [["circle", { cx: "12", cy: "8", r: "5" }], ["path", { d: "M20 21a8 8 0 0 0-16 0" }]],
  wifiOff: [["path", { d: "M12 20h.01" }], ["path", { d: "M8.5 16.429a5 5 0 0 1 7 0" }], ["path", { d: "M5 12.859a10 10 0 0 1 5.17-2.69" }], ["path", { d: "M19 12.859a10 10 0 0 0-2.007-1.523" }], ["path", { d: "M2 8.82a15 15 0 0 1 4.177-2.643" }], ["path", { d: "M22 8.82a15 15 0 0 0-11.288-3.764" }], ["path", { d: "m2 2 20 20" }]],
} as const satisfies Record<string, readonly SvgNode[]>;

export type MapIconName = keyof typeof icons;

export function createMapIcon(name: MapIconName) {
  const svg = document.createElementNS(SVG_NAMESPACE, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  svg.setAttribute("aria-hidden", "true");
  icons[name].forEach(([tagName, attributes]) => {
    const child = document.createElementNS(SVG_NAMESPACE, tagName);
    Object.entries(attributes).forEach(([attribute, value]) => child.setAttribute(attribute, value));
    svg.appendChild(child);
  });
  return svg;
}
