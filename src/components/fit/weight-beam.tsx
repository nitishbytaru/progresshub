"use client";

import { motion } from "motion/react";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { useWidth } from "@/lib/use-width";

const EDGE = 22;
const BEAM = { y: 24, h: 26 };
const POISE = 30;
const BEAM_H = 84;

/** Marks at least 7 px apart, numbers at least 44, and every number on a mark. */
function steps(px: number) {
  const mark = [0.5, 1, 2, 5, 10].find((s) => s * px >= 7) ?? 20;
  return { mark, number: [1, 2, 5, 10, 20, 50].find((s) => s * px >= 44 && s % mark === 0) ?? 100 };
}

/**
 * A balance scale's beam. The sliding weight stands on today's body weight, having come from where it was 30 days ago; that
 * stretch is coloured. The goal is marked under the beam. All numbers are in the unit on screen. As `mobile/src/weight-beam.tsx`.
 */
export function WeightBeam({ now, was, goal, tone }: { now: number; was: number | null; goal: number | null; tone: string }) {
  const [box, width] = useWidth<HTMLSpanElement>();
  const reduce = useReducedMotion();
  const all = [now, was ?? now, goal ?? now];
  const lo = Math.min(...all);
  const hi = Math.max(...all);
  const span = Math.max(4, (hi - lo) * 1.1);
  const first = (lo + hi - span) / 2;
  const px = Math.max(1, width - EDGE * 2) / span;
  const x = (v: number) => EDGE + (v - first) * px;
  const { mark, number } = steps(px);
  const from = Math.ceil((first - EDGE / 2 / px) / mark);
  const marks = Array.from({ length: Math.floor((first + span + EDGE / 2 / px) / mark) - from + 1 }, (_, i) => (from + i) * mark);
  const end = BEAM.y + BEAM.h;
  // The goal's label is wider than a number, and stays inside the card.
  const goalX = goal === null ? 0 : Math.min(width - 32, Math.max(32, x(goal)));
  return (
    <span ref={box} className="block w-full" style={{ height: BEAM_H }} aria-hidden>
      {width > 0 && (
        <svg width={width} height={BEAM_H} className="block font-display font-bold">
          <rect y={BEAM.y} width={width} height={BEAM.h} rx={5} fill="var(--steel)" />
          <rect x={1.5} y={BEAM.y + 1.5} width={width - 3} height={BEAM.h - 3} rx={4} fill="none" stroke="rgb(0 0 0 / 0.25)" strokeWidth={3} />
          {marks.map((v) => (
            <line key={v} x1={x(v)} x2={x(v)} y1={BEAM.y + 3} y2={BEAM.y + (v % number === 0 ? 16 : 10)} stroke="#000" strokeOpacity={0.75} strokeWidth={v % number === 0 ? 2 : 1.25} />
          ))}
          {was !== null && was !== now && <line x1={x(was)} x2={x(now)} y1={end - 5} y2={end - 5} stroke={tone} strokeWidth={6} strokeLinecap="round" />}
          {goal !== null && <line x1={x(goal)} x2={x(goal)} y1={BEAM.y} y2={end + 8} stroke="var(--chalk)" strokeWidth={3} />}
          {marks
            .filter((v) => v % number === 0 && x(v) > 10 && x(v) < width - 10 && (goal === null || Math.abs(x(v) - goalX) > 44))
            .map((v) => (
              <text key={v} x={x(v)} y={BEAM_H - 6} fill="var(--chalk-variant)" fontSize={15} textAnchor="middle">{v}</text>
            ))}
          {goal !== null && <text x={goalX} y={BEAM_H - 6} fill="var(--chalk)" fontSize={17} textAnchor="middle">Goal {goal}</text>}
          {/* The sliding weight: its knob, its block, and the slit that reads the beam. */}
          <motion.g initial={reduce ? false : { x: x(was ?? now) - POISE / 2 }} animate={{ x: x(now) - POISE / 2 }} transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 110, damping: 15, delay: 0.25 }}>
            <circle cx={POISE / 2} cy={7} r={5} fill="var(--rubber)" stroke="var(--chalk)" strokeWidth={3} />
            <rect x={1.5} y={13.5} width={POISE - 3} height={47} rx={6} fill="var(--chalk)" stroke="var(--rubber)" strokeWidth={3} />
            <line x1={POISE / 2} x2={POISE / 2} y1={22} y2={52} stroke="var(--rubber)" strokeWidth={3} strokeLinecap="round" />
          </motion.g>
        </svg>
      )}
    </span>
  );
}

