"use client";

import { useEffect, useImperativeHandle, useRef, useState, type ReactNode, type Ref, type RefObject } from "react";
import { ChevronRight, Minus, Plus, Trash2, X } from "lucide-react";
import type { Exercise } from "@/lib/fit-exercises";
import { holdText, lighter, maxReps, newRow, rowGap, rowKg, stepOf, type Row } from "@/lib/fit-sheet";
import type { Unit } from "@/lib/fit-units";
import { FitButton, FitWindow } from "./fit-window";
import { LoadBar } from "./load-bar";
import { RepPlate } from "./rep-plate";

/** Why a set can't be logged, in words. */
export const gapText = (gap: "weight" | "reps", r: Pick<Row, "weight" | "kg">, unit: Unit, timed?: boolean) =>
  gap === "weight" ? (rowKg(r, unit) > 600 ? `${unit === "lb" ? "1,320 lb" : "600 kg"} is the most for one set.` : "How heavy?") : timed ? "A hold is 1 second to 1 hour." : "Reps must be 1 to 100.";
const numOf = (text: string) => Number(text.replace(",", ".")) || 0;
/** The most weight a set can have, in the unit on screen. */
export const mostOf = (unit: Unit) => (unit === "lb" ? 1320 : 600);

/** A big number with minus and plus. It can also be typed. */
export function Stepper({ label, text, step, max, decimal, empty = "–", small, zero, under, inputRef, onText, onEnter }: {
  label: string;
  text: string;
  step: number;
  max: number;
  decimal?: boolean;
  empty?: string;
  small?: boolean;
  /** Minus stops at a written 0 instead of clearing the field. */
  zero?: boolean;
  under: ReactNode;
  inputRef?: Ref<HTMLInputElement>;
  onText: (text: string) => void;
  onEnter?: () => void;
}) {
  const bump = (d: 1 | -1) => {
    const n = numOf(text) / step;
    const to = Math.min(max, Math.max(0, (d > 0 ? Math.floor(n + 1e-6) + 1 : Math.ceil(n - 1e-6) - 1) * step));
    onText(to > 0 || zero ? String(Math.round(to * 10) / 10) : "");
  };
  const button = "grid size-12 shrink-0 place-items-center rounded-full transition-colors hover:bg-hover";
  return (
    <div className="min-w-0 flex-1">
      <div className="flex items-center">
        <button type="button" aria-label={`${label}: ${step} less`} onClick={() => bump(-1)} className={button}>
          <Minus className="size-5.5" aria-hidden />
        </button>
        <input
          ref={inputRef}
          aria-label={label}
          inputMode={decimal ? "decimal" : "numeric"}
          enterKeyHint={onEnter ? "next" : "done"}
          autoComplete="off"
          value={text}
          placeholder={empty}
          onFocus={(e) => e.currentTarget.select()}
          onKeyDown={(e) => {
            if (e.key === "Enter") return onEnter ? onEnter() : e.currentTarget.blur();
            const d = { ArrowUp: 1 as const, ArrowDown: -1 as const }[e.key];
            if (!d) return;
            e.preventDefault();
            bump(d);
          }}
          onChange={(e) => onText(e.target.value.replace(/[^\d.,]/g, "").slice(0, decimal ? 6 : String(max).length))}
          className={`w-full min-w-0 flex-1 rounded-xl bg-transparent text-center font-display leading-none font-bold tabular-nums outline-none placeholder:text-ink-subtle focus-visible:outline-2 focus-visible:outline-outline ${small ? "h-12 text-[2.125rem]" : `h-16 ${text.length > 4 ? "text-5xl" : "text-6xl"}`}`}
        />
        <button type="button" aria-label={`${label}: ${step} more`} onClick={() => bump(1)} className={button}>
          <Plus className="size-5.5" aria-hidden />
        </button>
      </div>
      <p className="text-center text-sm text-ink-variant">{under}</p>
    </div>
  );
}

/** A hold has no reps to cut the plate into: twelve slices, filled by the clock. */
export const HOLD_CUTS = 12;
const READY = 3;
export type HoldHandle = { start: () => void; stop: () => void; /** Adds the seconds held past the target. */ longer: () => void };
/** What the bar under a running hold says. */
export type HoldBar = { label: "Cancel" | "Stop" | "Done"; extra: number };

/**
 * The timer for a hold: three seconds to get down, then the plate fills to your target and logs it. It keeps counting, so a
 * longer hold can be added. It reads the clock, not its own ticks, so a tab in the background can't shorten a hold.
 */
