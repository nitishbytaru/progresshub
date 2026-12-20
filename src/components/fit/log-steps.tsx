"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, animate, motion, useMotionValueEvent, useReducedMotion, useSpring, useTransform } from "motion/react";
import { Minus, Moon, Plus } from "lucide-react";
import type { Mood, WeightVerdict } from "@/lib/fit-mascot";
import type { Unit } from "@/lib/fit-units";
import { Dumbo } from "./dumbo";
import { Tri, type GoalDir } from "./tri";

/**
 * The steps along the top. Each bar fills with what has really been entered (0 to 1), never with how far you have
 * walked; the open step is the outlined one. Every step can be tapped, in any order.
 */
export function StepBar({ steps, at, onGo }: { steps: { name: string; fill: number }[]; at: number; onGo: (i: number) => void }) {
  const reduce = useReducedMotion();
  return (
    <ol aria-label="Steps" className="flex shrink-0 gap-2 px-4 pt-1 sm:px-6">
      {steps.map(({ name, fill }, i) => (
        <li key={name} className="flex-1">
          <button
            type="button"
            aria-current={i === at ? "step" : undefined}
            title={fill >= 1 ? "Done" : fill > 0 ? `${Math.round(fill * 100)}% done` : "Not filled in"}
            onClick={() => onGo(i)}
            className={`flex h-12 w-full flex-col justify-center gap-1.5 rounded-lg text-xs font-bold transition-colors ${i === at ? "text-ink" : "text-ink-variant hover:text-ink"}`}
          >
            <span className={`h-2 w-full overflow-hidden rounded-full bg-track outline-2 outline-offset-2 ${i === at ? "outline-ink" : "outline-transparent"}`} aria-hidden>
              <motion.span
                data-fill={fill.toFixed(2)}
                className="block h-full origin-left rounded-full bg-ink"
                initial={false}
                animate={{ width: `${Math.round(Math.min(1, fill) * 100)}%` }}
                transition={reduce ? { duration: 0 } : { duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              />
            </span>
            {name}
          </button>
        </li>
      ))}
    </ol>
  );
}

/** Dumbo and what he says. Large while a question is asked, beside the sets once there is a table to fill in. */
export function DumboSays({ mood, tint, text, small }: { mood: Mood; tint: string; text: string; small: boolean }) {
  const reduce = useReducedMotion();
  const [blink, setBlink] = useState(false);
  useEffect(() => {
    if (reduce) return;
    let shut: ReturnType<typeof setTimeout>;
    const t = setInterval(() => {
      setBlink(true);
      shut = setTimeout(() => setBlink(false), 140);
    }, 3800);
    return () => {
      clearInterval(t);
      clearTimeout(shut);
    };
  }, [reduce]);
  return (
    <div
      data-dumbo={mood}
      className={`flex shrink-0 items-center px-4 sm:px-6 ${small ? "gap-4 py-2" : "flex-col gap-2 pt-3 [@media(max-height:700px)]:flex-row [@media(max-height:700px)]:gap-4 [@media(max-height:700px)]:pt-1"}`}
    >
      <Dumbo
        mood={mood}
        tint={tint}
        blink={blink}
        size={170}
        className={`h-auto shrink-0 transition-[width] duration-300 motion-reduce:transition-none ${small ? "w-20" : "w-[170px] [@media(max-height:700px)]:w-24"}`}
      />
      <div aria-live="polite" className={`grid min-h-11 min-w-0 items-center ${small ? "flex-1" : "max-w-sm [@media(max-height:700px)]:flex-1"}`}>
        <AnimatePresence mode="wait" initial={false}>
          <motion.p
            key={text}
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: reduce ? 0 : -6 }}
            transition={{ duration: 0.18 }}
            className={`w-fit rounded-2xl border border-outline-variant px-4 py-2 font-semibold ${small ? "text-sm" : "text-center text-base [@media(max-height:700px)]:text-left [@media(max-height:700px)]:text-sm"}`}
          >
            {text}
          </motion.p>
        </AnimatePresence>
      </div>
    </div>
  );
}

