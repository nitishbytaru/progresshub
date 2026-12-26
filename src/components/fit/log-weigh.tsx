"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useMotionValueEvent, useSpring, useTransform } from "motion/react";
import { ArrowLeftRight, Minus, Plus, Scale } from "lucide-react";
import type { FitLog } from "@/lib/fit-stats";
import { fmtWeight, fromKg, parseWeight, unitRange, type Unit } from "@/lib/fit-units";
import type { FlowGoal } from "@/lib/fit-verdict";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { FitButton, FitWindow } from "./fit-window";
import { Tri, goalDir, toneColor } from "./tri";

const TICK = 9;
/** Marks drawn each side of the needle. */
const REACH = 34;

/**
 * A scale's dial: drag it sideways (or use the arrow keys, or a sideways wheel) and the ruler rolls under the needle in 0.1
 * steps. The last weigh-in is marked on it, the way from there to now coloured.
 */
function Dial({ value, unit, min, max, last, onChange }: { value: number; unit: Unit; min: number; max: number; last: { at: number; day: string; tone: string } | null; onChange: (v: number) => void }) {
  const reduce = useReducedMotion();
  const at = Math.round(value * 10);
  // The ruler follows the value on a spring, so the buttons and typing roll it too.
  const pos = useSpring(at, { stiffness: 260, damping: 30 });
  const [mid, setMid] = useState(at);
  useEffect(() => {
    if (reduce) pos.jump(at);
    else pos.set(at);
  }, [at, pos, reduce]);
  useMotionValueEvent(pos, "change", (v) => setMid(Math.round(v)));
  const x = useTransform(pos, (v) => -v * TICK);
  const drag = useRef<{ x: number; at: number } | null>(null);
  const set = (t: number) => onChange(Math.min(max, Math.max(min, t / 10)));
  // Out of sight, the last weigh-in waits at the ruler's edge.
  const was = last && Math.min(mid + REACH, Math.max(mid - REACH, Math.round(last.at * 10)));
  return (
    <div
      role="slider"
      tabIndex={0}
      aria-label="Scale"
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={value}
      aria-valuetext={`${value.toFixed(1)} ${unit}`}
      onKeyDown={(e) => {
        const step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
        if (!step) return;
        e.preventDefault();
        set(at + step * (e.shiftKey ? 10 : 1));
      }}
      onWheel={(e) => Math.abs(e.deltaX) > Math.abs(e.deltaY) && set(at + Math.round(e.deltaX / TICK))}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current = { x: e.clientX, at };
      }}
      onPointerMove={(e) => {
        if (!drag.current) return;
        const t = drag.current.at + Math.round((drag.current.x - e.clientX) / TICK);
        if (t !== at) set(t);
      }}
      onPointerUp={() => (drag.current = null)}
      onPointerCancel={() => (drag.current = null)}
      className="relative h-28 min-w-0 flex-1 cursor-ew-resize touch-none overflow-hidden rounded-2xl border border-outline select-none"
    >
      <motion.div className="absolute inset-y-0 left-1/2" style={{ x }} aria-hidden>
        {Array.from({ length: REACH * 2 + 1 }, (_, i) => mid + i - REACH).map((t) => {
          const major = t % 10 === 0;
          return (
            <span key={t} className="absolute bottom-2.5 flex -translate-x-1/2 flex-col items-center" style={{ left: t * TICK }}>
              {major && <span className="absolute bottom-10 font-display text-base leading-none font-bold text-ink-variant tabular-nums">{t / 10}</span>}
              <span className={`block w-px ${major ? "h-8 bg-ink" : t % 5 === 0 ? "h-5 bg-ink-variant" : "h-3 bg-ink-subtle"}`} />
            </span>
          );
        })}
        {last && was !== null && (
          <>
            <span className="absolute bottom-0 h-2" style={{ left: Math.min(was, at) * TICK, width: Math.abs(at - was) * TICK, background: last.tone }} />
            <span className="absolute top-7 bottom-0 -ml-px border-l-2 border-dashed" style={{ left: was * TICK, borderColor: last.tone }} />
            <span className="absolute top-2 -translate-x-1/2 text-[0.8125rem] leading-4 font-bold whitespace-nowrap text-ink-variant" style={{ left: was * TICK }}>{last.day}</span>
          </>
        )}
      </motion.div>
      <span className="absolute bottom-0 left-1/2 h-13 w-1 -translate-x-1/2 rounded-full bg-ink" aria-hidden />
    </div>
  );
}