const C = 150;
const RIM = 143;
/** The face runs from half past seven to half past four; the gap at the bottom holds the day. */
const SWEEP = 270;
const xy = (r: number, deg: number): [number, number] => [C + r * Math.sin((deg * Math.PI) / 180), C - r * Math.cos((deg * Math.PI) / 180)];
const p = (r: number, deg: number) => xy(r, deg).map((n) => n.toFixed(2)).join(" ");
const arc = (r: number, from: number, to: number) => {
  const [a, b] = from < to ? [from, to] : [to, from];
  return `M${p(r, a)}A${r} ${r} 0 ${b - a > 180 ? 1 : 0} 1 ${p(r, b)}`;
};

/**
 * A gym scale's round face. The needle points at `now`, having swung over from `start`; that stretch of the rim is coloured.
 * The goal is the chalk mark and number. Every weight is in the unit on screen. As `mobile/src/weight-dial.tsx`.
 */
export function WeightDial({ now, start, goal, tone, children }: { now: number; start: number; goal: number | null; tone: string; children: React.ReactNode }) {
  const reduce = useReducedMotion();
  const fit = [now, start, goal ?? now];
  const lo = Math.min(...fit);
  const hi = Math.max(...fit);
  const span = Math.max(4, (hi - lo) * 1.16);
  const first = (lo + hi - span) / 2;
  const at = (v: number) => ((v - first) / span - 0.5) * SWEEP;
  const step = [1, 2, 5, 10, 20].find((s) => span / s <= 9) ?? 50;
  const mark = step / (step === 1 ? 2 : step === 2 ? 4 : 5);
  const marks = Array.from({ length: Math.floor((first + span) / mark) - Math.ceil(first / mark) + 1 }, (_, i) => (Math.ceil(first / mark) + i) * mark);
  return (
    <div className="relative mx-auto aspect-[10/9] w-full max-w-80">
      <svg viewBox="0 0 300 270" className="size-full font-display font-bold" aria-hidden>
        <path d={arc(RIM - 13, -SWEEP / 2, SWEEP / 2)} fill="none" stroke="var(--panel-high)" strokeWidth={26} />
        <path d={arc(RIM, -SWEEP / 2, SWEEP / 2)} fill="none" stroke="var(--steel)" strokeWidth={5} strokeLinecap="round" />
        {start !== now && <path d={arc(RIM, at(start), at(now))} fill="none" stroke={tone} strokeWidth={9} strokeLinecap="round" />}
        {marks.map((v) => {
          const big = v % step === 0;
          const [x1, y1] = xy(RIM - 6, at(v));
          const [x2, y2] = xy(RIM - (big ? 22 : 14), at(v));
          return <line key={v} x1={x1} y1={y1} x2={x2} y2={y2} stroke="var(--steel)" strokeWidth={big ? 3 : 1.5} />;
        })}
        {marks
          .filter((v) => v % step === 0 && (goal === null || Math.abs(at(v) - at(goal)) > 20))
          .map((v) => {
            const [x, y] = xy(RIM - 38, at(v));
            return <text key={v} x={x} y={y + 6} fill="var(--chalk-variant)" fontSize={17} textAnchor="middle">{v}</text>;
          })}
        {goal !== null && (
          <>
            <path d={`M${p(RIM + 3, at(goal))}L${p(RIM - 26, at(goal))}`} stroke="var(--chalk)" strokeWidth={5} strokeLinecap="round" />
            <text x={xy(RIM - 42, at(goal))[0]} y={xy(RIM - 42, at(goal))[1] + 4} fill="var(--chalk)" fontSize={23} textAnchor="middle">{goal}</text>
            <text x={xy(RIM - 42, at(goal))[0]} y={xy(RIM - 42, at(goal))[1] + 19} fill="var(--chalk-variant)" fontSize={13} textAnchor="middle">goal</text>
          </>
        )}
        <motion.g style={{ originX: "150px", originY: "150px", transformBox: "view-box" }} initial={reduce ? false : { rotate: at(start) }} animate={{ rotate: at(now) }} transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 90, damping: 13, delay: 0.2 }}>
          <polygon points="150,3 141,30 159,30" fill="var(--chalk)" stroke="var(--rubber)" strokeWidth={3} strokeLinejoin="round" />
        </motion.g>
      </svg>
      <div className="absolute inset-x-[18%] top-[31%] bottom-0 flex flex-col items-center justify-between">{children}</div>
    </div>
  );
}
