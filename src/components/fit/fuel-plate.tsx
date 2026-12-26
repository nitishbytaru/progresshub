"use client";

import { useEffect, useId, useRef } from "react";
import { animate, motion } from "motion/react";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import type { Targets } from "@/lib/fit-nutrition";
import { FitWindow } from "./fit-window";
import { Shaker } from "./shaker";

type Totals = { kcal: number; protein: number; carbs: number; fiber: number };
type Key = keyof Totals;

/**
 * The rings, outside in. Each has its own colour (CSS vars in fit.css) and sweeps 300°; the 60° gap at
 * the top-left carries its name, written along the curve in the ring's colour.
 */
const RINGS: { k: Key; label: string; tile: string; r: number; w: number; color: string; unit: string }[] = [
  { k: "kcal", label: "KCAL", tile: "Calories", r: 86, w: 9, color: "var(--macro-kcal)", unit: "" },
  { k: "protein", label: "PROTEIN", tile: "Protein", r: 74.5, w: 8, color: "var(--macro-protein)", unit: "g" },
  { k: "carbs", label: "CARBS", tile: "Carbs", r: 64, w: 8, color: "var(--macro-carbs)", unit: "g" },
  { k: "fiber", label: "FIBER", tile: "Fiber", r: 53.5, w: 8, color: "var(--macro-fiber)", unit: "g" },
];
const SWEEP = 300; // degrees of each ring used for the value
const C = 100; // centre
const spring = { type: "spring", stiffness: 90, damping: 18, mass: 0.9 } as const;

const pt = (r: number, deg: number) => {
  const a = (deg * Math.PI) / 180;
  return `${(C + r * Math.cos(a)).toFixed(2)} ${(C + r * Math.sin(a)).toFixed(2)}`;
};
/** Clockwise arc from 12 o'clock (−90°) through `sweep` degrees. */
const arc = (r: number, sweep: number) => `M ${pt(r, -90)} A ${r} ${r} 0 ${sweep > 180 ? 1 : 0} 1 ${pt(r, -90 + sweep)}`;
/** The label path: through the gap, from the end of the sweep back up toward 12 o'clock. */
const gap = (r: number) => `M ${pt(r, -90 + SWEEP + 5)} A ${r} ${r} 0 0 1 ${pt(r, 265)}`;

/** Rolls a number from its last value to the new one (no roll on first paint or under reduced motion). */
function Roll({ to }: { to: number }) {
  const reduce = useReducedMotion();
  const el = useRef<HTMLSpanElement>(null);
  const prev = useRef(to);
  useEffect(() => {
    const node = el.current;
    const from = prev.current;
    prev.current = to;
    if (reduce || !node || from === to) return;
    const c = animate(from, to, { duration: 0.7, ease: [0.16, 1, 0.3, 1], onUpdate: (v) => (node.textContent = String(Math.round(v))) });
    return () => c.stop();
  }, [to, reduce]);
  return <span ref={el}>{Math.round(to)}</span>;
}

/**
 * The day's fuel as a bumper plate: four named rings filling toward their targets (calories over target run on as a dashed
 * inner lap), what is left in the hub, protein under it. Every other number is in `MacroWindow`, a press away.
 */
