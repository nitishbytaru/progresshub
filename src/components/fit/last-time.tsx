"use client";

import { useEffect, useRef } from "react";
import { ArrowDown, ArrowUp } from "lucide-react";
import type { Exercise } from "@/lib/fit-exercises";
import { setText, versus, type DoneSet } from "@/lib/fit-sheet";
import type { Unit } from "@/lib/fit-units";
import { fmtDateShort } from "@/lib/format";

/**
 * Last time over today, set by set, one column each. The next set to do stands in a frame and moves as you type, so you
 * see what beats last time before you tick it. Tapping a column goes to that set. Same strip as `mobile/src/last-time.tsx`.
 */
export function LastTime({ last, today, at, ex, unit, onPick }: {
  last: { day: string; sets: DoneSet[][] };
  /** Today's sets in order; null for one that isn't filled in. */
  today: (DoneSet[] | null)[];
  /** The next set to do, or -1. */
  at: number;
  ex: Exercise;
  unit: Unit;
  onPick: (set: number) => void;
}) {
  const road = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = road.current?.querySelector<HTMLElement>("[data-now]");
    if (el) road.current!.scrollTo({ left: Math.max(0, el.offsetLeft - 90), behavior: "smooth" });
  }, [at]);
  const text = (s: DoneSet[]) => s.map((p) => setText(p, unit, ex)).join(" + ");
  const row = "flex h-7 items-center justify-center gap-1 whitespace-nowrap";
  return (
    <div className="flex gap-2.5">
      <div aria-hidden className="shrink-0 py-0.5 text-sm font-bold">
        <span className={`${row} !justify-start text-ink-variant`}>{fmtDateShort(last.day)}</span>
        <span className={`${row} !justify-start`}>Now</span>
      </div>
      <div ref={road} role="group" aria-label={`Set by set against ${fmtDateShort(last.day)}`} className="relative flex min-w-0 flex-1 gap-1 overflow-x-auto [scrollbar-width:none]">
        {Array.from({ length: Math.max(last.sets.length, today.length) }, (_, i) => {
          const was = last.sets[i];
          // Sets after the next one are only a plan: they have nothing to compare yet.
          const now = at < 0 || i <= at ? today[i] : null;
          const by = now && was ? versus(now, was, ex.timed) : 0;
          return (
            <button
              key={i}
              type="button"
              disabled={i >= today.length}
              data-now={i === at ? "" : undefined}
              onClick={() => onPick(i)}
              aria-label={`Set ${i + 1}: last time ${was ? text(was) : "none"}, ${i === at ? "next" : "today"} ${now ? `${text(now)}${was ? `, ${by > 0 ? "better" : by < 0 ? "less" : "the same"}` : ""}` : "not yet"}`}
              className={`min-w-15 shrink-0 rounded-xl border-2 px-2 font-display text-xl leading-none font-bold tabular-nums enabled:hover:bg-hover ${i === at ? "border-ink" : "border-transparent"}`}
            >
              <span className={`${row} text-ink-variant`}>{was ? text(was) : "–"}</span>
              <span className={`${row} ${now ? "" : "text-ink-variant"}`}>
                {now ? text(now) : "–"}
                {by > 0 && <ArrowUp className="size-3.5 text-viz-good" strokeWidth={3.5} aria-hidden />}
                {by < 0 && <ArrowDown className="size-3.5 text-ink-variant" strokeWidth={3.5} aria-hidden />}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
