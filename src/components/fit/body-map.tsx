"use client";

import { Fragment } from "react";
import { PLATE, muscleLabel, type Muscle } from "@/lib/fit-units";

/** One body in its own units. Half of it is drawn, from the middle line outwards, and mirrored. */
const TALL = 256;
const WIDE = 112;
const DELT = "M21 40C32 38 40 45 41 58C41 64 39 67 37 68C33 65 30 60 29 53C28 47 25 43 21 40Z";
const UPPER = "M30.5 65C33 69 36 71.5 39.5 71C43 78 43 88 41.5 95C38 98 34 96 33 92C30 84 29.5 74 30.5 65Z";
const FORE = "M33.5 97C37 100 40 100 42 98C47 107 49 118 49.5 130L44.5 131C39 120 34 109 33.5 97Z";
type Shapes = [Muscle, string[]][];
const FRONT: Shapes = [
  ["shoulders", [DELT]],
  ["chest", ["M1.5 44L20 41.5C25 44 27 49 28 55C28 64 22 71 12 71C7 71 3 69 1.5 67Z"]],
  ["biceps", [UPPER]],
  ["arms", [FORE]],
  ["abs", ["M1.5 73C6 75 10 75 14 74L14.5 83H1.5Z", "M1.5 85H14.5L14 95H1.5Z", "M1.5 97H14L13 108H1.5Z", "M1.5 110H12.5L8 126H1.5Z", "M16 74C20 73 24 70 26.5 66C26 78 23 90 24 107L15 118C14.5 110 16.5 90 16 74Z"]],
  ["legs", ["M25 111C31 128 32 152 27 176C24 179 20 178 18 175C14 160 13 142 14 123Z", "M12 125C12 142 13 160 16 176C12 180 8 179 7 174C4 160 2 145 1.5 130L8 129Z", "M9 190C13 188 20 188 24 190C28 202 25 222 21 240H14C11 225 7 206 9 190Z"]],
];
const BACK: Shapes = [
  ["back", ["M1.5 32L6 34C9 39 15 41 20 42L10 57L1.5 79Z", "M22.5 43C27 50 29 58 29 66C27 78 23 90 19 98L1.5 104V84L12 59Z", "M1.5 107L18.5 101L22 111L1.5 118Z"]],
  ["shoulders", [DELT]],
  ["triceps", [UPPER]],
  ["arms", [FORE]],
  ["legs", ["M1.5 121L23 114C29 122 29 134 24 140C16 145 6 143 1.5 138Z", "M4 146C12 148 20 147 28 141C31 155 29 168 25 180C18 183 11 183 8 180C5 168 4 156 4 146Z", "M8 186C13 189 20 189 26 186C30 198 27 212 22 222C20 232 20 238 20 241H14C13 232 11 224 9 214C6 204 6 194 8 186Z"]],
];
/** Black behind the pieces of a muscle, so a tap on the seam between them still counts. */
const SEAMS: Partial<Record<Muscle, string>> = { chest: "M-1 45H20V70H-1Z", abs: "M-1 73H24V107L9 126H-1Z", back: "M-1 34H8L22 45V110H20L-1 118Z" };

/**
 * A name in one of the four empty corners around a body: beside the head (`top`) or beside the shins. `line` runs from the
 * name"s rule to a spot on the muscle, clear of the hands. x counts from the body"s middle, so it says the side as well.
 */
type Name = { m: Muscle; top: boolean; side: -1 | 1; line: string; x: number; y: number };
const TOP = 25;
const FOOT = 190;
const SIDES: { word: string; shapes: Shapes; names: Name[] }[] = [
  { word: "Front", shapes: FRONT, names: [
    { m: "shoulders", top: true, side: -1, line: `M-15 ${TOP}H-52M-35 ${TOP}V52`, x: -35, y: 52 },
    { m: "chest", top: true, side: 1, line: `M15 ${TOP}H38M24 ${TOP}L15 56`, x: 15, y: 56 },
    { m: "biceps", top: false, side: -1, line: `M-29 ${FOOT}H-53.5V96L-38 84`, x: -38, y: 84 },
    { m: "abs", top: false, side: 1, line: `M46 ${FOOT}H35V116L21 98`, x: 21, y: 98 },
  ] },
  { word: "Back", shapes: BACK, names: [
    { m: "back", top: true, side: -1, line: `M-15 ${TOP}H-35M-24 ${TOP}L-15 66`, x: -15, y: 66 },
    { m: "triceps", top: true, side: 1, line: `M15 ${TOP}H47V74L38 84`, x: 38, y: 84 },
    { m: "arms", top: false, side: -1, line: `M-29 ${FOOT}H-53.5V126L-44 114`, x: -44, y: 114 },
    { m: "legs", top: false, side: 1, line: `M50 ${FOOT}H34L20 162`, x: 20, y: 162 },
  ] },
];