export function HoldTimer({ target, color, handle, ready, onRun, onLog, onLonger, onTarget }: {
  target: number;
  color: string;
  handle: RefObject<HoldHandle | null>;
  /** False when the set can't be saved yet: said before you hold, not after. */
  ready: () => boolean;
  onRun: (bar: HoldBar | null) => void;
  onLog: (sec: number) => void;
  onLonger: (sec: number) => void;
  onTarget: () => void;
}) {
  const [from, setFrom] = useState<number | null>(null);
  const [now, setNow] = useState(0);
  const logged = useRef(false);
  const live = useRef({ onLog, onRun, target });
  useEffect(() => {
    live.current = { onLog, onRun, target };
  });
  const sec = from === null ? 0 : (now - from) / 1000;
  const end = () => {
    setFrom(null);
    logged.current = false;
  };
  useEffect(() => {
    if (from === null) return;
    let lock: WakeLockSentinel | undefined;
    let over = false;
    navigator.wakeLock?.request("screen").then((l) => (over ? void l.release() : (lock = l)), () => {});
    const timer = setInterval(() => {
      const at = Date.now();
      setNow(at);
      const s = (at - from) / 1000;
      if (s >= live.current.target && !logged.current) {
        logged.current = true;
        navigator.vibrate?.([350, 150, 350]);
        live.current.onLog(live.current.target);
      }
      // Nobody is holding any more.
      if (s > live.current.target + 600) {
        setFrom(null);
        logged.current = false;
      }
    }, 200);
    return () => {
      over = true;
      clearInterval(timer);
      void lock?.release();
    };
  }, [from]);
  const whole = Math.floor(sec);
  const over = from !== null && sec >= target;
  useImperativeHandle(handle, () => ({
    start: () => {
      if (from !== null || !ready()) return;
      const at = Date.now();
      logged.current = false;
      setNow(at);
      setFrom(at + READY * 1000);
    },
    stop: () => {
      if (from === null) return;
      const s = Math.floor((Date.now() - from) / 1000);
      if (!logged.current && s >= 1) onLog(Math.min(s, target));
      end();
    },
    longer: () => {
      if (!over || whole <= target) return;
      onLonger(whole);
      end();
    },
  }));
  // The buttons stand on the page's bar: tell it when they change.
  const label = from === null ? null : over ? "Done" : sec < 1 ? "Cancel" : "Stop";
  const extra = over ? whole - target : 0;
  useEffect(() => live.current.onRun(label && { label, extra }), [label, extra]);
  const big = from === null ? holdText(target) : sec < 0 ? String(Math.ceil(-sec)) : over ? `+${whole - target}` : holdText(whole);
  return (
    <div className="flex flex-col items-center gap-3">
      <button type="button" aria-label={from === null ? `Hold for ${holdText(target)}. Change it` : big} disabled={from !== null} onClick={onTarget} className="rounded-full">
        <RepPlate parts={[{ reps: Math.max(0, Math.min(target, sec)), kg: 0 }]} of={target} cuts={HOLD_CUTS} color={color} className="size-[min(14.75rem,38dvh)] md:size-[min(20rem,42dvh)]">
          <span className="relative font-display text-[2.625rem] leading-none font-bold tabular-nums">{big}</span>
        </RepPlate>
      </button>
      <p aria-hidden={from === null} className="flex min-h-6 items-center text-sm text-ink-variant">
        {from === null ? (
          <>
            Change the time <ChevronRight className="size-4" />
          </>
        ) : sec < 0 ? (
          "Get ready"
        ) : over ? (
          "Logged"
        ) : (
          `of ${holdText(target)}`
        )}
      </p>
    </div>
  );
}