/** Gym or rest: two big plates. Picking one moves on by itself. */
export function GymStep({ gym, gymDay, onPick }: { gym: boolean | null; gymDay: number; onPick: (g: boolean) => void }) {
  return (
    <div role="radiogroup" aria-label="Gym or rest day" className="grid grid-cols-2 gap-3">
      {[
        { v: true, label: "Gym", sub: `Gym day ${gymDay}`, icon: <PlateStack className="size-9" /> },
        { v: false, label: "Rest", sub: "No gym today", icon: <Moon className="size-9" aria-hidden /> },
      ].map(({ v, label, sub, icon }) => {
        const on = gym === v;
        return (
          <motion.button
            key={label}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onPick(v)}
            whileTap={{ scale: 0.95 }}
            animate={on ? { y: [0, -8, 0] } : { y: 0 }}
            transition={{ duration: 0.35 }}
            className={`flex h-40 flex-col items-start justify-between rounded-3xl border p-4 text-left transition-colors [@media(max-height:700px)]:h-32 ${on ? "border-ink bg-primary text-primary-foreground" : "border-outline hover:border-ink hover:bg-hover"}`}
          >
            {icon}
            <span className="flex flex-col gap-1">
              <span className="font-display text-3xl leading-none font-bold uppercase">{label}</span>
              <span className={`text-sm font-semibold ${on ? "" : "text-ink-variant"}`}>{sub}</span>
            </span>
          </motion.button>
        );
      })}
    </div>
  );
}

const TICK = 9;
/** A scale's dial: drag it sideways (or use the arrow keys) and the ruler rolls under the needle in 0.1 steps. */
function Dial({ value, unit, min, max, onChange }: { value: number; unit: Unit; min: number; max: number; onChange: (v: number) => void }) {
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
      className="relative h-20 min-w-0 flex-1 cursor-ew-resize touch-none overflow-hidden rounded-2xl border border-outline select-none"
    >
      <motion.div className="absolute inset-y-0 left-1/2" style={{ x }} aria-hidden>
        {Array.from({ length: 81 }, (_, i) => mid + i - 40).map((t) => {
          const major = t % 10 === 0;
          return (
            <span key={t} className="absolute bottom-0 flex -translate-x-1/2 flex-col items-center" style={{ left: t * TICK }}>
              {major && <span className="absolute bottom-10 font-display text-base leading-none font-bold text-ink-variant tabular-nums">{t / 10}</span>}
              <span className={`block w-px ${major ? "h-8 bg-ink" : t % 5 === 0 ? "h-5 bg-ink-variant" : "h-3 bg-ink-subtle"}`} />
            </span>
          );
        })}
      </motion.div>
      <span className="absolute inset-y-2 left-1/2 w-1 -translate-x-1/2 rounded-full bg-ink" aria-hidden />
    </div>
  );
}

