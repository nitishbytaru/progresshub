/**
 * The start page's one drawing, on the website and in the app: a wheel cut in two by a slanted seam. The left half is a
 * racing tyre (progresshub X), the right half a stack of bumper plates (Fit). Both halves are drawn as whole wheels around
 * 0,0 with a radius of 200, so either can turn behind its cut.
 */
export type HubShape = { d: string; fill?: string; stroke?: string; w?: number };

/** How far the seam leans, in degrees: the slant of Race Day's own shapes. */
export const HUB_SEAM = 12;
export const HUB_R = 200;

const n = (x: number) => Math.round(x * 100) / 100;
/** A point `r` out, `deg` clockwise from the top. */
const at = (r: number, deg: number) => `${n(r * Math.sin((deg * Math.PI) / 180))} ${n(-r * Math.cos((deg * Math.PI) / 180))}`;
const disc = (r: number) => `M0 ${-r}A${r} ${r} 0 1 1 0 ${r}A${r} ${r} 0 1 1 0 ${-r}Z`;
const arc = (r: number, from: number, to: number) => `M${at(r, from)}A${r} ${r} 0 ${to - from > 180 ? 1 : 0} 1 ${at(r, to)}`;
const around = (count: number, draw: (deg: number) => string) => Array.from({ length: count }, (_, i) => draw((i * 360) / count)).join("");

const [BLACK, WHITE, CHALK, STEEL] = ["#000000", "#ffffff", "#f4f4f2", "#9aa3ad"];
/** A week of laps on the sidewall, in the timing colours: up, up, not up, up, not up, best ever, not up. */
const [UP, DOWN, BEST] = ["#2fd06b", "#ffd23c", "#bd72ff"];
const LAPS = [UP, UP, DOWN, UP, DOWN, BEST, DOWN];
const LAP_DEG = 180 / LAPS.length;

export const TYRE: HubShape[] = [
  { d: disc(199), fill: "#1b1b1b" },
  // Tread blocks, cut into the edge.
  { d: around(60, (a) => `M${at(202, a)}L${at(188, a + 2.5)}`), stroke: BLACK, w: 3.5 },
  { d: disc(183), stroke: "#333333", w: 2 },
  ...[0, 180].flatMap((half) => LAPS.map((stroke, i) => ({ d: arc(165, HUB_SEAM + half + i * LAP_DEG + 1.6, HUB_SEAM + half + (i + 1) * LAP_DEG - 1.6), stroke, w: 17 }))),
  { d: disc(145), fill: BLACK },
  { d: disc(137), stroke: WHITE, w: 9 },
  // Ten spokes in pairs, placed so the seam cuts none of them at the top.
  { d: around(5, (a) => [a - 3, a + 23].map((s) => `M${at(34, s - 9)}L${at(134, s - 4.6)}L${at(134, s + 4.6)}L${at(34, s + 9)}Z`).join("")), fill: WHITE },
  { d: disc(42), fill: WHITE },
  { d: disc(30), stroke: BLACK, w: 3 },
  // The one centre nut.
  { d: `${around(6, (a) => `${a ? "L" : "M"}${at(17, a)}`)}Z`, fill: BLACK },
];

const plate = (r: number, fill: string): HubShape[] => [
  { d: disc(r), fill },
  { d: disc(r - 2), stroke: "rgba(0,0,0,0.35)", w: 4 },
];
export const PLATES: HubShape[] = [
  ...plate(199, "#1e5bc6"),
  ...plate(177, "#f2c230"),
  ...plate(155, "#2f8f4e"),
  ...plate(133, "#d7262e"),
  // Four hand grips through the front plate; two of them sit whole beside the seam.
  { d: around(4, (a) => arc(97, a + 34, a + 80)), stroke: BLACK, w: 23 },
  { d: disc(60), fill: STEEL },
  { d: disc(58), stroke: "rgba(0,0,0,0.35)", w: 4 },
  { d: around(6, (a) => { const [x, y] = at(44, a + 30).split(" ").map(Number); return `M${n(x - 5)} ${y}a5 5 0 1 0 10 0a5 5 0 1 0 -10 0Z`; }), fill: BLACK },
  // The bar's sleeve, end on.
  { d: disc(30), fill: BLACK },
  { d: disc(25), fill: CHALK },
  { d: disc(12), stroke: STEEL, w: 3 },
];
