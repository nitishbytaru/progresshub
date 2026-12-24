"use client";

import { useEffect } from "react";
import { motion, useSpring, useTransform } from "motion/react";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { CalendarDays, ChevronRight } from "lucide-react";
import type { FitProfile } from "@/lib/fit-nutrition";
import { fmtWeight, fromKg, type Unit } from "@/lib/fit-units";

const W = 340;
const TOP = 34;
const DROP = 20;
const BELL = { w: 116, h: 134 };
const ARM = W / 2 - BELL.w / 2;
const H = TOP + 6 + BELL.h + DROP;
const TILT = (Math.asin(DROP / ARM) * 180) / Math.PI;

/** A kettlebell with a weight on its face. `solid`: yours, in chalk. Dashed when there is no number yet. */
function Bell({ label, value, unit, solid }: { label: string; value: string | null; unit: Unit; solid?: boolean }) {
  const full = solid && value !== null;
  const ink = full ? "var(--rubber)" : "var(--chalk)";
  const edge = full ? "var(--chalk)" : "var(--steel)";
  const body = full ? "var(--chalk)" : value === null ? "var(--rubber)" : "var(--panel-high)";
  const dash = value === null ? "5 5" : undefined;
  const handle = "M29 58L23 27Q20 9 38 9H62Q80 9 77 27L71 58";
  const mid = BELL.w / 2;
  return (
    <>
      <g transform={`scale(${BELL.w / 100})`}>
        <path d={handle} fill="none" stroke={edge} strokeWidth={value === null ? 2 : 12} strokeLinejoin="round" strokeDasharray={dash} />
        {!full && value !== null && <path d={handle} fill="none" stroke={body} strokeWidth={8} strokeLinejoin="round" />}
        <path d="M50 37C79 37 95 55 95 77C95 94 86 107 74 113H26C14 107 5 94 5 77C5 55 21 37 50 37Z" fill={body} stroke={edge} strokeWidth={2} strokeDasharray={dash} />
      </g>
      <g fill={ink} textAnchor="middle">
        <text x={mid} y={68} fontSize={13} fontWeight={700}>{label}</text>
        <text x={mid} y={101} className="font-display font-bold" fontSize={(value?.length ?? 0) > 4 ? 33 : 38}>{value ?? "–"}</text>
        {value !== null && <text x={mid} y={118} fontSize={13} fontWeight={700}>{unit}</text>}
      </g>
    </>
  );
}

/**
 * Now and target as two kettlebells on a balance. The heavier one hangs lower, by more the further apart they are, and the
 * beam comes level when you reach the target. Tapping it opens the goal below.
 */
export function Balance({ kg, profile, unit, perWeek }: { kg: number | null; profile: FitProfile | null; unit: Unit; /** Kilos the daily target really moves in a week. */ perWeek: number }) {
  const reduce = useReducedMotion();
  const target = profile?.target_kg ?? null;
  const both = target !== null && kg !== null;
  const diff = both ? target - kg : 0;
  const left = Math.abs(fromKg(diff, unit));
  const done = both && (left < 0.05 || (profile?.goal === "lose" && diff > 0) || (profile?.goal === "gain" && diff < 0));
  const weeks = both && !done && profile && profile.goal !== "maintain" && perWeek > 0.01 ? Math.ceil(Math.abs(diff) / perWeek) : null;
  // Below zero the left side hangs lower.
  const tilt = done || (kg === null && target === null) ? 0 : !both ? (kg === null ? 1 : -1) : Math.sign(diff) * Math.min(1, 0.35 + Math.abs(diff) / 14);

  // Loose, like a real beam finding its rest.
  const swing = useSpring(0, { stiffness: 46, damping: 5, mass: 1 });
  useEffect(() => {
    if (reduce) swing.jump(tilt);
    else swing.set(tilt);
  }, [tilt, reduce, swing]);
  const now = useTransform(swing, (v) => -v * DROP);
  const then = useTransform(swing, (v) => v * DROP);
  const beam = useTransform(swing, (v) => v * TILT);

  const word = weeks === 1 ? "week" : "weeks";
  const say = kg === null ? "No weigh-in yet" : target === null ? `Now ${fmtWeight(kg, unit)} ${unit}. No target set` : `Now ${fmtWeight(kg, unit)} ${unit}, target ${fmtWeight(target, unit)} ${unit}. ${done ? "Target reached" : `${left.toFixed(1)} ${unit} to ${diff < 0 ? "take off" : "load on"}${weeks === null ? "" : `, about ${weeks} ${word}`}`}`;
  const hang = (x: number, y: typeof now, bell: React.ReactNode) => (
    <motion.g style={{ y }}>
      <rect x={x + BELL.w / 2 - 2} y={TOP} width={4} height={14} fill="var(--steel)" />
      <g transform={`translate(${x} ${TOP + 6})`}>{bell}</g>
    </motion.g>
  );
  return (
    <a href="#goal" aria-label={`${say}. Change your goal`} className="card-in flex min-w-0 flex-col justify-between gap-4 rounded-2xl border border-outline p-4 transition-colors hover:bg-hover sm:p-6" style={{ "--card-i": 1 } as React.CSSProperties}>
      <svg viewBox={`0 0 ${W} ${H}`} className="mx-auto w-full max-w-[440px]" aria-hidden>
        {/* The stand, wider at the foot. */}
        <path d={`M${W / 2 - 4} ${TOP}L${W / 2 - 8} ${H - 10}H${W / 2 + 8}L${W / 2 + 4} ${TOP}Z`} fill="var(--steel)" />
        <path d={`M${W / 2 - 36} ${H}Q${W / 2 - 34} ${H - 12} ${W / 2 - 18} ${H - 12}H${W / 2 + 18}Q${W / 2 + 34} ${H - 12} ${W / 2 + 36} ${H}Z`} fill="var(--steel)" />
        {hang(0, now, <Bell solid label="Now" value={kg === null ? null : fmtWeight(kg, unit)} unit={unit} />)}
        {hang(W - BELL.w, then, <Bell label="Target" value={target === null ? null : fmtWeight(target, unit)} unit={unit} />)}
        <motion.rect x={W / 2 - ARM - 8} y={TOP - 5} width={ARM * 2 + 16} height={10} rx={5} fill="var(--steel)" style={{ rotate: beam }} />
        <circle cx={W / 2} cy={TOP} r={9.5} fill="var(--rubber)" stroke="var(--steel)" strokeWidth={5} />
      </svg>
      <span aria-hidden className="flex items-end justify-between gap-3">
        {!both ? (
          <span className="text-ink-variant">{kg === null ? "No weigh-in yet" : "No target yet"}</span>
        ) : (
          <span className="font-display text-3xl leading-none font-bold">
            {done ? "Target reached" : left.toFixed(1)} {!done && <span className="text-lg text-ink-variant">{unit} to {diff < 0 ? "take off" : "load on"}</span>}
          </span>
        )}
        <span className="flex shrink-0 items-center gap-1 text-sm text-ink-variant">
          {weeks !== null && (
            <>
              <CalendarDays className="size-4" /> ~{weeks} {word}
            </>
          )}
          <ChevronRight className="size-4" />
        </span>
      </span>
    </a>
  );
}