/** The scale: a big number that can be typed, the ruler under it, then the change since last time beside the button that saves. */
export function WeighWindow({ start, unit, prev, prevDay, goal, onUnit, onWeigh, onClose }: { start: number | null; unit: Unit; prev: FitLog | null; prevDay: string; goal: FlowGoal | null; onUnit: (u: Unit) => void; onWeigh: (kg: number) => void; onClose: () => void }) {
  const [text, setText] = useState(() => fmtWeight(start ?? 70, unit));
  const [touched, setTouched] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const parsed = parseWeight(text, unit);
  const kg = "kg" in parsed ? parsed.kg : null;
  const value = Math.round(fromKg(kg ?? start ?? 70, unit) * 10) / 10;
  const { min, max } = unitRange(unit);
  const other: Unit = unit === "kg" ? "lb" : "kg";
  const dir = goalDir(goal);
  const deltaKg = kg !== null && prev ? Math.round((kg - prev.kg) * 10) / 10 : null;
  const delta = deltaKg === null ? null : fromKg(deltaKg, unit);
  const type = (v: string) => {
    setNote(null);
    setTouched(true);
    setText(v);
  };
  const move = (d: number) => type(Math.min(max, Math.max(min, Math.round(value * 10 + d) / 10)).toFixed(1));
  // Untouched, the exact weight counts, not its rounded text.
  const save = () => (kg === null ? setNote("error" in parsed ? parsed.error : null) : onWeigh(!touched && start !== null ? start : kg));
  const step = "grid size-12 shrink-0 place-items-center rounded-full border border-outline hover:border-ink hover:bg-hover";
  return (
    <FitWindow title="Weigh in" onClose={onClose} className="sm:max-w-lg">
      <div className="flex items-center justify-center gap-3">
        <input
          autoFocus
          aria-label={`Body weight in ${unit}`}
          inputMode="decimal"
          enterKeyHint="done"
          autoComplete="off"
          value={text}
          placeholder="0.0"
          onFocus={(e) => e.currentTarget.select()}
          onKeyDown={(e) => e.key === "Enter" && save()}
          onChange={(e) => type(e.target.value.replace(/[^\d.,]/g, "").slice(0, 6))}
          className="w-[2.6em] rounded-xl bg-transparent text-center font-display text-8xl leading-none font-bold tabular-nums outline-none placeholder:text-ink-subtle focus-visible:outline-2 focus-visible:outline-outline max-[359px]:text-7xl"
        />
        <button
          type="button"
          aria-label={`Unit: ${unit}. Change to ${other}`}
          onClick={() => {
            if (kg !== null) setText(fmtWeight(touched || start === null ? kg : start, other));
            onUnit(other);
          }}
          className="flex h-12 items-center gap-1.5 rounded-full border border-outline px-4 font-bold hover:border-ink hover:bg-hover"
        >
          {unit} <ArrowLeftRight className="size-3.5 text-ink-variant" aria-hidden />
        </button>
      </div>
      <div className="flex items-center gap-2">
        <button type="button" aria-label={`0.1 ${unit} less`} onClick={() => move(-1)} className={step}>
          <Minus className="size-5" aria-hidden />
        </button>
        <Dial key={unit} value={value} unit={unit} min={min} max={max} last={prev && { at: Math.round(fromKg(prev.kg, unit) * 10) / 10, day: prevDay, tone: toneColor(delta ?? 0, dir) }} onChange={(v) => type(v.toFixed(1))} />
        <button type="button" aria-label={`0.1 ${unit} more`} onClick={() => move(1)} className={step}>
          <Plus className="size-5" aria-hidden />
        </button>
      </div>
      {note && (
        <p role="alert" className="text-sm font-bold">
          {note}
        </p>
      )}
      <div className="flex items-center gap-4">
        {delta !== null && (
          <p className="flex min-w-26 items-center gap-2 font-display leading-none font-bold tabular-nums">
            <span className="text-lg">{delta ? <Tri d={delta} dir={dir} /> : "="}</span>
            <span className="text-[2.125rem]">
              {Math.abs(delta).toFixed(1)} <span className="text-base text-ink-variant">{unit}</span>
            </span>
            <span className="sr-only">{delta > 0 ? "up" : delta < 0 ? "down" : "no change"} since {prevDay}</span>
          </p>
        )}
        <FitButton label="Weigh in" onPress={save} />
      </div>
    </FitWindow>
  );
}

/** The day's weight. Dashed until you weigh in: before, between or after exercises, it never gets in the way. */
export function WeightBadge({ kg, unit, onPress }: { kg: number | null; unit: Unit; onPress: () => void }) {
  return (
    <button
      type="button"
      aria-label={kg === null ? "Weigh in. Not done yet" : `Weight ${fmtWeight(kg, unit)} ${unit}. Change it`}
      title={kg === null ? "Weigh in" : undefined}
      onClick={onPress}
      className={`flex h-12 min-w-12 items-center justify-center gap-2 rounded-full border transition-colors hover:bg-hover ${kg === null ? "border-dashed border-ink" : "border-outline px-3.5 hover:border-ink"}`}
    >
      <Scale className={kg === null ? "size-5.5" : "size-4.5"} aria-hidden />
      {kg !== null && (
        <span className="font-display text-xl leading-none font-bold whitespace-nowrap tabular-nums">
          {fmtWeight(kg, unit)} <span className="text-sm text-ink-variant">{unit}</span>
        </span>
      )}
    </button>
  );
}
