"use client";

import { Fragment, useMemo, useState, type CSSProperties } from "react";
import { Check, ChevronLeft, ChevronRight } from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import type { StreakStats } from "@/lib/fit-insights";
import { addDays, weekStart, type FitLog } from "@/lib/fit-stats";
import { muscleLabel } from "@/lib/fit-units";
import { openLog } from "./log-launcher";
import { PlateDisc } from "./plate-disc";
import { SectionHead } from "./section-head";

/** The gym streak as a lifting chain, and every gym day of the year behind it. Same as `mobile/src/streak-card.tsx`. */

const plural = (n: number, word: string) => `${n} ${n === 1 ? word : `${word}s`}`;
const shortDate = new Intl.DateTimeFormat("en", { month: "short", day: "numeric", timeZone: "UTC" });
const monthName = new Intl.DateTimeFormat("en", { month: "long", timeZone: "UTC" });
const at = (d: string) => new Date(`${d}T00:00:00Z`);
const shift = (month: string, by: number) => new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5)) - 1 + by, 1)).toISOString().slice(0, 7);

const MAX_LINKS = 12;
const PITCH = 26;
const LINK = { w: 35, h: 22, r: 11, y: 4 };

/** One steel link per week in a row. This week's is chalk, or dashed until you train. */
function Chain({ s }: { s: StreakStats }) {
  const done = Math.min(s.weekStreak, s.thisWeek ? MAX_LINKS : MAX_LINKS - 1);
  const links = [...Array.from({ length: done }, (_, i) => (s.thisWeek && i === done - 1 ? "var(--chalk)" : "var(--steel)")), ...(s.thisWeek ? [] : [null])];
  const x = (i: number) => 4 + i * PITCH;
  return (
    <svg viewBox={`0 0 ${x(MAX_LINKS - 1) + LINK.w + 4} 30`} preserveAspectRatio="xMinYMid meet" className="block w-full max-w-[36rem]" aria-hidden>
      {links.map((c, i) => {
        const box = { x: x(i), y: LINK.y, width: LINK.w, height: LINK.h, rx: LINK.r, fill: "none" };
        // The link before passes over this one at the bottom, so the two are really hooked together.
        const over = i && c ? `M${x(i - 1) + LINK.w - LINK.r - 3} ${LINK.y + LINK.h}h3A${LINK.r} ${LINK.r} 0 0 0 ${x(i - 1) + LINK.w} ${LINK.y + LINK.r}` : "";
        return (
          <Fragment key={i}>
            {c && <rect {...box} stroke="var(--rubber)" strokeWidth={9} />}
            <rect {...box} stroke={c ?? "var(--chalk)"} strokeWidth={c ? 5.5 : 2} strokeDasharray={c ? undefined : "5 4"} />
            {over && <path d={over} fill="none" stroke="var(--rubber)" strokeWidth={9} />}
            {over && <path d={over} fill="none" stroke={links[i - 1]!} strokeWidth={5.5} strokeLinecap="round" />}
          </Fragment>
        );
      })}
    </svg>
  );
}

