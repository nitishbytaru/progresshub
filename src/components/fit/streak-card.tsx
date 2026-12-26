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

/** The gym streak as a kettlebell on a chain, and every gym day behind it, a month at a time. Same as `mobile/src/streak-card.tsx`. */

const plural = (n: number, word: string) => `${n} ${n === 1 ? word : `${word}s`}`;
const shortDate = new Intl.DateTimeFormat("en", { month: "short", day: "numeric", timeZone: "UTC" });
const monthName = new Intl.DateTimeFormat("en", { month: "long", timeZone: "UTC" });
const at = (d: string) => new Date(`${d}T00:00:00Z`);
const shift = (month: string, by: number) => new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5)) - 1 + by, 1)).toISOString().slice(0, 7);

const W = 330;
const H = 192;
const MID = W / 2;
/** Where the two chains meet, and what the bell swings around. */
const JOINT = 54;
/** Links drawn on a side: more than hold weeks, so the chain runs off a wide card too. */
const SIDE = 11;
const WEEKS = 12;
const PITCH = 28;
const LINK = { w: 37, h: 22 };
const HANDLE = `M${MID - 30} 122C${MID - 42} 86 ${MID - 28} 79 ${MID} 79C${MID + 28} 79 ${MID + 42} 86 ${MID + 30} 122`;

/** One side of the chain, from the joint out past the card's edge. Each link passes over the next at the bottom. */
function Links({ colors }: { colors: string[] }) {
  const x = (i: number) => 2 + i * PITCH;
  const r = LINK.h / 2;
  return colors.map((c, i) => {
    const box = { x: x(i), y: -r, width: LINK.w, height: LINK.h, rx: r, fill: "none" };
    const over = i ? `M${x(i - 1) + LINK.w - r - 3} ${r}h3A${r} ${r} 0 0 0 ${x(i - 1) + LINK.w} 0` : "";
    return (
      <Fragment key={i}>
        <rect {...box} stroke="var(--rubber)" strokeWidth={9.5} />
        <rect {...box} stroke={c} strokeWidth={6} />
        {over && <path d={over} fill="none" stroke="var(--rubber)" strokeWidth={9.5} />}
        {over && <path d={over} fill="none" stroke={colors[i - 1]} strokeWidth={6} strokeLinecap="round" />}
      </Fragment>
    );
  });
}

/**
 * The gym streak as a kettlebell on a chain. The link that holds the bell is this week: chalk once you train, dashed until
 * then. The weeks before it are the steel links, from the bell outwards, twelve at most; the rest of the chain is dark.
 */
function StreakBell({ s }: { s: StreakStats }) {
  const n = s.weekStreak;
  const before = s.thisWeek ? n - 1 : n;
  // Last week hangs on the right of the bell, the one before it on the left, and so on.
  const side = (k: 0 | 1) => Array.from({ length: SIDE }, (_, i) => (i * 2 + k < Math.min(WEEKS, before) ? "var(--steel)" : "var(--track)"));
  const holder = { x: MID - 11, y: JOINT - 13, width: 22, height: 54, rx: 11, fill: "none" };
  const ink = n ? "var(--rubber)" : "var(--chalk)";
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="block w-full overflow-visible font-display font-bold" aria-hidden>
      <g transform={`translate(${MID} ${JOINT}) rotate(-12)`}><Links colors={side(0)} /></g>
      <g transform={`translate(${MID} ${JOINT}) scale(-1 1) rotate(-12)`}><Links colors={side(1)} /></g>
      <g className="bell-swing" style={{ transformOrigin: `${MID}px ${JOINT}px` }}>
        <path d={HANDLE} fill="none" stroke="var(--rubber)" strokeWidth={17} />
        <path d={HANDLE} fill="none" stroke="var(--steel)" strokeWidth={12} />
        <path d={`M${MID - 24} 189A46 46 0 1 1 ${MID + 24} 189Z`} fill="var(--steel)" />
        <circle cx={MID} cy={149.5} r={36} fill={n ? "var(--chalk)" : "var(--rubber)"} stroke="rgb(0 0 0 / 0.3)" strokeWidth={4} />
        <text x={MID} y={160} fill={ink} fontSize={n > 99 ? 34 : 44} textAnchor="middle">{n}</text>
        <text x={MID} y={174} fill={ink} fontSize={13} letterSpacing={0.6} textAnchor="middle">{n === 1 ? "WEEK" : "WEEKS"}</text>
        {s.thisWeek && <rect {...holder} stroke="var(--rubber)" strokeWidth={9.5} />}
        <rect {...holder} stroke="var(--chalk)" strokeWidth={s.thisWeek ? 6 : 2.5} strokeDasharray={s.thisWeek ? undefined : "5 4"} />
      </g>
    </svg>
  );
}