/** The scale: a big number that can be typed, the dial under it, and the verdict once you weigh in. */
export function ScaleStep({
  text,
  value,
  unit,
  min,
  max,
  from,
  revealed,
  verdict,
  delta,
  since,
  dir,
  onText,
  onValue,
  onUnit,
  onEnter,
}: {
  text: string;
  value: number;
  unit: Unit;
  min: number;
  max: number;
  /** The last weigh-in in this unit: the number counts up or down from it. */
  from: number | null;
  revealed: boolean;
  verdict: WeightVerdict;
  /** Change since the last weigh-in in this unit, and the day it was. */
  delta: number | null;
  since: string | null;
  dir: GoalDir;
  onText: (t: string) => void;
  onValue: (v: number) => void;
  onUnit: (u: Unit) => void;
  onEnter: () => void;
}) {
  const reduce = useReducedMotion();
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const el = input.current;
    if (!revealed || reduce || !el || from === null || from === value) return;
    const c = animate(from, value, { duration: 0.9, ease: [0.16, 1, 0.3, 1], onUpdate: (v) => (el.value = v.toFixed(1)) });
    return () => {
      c.stop();
      el.value = value.toFixed(1);
    };
  }, [revealed, reduce, from, value]);
  const step = "grid size-12 shrink-0 place-items-center rounded-full border border-outline text-ink-variant hover:bg-hover hover:text-ink";
  return (
    <div className="relative flex flex-col items-center gap-4">
      <motion.div
        key={revealed ? verdict : "open"}
        initial={false}
        animate={
          !revealed
            ? {}
            : verdict === "away"
              ? { scaleY: [1, 0.86, 1.04, 1], scaleX: [1, 1.08, 0.98, 1] }
              : verdict === "toward"
                ? { y: [0, -10, 0], scale: [1, 1.06, 1] }
                : { scale: [1, 1.03, 1] }
        }
        transition={{ duration: 0.6 }}
        className="flex items-center gap-3"
      >
        <input
          ref={input}
          data-field="body-weight"
          aria-label={`Body weight in ${unit}`}
          inputMode="decimal"
          enterKeyHint="done"
          autoComplete="off"
          value={text}
          placeholder="0.0"
          onFocus={(e) => e.currentTarget.select()}
          onKeyDown={(e) => e.key === "Enter" && onEnter()}
          onChange={(e) => onText(e.target.value.replace(/[^\d.,]/g, "").slice(0, 6))}
          className="w-[2.6em] rounded-xl bg-transparent text-center font-display text-8xl leading-none font-bold tabular-nums outline-none placeholder:text-ink-subtle focus-visible:outline-2 focus-visible:outline-outline max-[359px]:text-7xl"
        />
        <div role="radiogroup" aria-label="Weight unit" className="flex h-22 flex-col overflow-hidden rounded-xl border border-outline">
          {(["kg", "lb"] as const).map((u) => (
            <button
              key={u}
              type="button"
              role="radio"
              aria-checked={unit === u}
              onClick={() => onUnit(u)}
              className={`w-12 flex-1 text-sm font-bold ${unit === u ? "bg-primary text-primary-foreground" : "text-ink-variant hover:bg-hover hover:text-ink"}`}
            >
              {u}
            </button>
          ))}
        </div>
      </motion.div>
      <div className="flex w-full items-center gap-2">
        <button type="button" aria-label={`0.1 ${unit} less`} onClick={() => onValue(Math.max(min, Math.round(value * 10 - 1) / 10))} className={step}>
          <Minus className="size-5" aria-hidden />
        </button>
        <Dial value={value} unit={unit} min={min} max={max} onChange={onValue} />
        <button type="button" aria-label={`0.1 ${unit} more`} onClick={() => onValue(Math.min(max, Math.round(value * 10 + 1) / 10))} className={step}>
          <Plus className="size-5" aria-hidden />
        </button>
      </div>
      <div className="flex h-11 items-center">
        {revealed && delta !== null && since && (
          <motion.p
            initial={reduce ? false : { opacity: 0, y: delta < 0 ? -30 : 30, scale: 0.6 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ type: "spring", stiffness: 320, damping: 14 }}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 font-display text-2xl font-bold ${verdict === "toward" ? "bg-primary text-primary-foreground" : "border border-outline"}`}
          >
            {delta ? <Tri d={delta} dir={dir} /> : "="} {Math.abs(delta).toFixed(1)} {unit}
            <span className="font-sans text-sm font-semibold">since {since}</span>
          </motion.p>
        )}
      </div>
      {revealed && verdict === "toward" && !reduce && <ChalkBurst />}
    </div>
  );
}

/** One step's content: slides and clears from the side it comes from. */
export function StepSlide({ id, dir, children }: { id: number; dir: number; children: ReactNode }) {
  const reduce = useReducedMotion();
  return (
    <motion.section
      key={id}
      initial={reduce ? { opacity: 0 } : { x: dir * 60, opacity: 0, filter: "blur(6px)" }}
      animate={{ x: 0, opacity: 1, filter: "blur(0px)" }}
      transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
      className="flex min-h-0 flex-1 flex-col gap-4 pt-4 pb-6"
    >
      {children}
    </motion.section>
  );
}

/** Chalk flying off the hands: chalk only, so it stays in the palette. */
export function ChalkBurst({ big = false }: { big?: boolean }) {
  const n = big ? 26 : 16;
  return (
    <div className="pointer-events-none absolute inset-x-0 top-1/3 flex justify-center" aria-hidden>
      {Array.from({ length: n }, (_, i) => {
        const a = (i / n) * Math.PI * 2;
        const r = (big ? 170 : 120) + (i % 3) * 18;
        return (
          <motion.span
            key={i}
            className="absolute size-2 rounded-[2px] bg-ink"
            initial={{ x: 0, y: 0, opacity: 1, rotate: 0, scale: 1 }}
            animate={{ x: Math.cos(a) * r, y: Math.sin(a) * r + 40, opacity: 0, rotate: 180 + i * 20, scale: 0.6 }}
            transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1], delay: (i % 5) * 0.02 }}
          />
        );
      })}
    </div>
  );
}

/** Three plates edge-on: the gym-day icon (a dumbbell would echo Dumbo). */
function PlateStack({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      {[6, 13, 20].map((x, i) => (
        <rect key={x} x={x} y={4 + i * 2} width={5} height={24 - i * 4} rx={1.5} fill="currentColor" opacity={1 - i * 0.25} />
      ))}
      <rect x={2} y={15} width={28} height={2} rx={1} fill="currentColor" />
    </svg>
  );
}
