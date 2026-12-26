"use client";

import { useEffect, useRef } from "react";
import { ArrowDown, ArrowUp } from "lucide-react";
import { EXERCISE_INK, e1rm, type Exercise } from "@/lib/fit-exercises";
import { numText, setText, versus, type DoneSet } from "@/lib/fit-sheet";
import type { Unit } from "@/lib/fit-units";

/** How far a set has come towards the same set last time, 0 to 1. It is full exactly when `versus` says it is as good. */
function reach(now: DoneSet[] | undefined, was: DoneSet[] | undefined, by: number, timed?: boolean) {
  if (!now) return 0;
  if (!was || by >= 0) return 1;
  const worth = (s: DoneSet[]) => (timed || !s[0].kg ? s.reduce((n, p) => n + (p.kg || 1) * p.reps, 0) : e1rm(s[0].kg, s[0].reps));
  return Math.min(0.88, Math.max(0.12, worth(now) / Math.max(1, worth(was))));
}

/** Room above last time's line for a set that beats it. */
const OVER = 16;
/** The lowest block that still holds its weight. */
const LOW = 40;
/** Height of last time's line: `--b` on the strip. */
const part = (share: number, min = 0) => `max(${min}px, calc(var(--b) * ${share.toFixed(3)}))`;
const ABOVE = `calc(var(--b) + ${OVER}px)`;

const Word = ({ n, unit, soft, small }: { n: string; unit: string; soft?: boolean; small: boolean }) => (
  <span className={`block text-center font-display leading-none font-bold whitespace-nowrap tabular-nums ${small ? "text-lg" : "text-2xl"}`}>
    {n}
    <span className={`ml-1 text-[0.6em] ${soft ? "text-ink-variant" : ""}`}>{unit}</span>
  </span>
);

/**
 * One set as a solid block in the exercise's colour with its weight on it and its reps under it. A set finished with less
 * weight is a step: its pieces stand side by side, each as wide as its share of the reps and as high as its weight.
 */
function Block({ parts, high, ghost, big, ex, unit }: { /** A set that is done. Without it the block has no words. */ parts?: DoneSet[]; high: string; /** Faint up to last time's line. */ ghost: boolean; /** The set on the dial. */ big: boolean; ex: Exercise; unit: Unit }) {
  const pieces = parts ?? [{ kg: 0, reps: 1 }];
  const total = pieces.reduce((n, p) => n + p.reps, 0) || 1;
  // A piece of one or two reps still needs room for its numbers.
  const share = pieces.map((p) => Math.max(0.42, p.reps / total));
  const small = pieces.length > 1;
  return (
    <span className="flex w-full flex-col gap-2">
      <span className="relative flex flex-col justify-end" style={{ height: ABOVE }}>
        {ghost && <span className="absolute inset-x-0 bottom-0 h-(--b) rounded-xl opacity-25" style={{ background: ex.color }} />}
        <span className="relative flex items-end gap-0.5">
          {pieces.map((p, i) => (
            <span
              key={i}
              className="flex min-w-0 items-end justify-center overflow-hidden transition-[height] duration-200 motion-reduce:transition-none"
              style={{
                flex: share[i],
                height: i && pieces[0].kg > 0 ? `max(${LOW - 8}px, min(calc(${high} - 8px), calc(${high} * ${(p.kg / pieces[0].kg).toFixed(3)})))` : high,
                background: ex.color,
                color: EXERCISE_INK,
                borderRadius: `${i ? 4 : 12}px ${i === pieces.length - 1 ? 12 : 4}px ${i === pieces.length - 1 ? 12 : 4}px ${i ? 4 : 12}px`,
              }}
            >
              {parts && (p.kg > 0 || !(ex.bodyweight || ex.timed)) && <span className="pb-2"><Word n={`${ex.bodyweight ? "+" : ""}${numText(p.kg, unit)}`} unit={unit} small={small} /></span>}
            </span>
          ))}
        </span>
        {/* The set on the dial has a chalk edge, like everything you can change. */}
        {big && <span className="absolute -inset-x-1 -bottom-1 rounded-2xl border-2 border-ink" style={{ height: `calc(max(var(--b), ${high}) + 8px)` }} />}
      </span>
      {parts && (
        <span className="flex gap-0.5">
          {parts.map((p, i) => (
            <span key={i} style={{ flex: share[i] }}>
              <Word n={String(p.reps)} unit={ex.timed ? "sec" : p.reps === 1 ? "rep" : "reps"} soft small={small} />
            </span>
          ))}
        </span>
      )}
    </span>
  );
}

/**
 * Today's sets, and the ones to beat: one block per set. With an earlier session the blocks are faint until done, with a chalk
 * line across them at last time's level; the set on the dial fills as the plate turns and says "Beat 11.5 kg 15 reps". Without
 * one, height is the weight, against the heaviest set. A done set opens, to put it right. Same strip as `mobile/src/last-time.tsx`.
 */