const MOST = 25;
/** Hand-drawn, so no two strokes stand quite the same: how far each one's top leans. */
const LEAN = [1.5, -0.5, 1, 0];
/** The streak small enough for a window's title: the number and its chalk tally, a stroke a week, every fifth struck across. This week's is faint until you train. */
function StreakTally({ s }: { s: StreakStats }) {
  const marks = Math.min(MOST, s.weekStreak + (s.thisWeek ? 0 : 1));
  const left = (i: number) => 4 + Math.floor(i / 5) * 37;
  const stroke = (i: number) => {
    const x = left(i);
    const k = i % 5;
    return k === 4 ? `M${x - 2} 19L${x + 23} 5` : `M${x + k * 7 + LEAN[k]} 2L${x + k * 7} 22`;
  };
  return (
    <span className="flex items-center gap-3" aria-hidden>
      {s.weekStreak}
      <svg width={left(marks - 1) + 28} height={24}>
        {Array.from({ length: marks }, (_, i) => (
          <path key={i} d={stroke(i)} stroke="var(--chalk)" strokeWidth={2.75} strokeLinecap="round" opacity={i === marks - 1 && !s.thisWeek ? 0.35 : 1} />
        ))}
      </svg>
    </span>
  );
}

/** A month on the wall: every gym day is its plate, cut by muscle like the week on Home, every other day a dot. No dates: they were too much text. A day opens in the log window. */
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
                className="group relative grid h-11.5 place-items-center rounded-xl enabled:hover:bg-hover"
              >
                {l?.gym ? <PlateDisc muscles={l.muscles} className="size-10" /> : day === today ? <span className="size-10 rounded-full border-2 border-ink" /> : <span className={`size-1.5 rounded-full bg-ink-variant ${day > today ? "opacity-30" : ""}`} />}
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}

/** Behind the bell: the streak as the title over a month of plates, nothing else. */
function GymDays({ s, logs, today, onClose }: { s: StreakStats; logs: FitLog[]; today: string; onClose: () => void }) {
  const now = today.slice(0, 7);
  const [month, setMonth] = useState(now);
  const byDay = useMemo(() => new Map(logs.map((l) => [l.day, l])), [logs]);
  const oldest = logs.reduce((a, l) => (l.day < a ? l.day : a), today).slice(0, 7);
  const count = logs.filter((l) => l.gym && l.day.startsWith(month)).length;
  const arrow = "grid size-11 shrink-0 place-items-center rounded-full text-ink-variant hover:bg-hover hover:text-ink disabled:opacity-30 disabled:hover:bg-transparent";
  return (
    <>
      <DialogTitle className="font-display text-3xl leading-none font-bold uppercase">
        {s.weekStreak ? (
          <>
            <span className="sr-only">{plural(s.weekStreak, "week")} in a row</span>
            <StreakTally s={s} />
          </>
        ) : (
          "Gym streak"
        )}
      </DialogTitle>
      <div className="-mx-2 flex items-center">
        <button type="button" aria-label="Earlier month" disabled={month <= oldest} onClick={() => setMonth(shift(month, -1))} className={arrow}>
          <ChevronLeft className="size-5" aria-hidden />
        </button>
        <p aria-live="polite" className="flex-1 text-center font-display text-2xl leading-none font-bold uppercase">
          {monthName.format(at(`${month}-01`))}
          <span className="sr-only">: {plural(count, "gym day")}</span>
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
    </>
  );
}

export function StreakCard({ s, logs, today }: { s: StreakStats; logs: FitLog[]; today: string }) {
  const [open, setOpen] = useState(false);
  const n = s.weekStreak;
  const since = shortDate.format(at(addDays(weekStart(today), -7 * (s.thisWeek ? n - 1 : n))));
  return (
    <section aria-label="Gym streak" className="card-in flex min-w-0" style={{ "--card-i": 3 } as CSSProperties}>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-label={`Gym streak: ${plural(n, "week")}. ${n ? `Since ${since}. ` : ""}${s.thisWeek ? "This week done" : n ? "Train this week to keep it" : "Train this week to start"}. Show all gym days`}
        onClick={() => setOpen(true)}
        className="flex w-full flex-col justify-between gap-5 overflow-hidden rounded-2xl border border-outline p-4 text-left transition-colors hover:border-ink sm:p-6"
      >
        <span className="w-full">
          <SectionHead title="Gym streak">
            <ChevronRight className="size-6" aria-hidden />
          </SectionHead>
        </span>
        {/* The chain runs off both edges of the card; the dates sit in the free corners beside the bell. */}
        <span className="relative -mx-4 block self-stretch sm:-mx-6">
          <span className="mx-auto block max-w-[28.75rem]"><StreakBell s={s} /></span>
          <span className="absolute inset-x-4 bottom-0 flex items-end justify-between text-sm text-ink-variant sm:inset-x-6">
            <span>
              {n > 0 && (
                <>
                  Since <span className="block font-display text-xl leading-6 font-bold text-ink">{since}</span>
                </>
              )}
            </span>
            <span className="flex flex-col items-end">
              This week
              <span className="grid h-6 place-items-center">{s.thisWeek ? <Check className="size-5 text-ink" strokeWidth={3} aria-hidden /> : <span className="size-4 rounded-full border-[1.5px] border-dashed border-ink-variant" />}</span>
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
