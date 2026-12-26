"use client";

import { useRef } from "react";
import type { Exercise } from "@/lib/fit-exercises";
import { setText, type DaySheet } from "@/lib/fit-sheet";
import { PLATE, muscleLabel, type Muscle, type Unit } from "@/lib/fit-units";
import { ExercisePic } from "./exercise-pic";
import { SetWords } from "./last-time";

/** The day's muscles by name, to show the exercises of one of them. The picked one is chalk, over a line in its plate's colour. */
export function MuscleTabs({ muscles, only, onPick }: { muscles: Muscle[]; only: Muscle | null; onPick: (m: Muscle | null) => void }) {
  return (
    <div role="group" aria-label="Show" className="-mx-4 flex shrink-0 gap-5 overflow-x-auto px-4 [scrollbar-width:none]">
      {[null, ...muscles].map((m) => {
        const on = only === m;
        return (
          <button key={m ?? "all"} type="button" aria-pressed={on} aria-label={m ? `Show ${muscleLabel(m)} only` : "Show all muscles"} onClick={() => onPick(m)} className={`flex min-h-12 shrink-0 flex-col items-stretch justify-center gap-1.5 font-display text-[1.375rem] leading-none font-bold uppercase transition-colors ${on ? "text-ink" : "text-ink-variant hover:text-ink"}`}>
            {m ? muscleLabel(m) : "All"}
            <span className="h-[3px] rounded-full" style={{ background: on ? (m ? PLATE[m].fill : "var(--chalk)") : "transparent" }} aria-hidden />
          </button>
        );
      })}
    </div>
  );
}

/** On a wide window this many stand side by side; a phone swipes through all of them. */
const TILES = 6;
/**
 * What to do next. On a phone one big card at a time, the next one looking round the edge: swipe to it. On anything wider,
 * photos three across. The one in front moves; the bar under the page starts it.
 */
export function NextExercises({ list, at, unit, last, onShow, onPick }: { list: Exercise[]; /** The one in front. */ at: number; unit: Unit; last: DaySheet["last"]; onShow: (i: number) => void; onPick: (e: Exercise) => void }) {
  const road = useRef<HTMLUListElement>(null);
  const see = () => {
    const el = road.current;
    const [a, b] = el?.children ?? [];
    if (el && a && b) onShow(Math.max(0, Math.min(list.length - 1, Math.round(el.scrollLeft / ((b as HTMLElement).offsetLeft - (a as HTMLElement).offsetLeft || 1)))));
  };
  return (
    <ul ref={road} onScroll={see} aria-label="Exercises" className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3.5 overflow-x-auto px-4 [scrollbar-width:none] md:mx-0 md:grid md:grid-cols-3 md:gap-4 md:overflow-visible md:px-0">
      {list.map((e, i) => {
        const was = last[e.key]?.sets[0];
        return (
          <li key={e.key} className={`w-full shrink-0 snap-start md:w-auto ${list.length > 1 ? "max-md:w-[calc(100%-2.25rem)]" : ""} ${i >= TILES ? "md:hidden" : ""}`}>
            <button
              type="button"
              aria-label={`${e.name}${was ? `, last time ${setText(was, unit, e)}` : ""}`}
              onClick={() => onPick(e)}
              className="group flex h-full w-full flex-col text-left md:overflow-hidden md:rounded-2xl md:border md:border-outline md:transition-colors md:hover:border-ink"
            >
              <span className="block w-full overflow-hidden rounded-[1.25rem] md:rounded-none">
                <ExercisePic ex={e} move={i === at} sizes="(min-width: 768px) 260px, 90vw" className="h-[max(9.5rem,calc(100dvh-26rem))] max-h-[92vw] w-full !rounded-none md:aspect-[3/2] md:h-auto" />
                <span className="block h-1.5 md:h-[3px]" style={{ background: PLATE[e.muscle].fill }} />
              </span>
              {/* Always room for a name of two lines, so the page stays put when the cards change. */}
              <span className={`flex min-h-22 w-full flex-wrap items-baseline justify-between gap-x-3 gap-y-1 pt-4 transition-opacity md:min-h-0 md:flex-col md:justify-start md:p-3 ${i === at ? "" : "max-md:opacity-0"}`}>
                <span className="min-w-0 flex-1 font-display text-3xl leading-none font-bold uppercase md:font-sans md:text-[0.9375rem] md:leading-snug md:normal-case">{e.name}</span>
                {was && <SetWords parts={[was]} ex={e} unit={unit} className="text-[1.625rem] text-ink-variant md:text-xl" />}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
