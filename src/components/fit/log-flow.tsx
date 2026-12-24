"use client";

import { useEffect, useMemo, useState } from "react";
import { Dialog as D } from "@base-ui/react/dialog";
import { CalendarDays, ChevronLeft, ChevronRight, X } from "lucide-react";
import { loadDaySheet } from "@/app/(fit)/fit/log/sheet-actions";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import type { DaySheet } from "@/lib/fit-sheet";
import { addDays, type FitLog } from "@/lib/fit-stats";
import type { FlowGoal } from "@/lib/fit-verdict";
import type { Unit } from "@/lib/fit-units";
import { fromLocalDate, toLocalDate } from "@/lib/local-date";
import { LogDay } from "./log-day";

export type FlowData = { uid: string; today: string; logs: FitLog[]; gymBefore: number; unit: Unit; goal: FlowGoal | null };

const utc = (d: string) => new Date(`${d}T00:00:00Z`);
const dDay = new Intl.DateTimeFormat("en", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });

/**
 * The log window: one sheet for one day. The date sits in the bar at the top; weight, muscles and every set
 * are below it on the same screen, saved by one button (user decision, 2026-12-20: the step-by-step flow took
 * nine taps before the first set). Full screen on phones, a tall window from md up.
 */
export function LogFlow({ open, onClose, data, start }: { open: boolean; onClose: () => void; data: FlowData; start: string | null }) {
  const { today, logs } = data;
  const [day, setDay] = useState(start ?? today);
  const [calOpen, setCalOpen] = useState(false);
  const first = addDays(today, -365);
  const name = day === today ? "Today" : day === addDays(today, -1) ? "Yesterday" : dDay.format(utc(day));
  const arrow = "grid size-11 shrink-0 place-items-center rounded-full text-ink-variant hover:bg-hover hover:text-ink disabled:opacity-30 disabled:hover:bg-transparent";

  return (
    // A stray tap beside the window doesn't close it: there can be a whole workout in here.
    <D.Root open={open} onOpenChange={(o) => !o && onClose()} onOpenChangeComplete={(o) => !o && setDay(start ?? today)} disablePointerDismissal>
      <D.Portal>
        <D.Backdrop className="fixed inset-0 z-50 bg-black/80" />
        <D.Popup
          aria-label="Log your day"
          className="fixed inset-0 z-50 flex flex-col overflow-hidden bg-background outline-none data-open:animate-in data-open:fade-in-0 data-open:slide-in-from-bottom-6 motion-reduce:animate-none md:inset-auto md:top-1/2 md:left-1/2 md:h-[min(920px,calc(100dvh-3rem))] md:w-[680px] md:-translate-x-1/2 md:-translate-y-1/2 md:rounded-3xl md:border md:border-outline"
        >
          <div className="flex shrink-0 items-center justify-between gap-2 border-b border-outline-variant px-2 pt-[max(0.5rem,env(safe-area-inset-top))] pb-2 sm:px-4">
            <div className="flex min-w-0 items-center">
              <button type="button" aria-label="Day before" disabled={day <= first} onClick={() => setDay(addDays(day, -1))} className={arrow}>
                <ChevronLeft className="size-5" aria-hidden />
              </button>
              <Popover open={calOpen} onOpenChange={setCalOpen}>
                <PopoverTrigger aria-label={`${name}, ${dDay.format(utc(day))}. Pick another day`} className="flex h-11 min-w-0 items-center gap-2 rounded-full px-2 hover:bg-hover">
                  <CalendarDays className="size-5 shrink-0 text-ink-variant" aria-hidden />
                  <span data-log-day={day} className="truncate font-display text-2xl leading-none font-bold uppercase">{name}</span>
                </PopoverTrigger>
                <PopoverContent align="start" className="z-[70] w-auto p-1">
                  <Calendar
                    mode="single"
                    required
                    weekStartsOn={1}
                    today={toLocalDate(today)}
                    selected={toLocalDate(day)}
                    defaultMonth={toLocalDate(day)}
                    disabled={[{ after: toLocalDate(today) }, { before: toLocalDate(first) }]}
                    modifiers={{ logged: logs.map((l) => toLocalDate(l.day)) }}
                    modifiersClassNames={{ logged: "[&>button]:after:absolute [&>button]:after:bottom-1 [&>button]:after:size-1 [&>button]:after:rounded-full [&>button]:after:bg-current" }}
                    className="bg-transparent [--cell-size:--spacing(10)]"
                    onSelect={(d) => {
                      if (d) setDay(fromLocalDate(d));
                      setCalOpen(false);
                    }}
                  />
                </PopoverContent>
              </Popover>
              <button type="button" aria-label="Day after" disabled={day >= today} onClick={() => setDay(addDays(day, 1))} className={arrow}>
                <ChevronRight className="size-5" aria-hidden />
              </button>
            </div>
            <button type="button" aria-label="Close" onClick={onClose} className={arrow}>
              <X className="size-5" aria-hidden />
            </button>
          </div>
          <DayLoader key={day} day={day} data={data} onClose={onClose} />
        </D.Popup>
      </D.Portal>
    </D.Root>
  );
}

/** Reads the day's sets and history while the weight and muscles can already be filled in. */
function DayLoader({ day, data, onClose }: { day: string; data: FlowData; onClose: () => void }) {
  const [sheet, setSheet] = useState<DaySheet | null>(null);
  const [failed, setFailed] = useState(false);
  const [round, setRound] = useState(0);
  useEffect(() => {
    let live = true;
    loadDaySheet(day).then(
      (s) => live && (setSheet(s), setFailed(false)),
      () => live && setFailed(true),
    );
    return () => {
      live = false;
    };
  }, [day, round]);
  const saved = useMemo(() => data.logs.find((l) => l.day === day) ?? null, [data.logs, day]);
  return (
    <LogDay
      // "Change something" after saving starts again from what was saved.
      key={round}
      day={day}
      data={data}
      saved={saved}
      sheet={sheet}
      failed={failed}
      onRetry={() => setRound((r) => r + 1)}
      onEdit={() => {
        setSheet(null);
        setRound((r) => r + 1);
      }}
      onClose={onClose}
    />
  );
}