export function FuelPlate({ totals, targets }: { totals: Totals; targets: Targets | null }) {
  const uid = useId().replace(/:/g, "");
  const frac = (k: Key) => {
    const t = targets?.[k];
    if (t) return Math.max(0, totals[k] / t);
    return totals[k] > 0 ? 1 : 0; // no targets: a full ring just means "eaten some"
  };
  const left = targets ? Math.round(targets.kcal - totals.kcal) : null;
  const over = left !== null && left < 0;
  const ticks = Array.from({ length: 24 }, (_, i) => i * 15);

  return (
    <div className="flex flex-col items-center gap-5">
      <div className="relative shrink-0">
        <svg
          viewBox="0 0 200 200"
          className="size-[min(19rem,78vw)] lg:size-[22rem]"
          role="img"
          aria-label={
            targets
              ? `${Math.round(totals.kcal)} of ${targets.kcal} kcal, ${over ? `${-left!} over` : `${left} left`}. Protein ${Math.round(totals.protein)} of ${targets.protein} g, carbs ${Math.round(totals.carbs)} of ${targets.carbs} g, fiber ${Math.round(totals.fiber)} of ${targets.fiber} g.`
              : `${Math.round(totals.kcal)} kcal, ${Math.round(totals.protein)} g protein, ${Math.round(totals.carbs)} g carbs, ${Math.round(totals.fiber)} g fiber`
          }
        >
          <defs>
            {RINGS.map((g) => (
              <path key={g.k} id={`${uid}-${g.k}`} d={gap(g.r)} />
            ))}
          </defs>
          {/* Plate body and moulded rim notches. */}
          <circle cx={C} cy={C} r="99" fill="var(--panel-high)" />
          <circle cx={C} cy={C} r="99" fill="none" stroke="#000" strokeOpacity="0.35" strokeWidth="2" />
          {ticks.map((a) => (
            <line key={a} x1={C} y1="3" x2={C} y2={a % 90 === 0 ? 9 : 6} stroke="var(--outline)" strokeWidth={a % 90 === 0 ? 1.6 : 0.8} transform={`rotate(${a} ${C} ${C})`} />
          ))}

          {RINGS.map((g, i) => {
            const f = frac(g.k);
            return (
              <g key={g.k}>
                {/* Track, value, and the name in the gap. */}
                <path d={arc(g.r, SWEEP)} fill="none" stroke="var(--track)" strokeWidth={g.w} strokeLinecap="round" />
                <motion.path
                  d={arc(g.r, SWEEP)}
                  fill="none"
                  stroke={g.color}
                  strokeWidth={g.w}
                  strokeLinecap="round"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: Math.min(1, f), opacity: f > 0 ? 1 : 0 }}
                  transition={{ ...spring, delay: 0.08 * i }}
                />
                {g.k === "kcal" && over && (
                  <motion.path
                    d={arc(g.r - 6.2, SWEEP)}
                    fill="none"
                    stroke={g.color}
                    strokeWidth="2"
                    strokeDasharray="3 3"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: Math.min(1, f - 1) }}
                    transition={spring}
                  />
                )}
                <text
                  fill={g.color}
                  fontSize={g.k === "kcal" ? 7.4 : 6.8}
                  fontWeight="800"
                  letterSpacing="0.6"
                  dominantBaseline="central"
                  style={{ fontFamily: "var(--font-archivo)" }}
                >
                  <textPath href={`#${uid}-${g.k}`} startOffset="50%" textAnchor="middle">
                    {g.label}
                  </textPath>
                </text>
              </g>
            );
          })}

          {/* Hub. */}
          <circle cx={C} cy={C} r="46" fill="var(--background)" stroke="var(--outline)" strokeWidth="1" />
        </svg>
        <div className="pointer-events-none absolute inset-0 grid place-items-center">
          <div className="flex flex-col items-center leading-none">
            <span className="font-display text-[3.25rem] font-bold lg:text-6xl tabular-nums">
              <Roll to={left === null ? totals.kcal : Math.abs(left)} />
            </span>
            <span className="mt-1 text-sm font-bold text-ink-variant">
              {left === null ? "kcal eaten" : over ? "kcal over" : "kcal left"}
            </span>
          </div>
        </div>
      </div>

      <p className="flex items-center gap-2 text-[0.9375rem] text-ink-variant">
        <span className="size-2 rounded-full bg-macro-protein" aria-hidden />
        {!targets ? `${Math.round(totals.protein)} g protein` : targets.protein > totals.protein ? `${Math.round(targets.protein - totals.protein)} g protein left` : "Protein done"}
      </p>
    </div>
  );
}

/** Behind the plate: every macro as a shaker filling to its target, with what is left. */
export function MacroWindow({ totals, targets, onClose }: { totals: Totals; targets: Targets | null; onClose: () => void }) {
  return (
    <FitWindow title="Macros" onClose={onClose} className="sm:max-w-lg">
      <ul className="grid grid-cols-4 gap-3">
        {RINGS.map((g, i) => {
          const goal = targets?.[g.k];
          const left = goal === undefined ? null : Math.round(goal - totals[g.k]);
          const word = left === null ? "eaten" : left < 0 ? "over" : "left";
          return (
            <li key={g.k} className="flex min-w-0 flex-col items-center leading-none">
              <Shaker share={goal === undefined ? null : totals[g.k] / Math.max(1, goal)} color={g.color} i={i} />
              <span className="mt-3.5 font-display text-[1.0625rem] font-bold uppercase" style={{ color: g.color }}>
                {g.tile}
              </span>
              <span className="mt-1.5 font-display text-[2rem] font-bold tabular-nums">{Math.abs(left ?? Math.round(totals[g.k]))}</span>
              <span className="mt-1 text-[0.8125rem] text-ink-variant">{g.unit ? `${g.unit} ${word}` : word}</span>
              {goal !== undefined && (
                <span className="mt-2 font-display text-[0.9375rem] font-bold text-ink-variant tabular-nums">
                  {Math.round(totals[g.k])}/{Math.round(goal)}
                </span>
              )}
            </li>
          );
        })}
      </ul>
      {targets && <p className="text-center text-[0.8125rem] text-ink-variant">Estimates, not medical advice</p>}
    </FitWindow>
  );
}