const pct = (n: number, of: number) => `${((n / of) * 100).toFixed(2)}%`;
const BODY = "var(--panel-high)";

/**
 * What are you training: two bodies to tap, the front on the left and the back on the right. Picked muscles fill with their
 * plate colour on both. The eight names stand around them on lines, as on an anatomy chart; they do the same, and are what the
 * keyboard and screen readers use. Coach's muscles for today have a chalk edge. Same drawing as `mobile/src/body-map.tsx`.
 */
export function BodyMap({ picked, coach, onToggle }: { picked: Muscle[]; coach: Muscle[]; onToggle: (m: Muscle) => void }) {
  const half = (front: boolean, shapes: Shapes, dir: 1 | -1) => (
    <g transform={`scale(${dir} 1)`}>
      <path d="M-0.3 2A11 14 0 0 1 -0.3 30Z" fill={BODY} />
      <path d={front ? "M-0.3 27L6 26V34C9 38 14 39 19 40L-0.3 42Z" : "M-0.3 27L6 26V32L-0.3 30Z"} fill={BODY} />
      <ellipse cx={48.5} cy={139} rx={4} ry={7} fill={BODY} />
      {front && <ellipse cx={16.5} cy={183.5} rx={6.5} ry={4} fill={BODY} />}
      <path d="M13 243H21.5L27 252H12Z" fill={BODY} />
      {shapes.map(([m, paths]) => (
        <g key={m} onClick={() => onToggle(m)} className="group/m cursor-pointer">
          {SEAMS[m] && <path d={SEAMS[m]} fill="var(--rubber)" />}
          {paths.map((d) => (
            <Fragment key={d}>
              <path d={d} fill={BODY} />
              <path
                d={d}
                fill={PLATE[m].fill}
                stroke={!picked.includes(m) && coach.includes(m) ? "var(--chalk)" : "none"}
                strokeWidth={1}
                className={`transition-[fill-opacity] duration-200 ${picked.includes(m) ? "[fill-opacity:1]" : "[fill-opacity:0.32] group-hover/m:[fill-opacity:0.55]"}`}
              />
            </Fragment>
          ))}
        </g>
      ))}
    </g>
  );
  return (
    <div role="group" aria-label="Muscles trained" className="my-auto flex w-full justify-center gap-2 sm:gap-16 md:my-0">
      {SIDES.map(({ word, shapes, names }) => (
        <div key={word} className="w-[min(calc(50%-0.25rem),max(10rem,calc((100dvh-17rem)*0.4375)))]">
          <p aria-hidden className="h-7 text-center text-[0.8125rem] text-ink-variant">{word}</p>
          <div className="relative">
            <svg viewBox={`${-WIDE / 2} 0 ${WIDE} ${TALL}`} className="block w-full overflow-visible" aria-hidden>
              {half(word === "Front", shapes, -1)}
              {half(word === "Front", shapes, 1)}
              <g className="pointer-events-none">
                {names.map(({ m, line, x, y }) => {
                  const on = picked.includes(m);
                  return (
                    <Fragment key={m}>
                      <path d={line} fill="none" stroke="var(--rubber)" strokeWidth={2.6} />
                      <path d={line} fill="none" stroke={PLATE[m].fill} strokeWidth={on ? 1.4 : 0.9} strokeLinejoin="round" />
                      <circle cx={x} cy={y} r={2.1} fill={on ? "var(--chalk)" : PLATE[m].fill} stroke="var(--rubber)" strokeWidth={0.9} />
                    </Fragment>
                  );
                })}
              </g>
            </svg>
            {names.map(({ m, top, side }) => {
              const on = picked.includes(m);
              const plan = !on && coach.includes(m);
              return (
                <button
                  key={m}
                  type="button"
                  role="checkbox"
                  aria-checked={on}
                  aria-label={`${muscleLabel(m)}${plan ? ", in Coach's plan for today" : ""}`}
                  onClick={() => onToggle(m)}
                  style={{ [side < 0 ? "right" : "left"]: pct(WIDE / 2 + (top ? 15 : 30), WIDE), ...(top ? { bottom: pct(TALL - TOP + 1.5, TALL) } : { top: pct(FOOT + 1.5, TALL) }) }}
                  className={`absolute flex min-h-12 min-w-12 flex-col ${top ? "justify-end" : "justify-start"} ${side < 0 ? "items-end" : "items-start"} px-0.5 font-display text-base leading-tight font-bold uppercase transition-colors sm:text-lg sm:leading-tight ${on ? "text-ink" : "text-ink-variant hover:text-ink"}`}
                >
                  {muscleLabel(m)}
                  {plan && <span className="font-sans text-[0.6875rem] font-medium text-ink-variant normal-case">Coach</span>}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