/** A month on the wall: every gym day is its plate, cut by muscle like the week on Home. A day opens in the log window. */
function MonthPlates({ month, byDay, today, onDay }: { month: string; byDay: Map<string, FitLog>; today: string; onDay: (day: string) => void }) {
  const weeks: string[][] = [];
  for (let w = weekStart(`${month}-01`); w.slice(0, 7) <= month; w = addDays(w, 7)) weeks.push([0, 1, 2, 3, 4, 5, 6].map((i) => addDays(w, i)));
  return (
    // Always six weeks tall, so the arrows stay under the pointer from month to month.
    <div className="flex min-h-[18.5rem] flex-col">
      <div className="grid grid-cols-7 pb-1 text-center text-xs font-bold text-ink-subtle" aria-hidden>
        {[..."MTWTFSS"].map((d, i) => (
          <span key={i}>{d}</span>
        ))}
      </div>
      {weeks.map((days) => (
        <div key={days[0]} className="grid grid-cols-7">
          {days.map((day) => {
            if (day.slice(0, 7) !== month) return <span key={day} className="h-11.5" />;
            const l = byDay.get(day);
            const what = !l ? (day > today ? "coming up" : "not logged") : !l.gym ? "rest day" : l.muscles.map(muscleLabel).join(" + ") || "gym";
            return (
              <button
                key={day}
                type="button"
                disabled={day > today}
                onClick={() => onDay(day)}
                title={what}
                aria-label={`${shortDate.format(at(day))}: ${what}`}
                className="group relative grid h-11.5 place-items-center rounded-xl font-display text-base leading-none font-bold tabular-nums enabled:hover:bg-hover disabled:opacity-40"
              >
                {l?.gym ? (
                  <PlateDisc muscles={l.muscles} hole={60} className="size-10">
                    {Number(day.slice(8))}
                  </PlateDisc>
                ) : (
                  <span className={`grid size-10 place-items-center rounded-full ${day === today ? "border-2 border-ink" : "text-ink-variant"}`}>{Number(day.slice(8))}</span>
                )}
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}

/** Twelve stacks of plates, one plate per gym day. A stack shows its month. */
function YearStacks({ s, year, month, onMonth }: { s: StreakStats; year: string; month: string; onMonth: (m: string) => void }) {
  return (
    <div className="flex items-stretch gap-1">
      {s.perMonth.map((v, m) => {
        const key = `${year}-${String(m + 1).padStart(2, "0")}`;
        const on = key === month;
        return (
          <button
            key={key}
            type="button"
            aria-pressed={on}
            aria-label={`${monthName.format(at(`${key}-01`))}: ${v === null ? "coming up" : plural(v, "gym day")}`}
            disabled={v === null}
            onClick={() => onMonth(key)}
            className={`flex min-h-12 min-w-0 flex-1 flex-col items-center justify-end gap-1 rounded-md pt-1 enabled:hover:bg-hover ${on ? "text-ink" : "text-ink-variant"}`}
          >
            {v ? <span className="font-display text-sm leading-none font-bold tabular-nums">{v}</span> : null}
            <span className="flex w-full flex-col gap-px px-0.5">
              {Array.from({ length: v ?? 0 }, (_, i) => (
                <span key={i} className={`h-0.5 rounded-full ${on ? "bg-ink" : "bg-steel"}`} />
              ))}
              <span className="h-0.5 rounded-full bg-track" />
            </span>
            <span className="text-xs leading-4">{"JFMAMJJASOND"[m]}</span>
          </button>
        );
      })}
    </div>
  );
}

function GymDays({ s, logs, today, onClose }: { s: StreakStats; logs: FitLog[]; today: string; onClose: () => void }) {
  const now = today.slice(0, 7);
  const [month, setMonth] = useState(now);
  const byDay = useMemo(() => new Map(logs.map((l) => [l.day, l])), [logs]);
  const oldest = logs.reduce((a, l) => (l.day < a ? l.day : a), today).slice(0, 7);
  const count = logs.filter((l) => l.gym && l.day.startsWith(month)).length;
  const arrow = "grid size-11 shrink-0 place-items-center rounded-full text-ink-variant hover:bg-hover hover:text-ink disabled:opacity-30 disabled:hover:bg-transparent";
  const row = "flex items-baseline justify-between gap-4 text-ink-variant";
  const big = "font-display text-2xl leading-none font-bold text-ink tabular-nums";
  return (
    <>
      <DialogTitle className="font-display text-3xl leading-none font-bold uppercase">Gym days</DialogTitle>
      <div className="-mx-2 flex items-center">
        <button type="button" aria-label="Earlier month" disabled={month <= oldest} onClick={() => setMonth(shift(month, -1))} className={arrow}>
          <ChevronLeft className="size-5" aria-hidden />
        </button>
        <p aria-live="polite" className="flex flex-1 items-baseline justify-center gap-2.5 font-display text-2xl leading-none font-bold">
          <span className="uppercase">{monthName.format(at(`${month}-01`))}</span> <span className="text-ink-subtle tabular-nums">{plural(count, "day")}</span>
        </p>
        <button type="button" aria-label="Later month" disabled={month >= now} onClick={() => setMonth(shift(month, 1))} className={arrow}>
          <ChevronRight className="size-5" aria-hidden />
        </button>
      </div>
      <MonthPlates
        month={month}
        byDay={byDay}
        today={today}
        onDay={(d) => {
          onClose();
          openLog(d);
        }}
      />
      <div className="flex flex-col gap-3 border-t border-outline-variant pt-4">
        <p className={row}>
          This year <span className={big}>{plural(s.year, "day")}</span>
        </p>
        <YearStacks s={s} year={today.slice(0, 4)} month={month} onMonth={setMonth} />
      </div>
      <p className={`${row} border-t border-outline-variant pt-4`}>
        Logged in a row <span className={big}>{plural(s.dayStreak, "day")}</span>
      </p>
    </>
  );
}

export function StreakCard({ s, logs, today }: { s: StreakStats; logs: FitLog[]; today: string }) {
  const [open, setOpen] = useState(false);
  const n = s.weekStreak;
  const since = shortDate.format(at(addDays(weekStart(today), -7 * (s.thisWeek ? n - 1 : n))));
  return (
    <section aria-label="Gym streak" className="card-in" style={{ "--card-i": 3 } as CSSProperties}>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-label={`Gym streak: ${plural(n, "week")}. ${n ? `Since ${since}. ` : ""}${s.thisWeek ? "This week done" : n ? "Train this week to keep it" : "Train this week to start"}. Show all gym days`}
        onClick={() => setOpen(true)}
        className="flex w-full flex-col gap-5 rounded-2xl border border-outline p-4 text-left transition-colors hover:border-ink sm:p-6"
      >
        <span className="w-full">
          <SectionHead title="Gym streak">
            <ChevronRight className="size-6" aria-hidden />
          </SectionHead>
        </span>
        <span className="flex w-full flex-col gap-4 sm:flex-row sm:items-center sm:gap-10">
          <span className="shrink-0 font-display text-6xl leading-[0.85] font-bold tabular-nums">
            {n} <span className="text-2xl text-ink-subtle">{n === 1 ? "week" : "weeks"}</span>
          </span>
          <span className="flex min-w-0 flex-1 flex-col gap-3">
            <Chain s={s} />
            <span className="flex justify-between gap-3 text-sm sm:justify-start sm:gap-8 text-ink-variant">
              {n > 0 && <span>Since {since}</span>}
              <span className="inline-flex items-center gap-1.5">
                {s.thisWeek ? <Check className="size-4 text-ink" strokeWidth={3} aria-hidden /> : <span className="size-3.5 rounded-full border-2 border-dashed border-ink-subtle" />} This week
              </span>
            </span>
          </span>
        </span>
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="gap-5 rounded-2xl border border-outline bg-background p-5 sm:max-w-md">
          <GymDays s={s} logs={logs} today={today} onClose={() => setOpen(false)} />
        </DialogContent>
      </Dialog>
    </section>
  );
}