export function LastTime({ last, done, live, at, ex, unit, onSet }: {
  last: DoneSet[][];
  done: DoneSet[][];
  /** The set on the dial, or null when there is none. */
  live: DoneSet[] | null;
  /** Its place. */
  at: number;
  ex: Exercise;
  unit: Unit;
  /** Opens one of today's sets, from 0. */
  onSet: (i: number) => void;
}) {
  const road = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = road.current?.querySelector<HTMLElement>("[data-now]");
    if (el) road.current!.scrollTo({ left: Math.max(0, el.offsetLeft - 150), behavior: "smooth" });
  }, [at]);
  const text = (s: DoneSet[]) => s.map((p) => setText(p, unit, ex)).join(" + ");
  const beat = last.length > 0;
  const n = Math.max(last.length, done.length, beat && live ? at + 1 : 0);
  const cols = Array.from({ length: n }, (_, i) => {
    const on = beat && Boolean(live) && i === at;
    const now = on && live ? live : done[i];
    return { was: last[i], now, on, by: now && last[i] ? versus(now, last[i], ex.timed) : 0 };
  });
  const say = (c: (typeof cols)[number], i: number) =>
    beat
      ? `Set ${i + 1}: last time ${c.was ? text(c.was) : "none"}, ${c.on ? "now on the dial" : "today"} ${c.now ? `${text(c.now)}${c.was ? `, ${c.by > 0 ? "better" : c.by < 0 ? "less" : "the same"}` : ""}` : "not yet"}`
      : `Set ${i + 1}: ${text(done[i])}`;
  const on = cols.find((c) => c.on);
  const top = Math.max(0, ...done.flat().map((p) => p.kg));
  const least = done.some((d) => d.length > 1) ? 112 : 88;
  return (
    <div className="@container flex flex-col items-center gap-2.5 [--b:60px] [@media(min-height:760px)]:[--b:88px]">
      <div ref={road} className="flex w-full overflow-x-auto px-1.5 pt-1.5 [scrollbar-width:none]">
        <ol className="relative mx-auto grid shrink-0" style={{ gridTemplateColumns: `repeat(${n}, clamp(${least}px, ${(94 / Math.max(1, n)).toFixed(2)}cqw, 120px))` }}>
          {cols.map((c, i) => {
            const mine = c.on ? undefined : done[i];
            return (
              <li key={i} data-now={c.on ? "" : undefined} className="px-[7px]">
                <button type="button" disabled={!mine} onClick={() => onSet(i)} aria-label={`${say(c, i)}${mine ? ". Change it" : ""}`} className="flex w-full flex-col items-center gap-2.5 rounded-xl transition-opacity enabled:hover:opacity-80">
                  <Block
                    parts={mine}
                    ghost={beat && Boolean(c.was)}
                    big={c.on}
                    ex={ex}
                    unit={unit}
                    high={beat ? (c.by > 0 ? ABOVE : part(reach(c.now, c.was, c.by, ex.timed), mine ? LOW : 0)) : part(top ? done[i][0].kg / top : 1, LOW)}
                  />
                  {beat && (
                    <span className="grid h-[1.125rem] place-items-center" aria-hidden>
                      {c.by > 0 ? <ArrowUp className="size-4 text-viz-good" strokeWidth={3.5} /> : c.by < 0 && !c.on ? <ArrowDown className="size-4 text-ink-variant" strokeWidth={3.5} /> : null}
                    </span>
                  )}
                </button>
              </li>
            );
          })}
          {beat && <li aria-hidden className="pointer-events-none absolute left-0 border-t-2 border-dashed border-ink opacity-80" style={{ top: OVER - 1, width: `${(last.length / n) * 100}%` }} />}
        </ol>
      </div>
      {/* Said by the marks already, so it is only for the eye. */}
      {on && (
        <p aria-hidden className="flex flex-wrap items-baseline justify-center gap-x-3 px-4">
          <span className="text-[1.0625rem] font-bold text-ink-variant">{on.was ? "Beat" : "Extra set"}</span>
          {on.was && <SetWords parts={on.was} ex={ex} unit={unit} className={on.was.length > 1 ? "text-[1.375rem]" : "text-[2rem]"} />}
        </p>
      )}
    </div>
  );
}

/** A set with its weight and its reps apart, each with its word: "11.5 kg  15 reps", never "11.5×15". Sized by its `className`. */
export function SetWords({ parts, ex, unit, className = "" }: { parts: DoneSet[]; ex: Exercise; unit: Unit; className?: string }) {
  const one = (n: string, word: string) => (
    <span>
      {n}
      <span className="ml-[0.2em] text-[max(0.8125rem,0.5em)] text-ink-variant">{word}</span>
    </span>
  );
  return parts.map((p, i) => (
    <span key={i} className={`inline-flex items-baseline gap-[0.45em] font-display leading-none font-bold whitespace-nowrap tabular-nums ${className}`}>
      {i > 0 && <span className="text-[0.6em] text-ink-variant">+</span>}
      {p.kg > 0 && one(`${ex.bodyweight ? "+" : ""}${numText(p.kg, unit)}`, unit)}
      {one(String(p.reps), ex.timed ? "sec" : p.reps === 1 ? "rep" : "reps")}
    </span>
  ));
}