/** How long a full set is: its reps, or the seconds of a hold. Kept in this browser. */
export type Aim = "reps" | "hold";
export const AIMS: Record<Aim, { key: string; start: number; max: number; choices: number[] }> = {
  reps: { key: "fit-reps", start: 12, max: 100, choices: [8, 10, 12, 15, 20] },
  hold: { key: "fit-hold", start: 30, max: 3600, choices: [30, 40, 60, 90, 120] },
};
/** Reps in a set, or seconds in a hold: one number for every exercise. */
export function AimWindow({ aim, value, color, onPick, onClose }: { aim: Aim; value: number; color: string; onPick: (n: number) => void; onClose: () => void }) {
  const [text, type] = useState(String(value));
  const n = Number(text);
  const { max, choices } = AIMS[aim];
  const ok = Number.isInteger(n) && n >= 1 && n <= max;
  return (
    <FitWindow title={aim === "reps" ? "Reps per set" : "Hold for"} onClose={onClose}>
      {aim === "reps" && <RepPlate parts={[{ reps: ok ? n : 0, kg: 0 }]} of={ok ? n : 1} color={color} className="mx-auto size-36" />}
      <div role="group" aria-label="Common choices" className="flex gap-2">
        {choices.map((c) => (
          <button key={c} type="button" aria-pressed={text === String(c)} onClick={() => onPick(c)} className={`h-12 min-w-0 flex-1 rounded-full border font-bold ${text === String(c) ? "border-ink bg-primary text-primary-foreground" : "border-outline hover:border-ink hover:bg-hover"}`}>
            {aim === "hold" ? holdText(c) : c}
          </button>
        ))}
      </div>
      <Stepper label={aim === "reps" ? "Reps per set" : "Seconds"} text={text} step={aim === "reps" ? 1 : 5} max={max} under={ok ? (aim === "reps" ? "for every exercise" : "seconds") : `1 to ${max}`} onText={type} onEnter={() => ok && onPick(n)} />
      <FitButton label="Set" disabled={!ok} onPress={() => onPick(n)} />
    </FitWindow>
  );
}

/** One logged set, to put right: each weight it was done with, a lighter part to add, or the whole set off. */
export function SetWindow({ title, ex, aim, rows: start, unit, onSave, onRemove, onClose }: { title: string; ex: Exercise; aim: number; rows: Row[]; unit: Unit; onSave: (rows: Row[]) => void; onRemove: () => void; onClose: () => void }) {
  const [rows, setRows] = useState(start);
  const { timed, bodyweight } = ex;
  const edit = (id: string, patch: Partial<Row>) => setRows((rs) => rs.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  const wrong = rows.map((r) => ({ r, gap: rowGap(r, unit, bodyweight, timed) })).find((x) => x.gap);
  const last = rows[rows.length - 1];
  const save = () => {
    if (!wrong) onSave(rows);
  };
  return (
    <FitWindow title={title} onClose={onClose}>
      <RepPlate parts={rows.map((r) => ({ reps: Number(r.reps) || 0, kg: rowKg(r, unit) }))} of={aim} cuts={timed ? HOLD_CUTS : undefined} color={ex.color} className="mx-auto size-30" />
      {rows.map((r, i) => (
        <div key={r.id} className="flex flex-col gap-1.5">
          {i > 0 && (
            <div className="flex items-center justify-between text-sm text-ink-variant">
              Then lighter
              <button type="button" aria-label={`Remove part ${i + 1}`} onClick={() => setRows((rs) => rs.filter((x) => x.id !== r.id))} className="-mr-3 grid size-11 place-items-center rounded-full hover:bg-hover hover:text-ink">
                <X className="size-4.5" aria-hidden />
              </button>
            </div>
          )}
          <div className="flex gap-1">
            <Stepper small label={`Part ${i + 1}: weight in ${unit}`} text={r.weight} step={stepOf(unit)} max={mostOf(unit)} decimal zero={!bodyweight} empty={bodyweight ? "BW" : "–"} under={bodyweight ? `+ ${unit}` : unit} onText={(weight) => edit(r.id, { weight, kg: undefined })} />
            <Stepper small label={`Part ${i + 1}: ${timed ? "seconds" : "reps"}`} text={r.reps} step={timed ? 5 : 1} max={maxReps(timed)} under={timed ? "seconds" : "reps"} onText={(reps) => edit(r.id, { reps })} onEnter={save} />
          </div>
        </div>
      ))}
      {wrong?.gap && (
        <p role="alert" className="text-sm font-bold">
          {gapText(wrong.gap, wrong.r, unit, timed)}
        </p>
      )}
      <LoadBar
        label="Save"
        quiet={Boolean(wrong)}
        onPress={save}
        left={{ Icon: Trash2, label: "Remove set", short: "Remove", onPress: onRemove }}
        right={!timed && rowKg(last, unit) > 0 && rows.length < 5 ? { Icon: Plus, label: "Add a lighter part", short: "Lighter", onPress: () => setRows((rs) => [...rs, { ...newRow(null, unit, true), weight: String(lighter(numOf(last.weight), unit)), drop: true }]) } : undefined}
      />
    </FitWindow>
  );
}
