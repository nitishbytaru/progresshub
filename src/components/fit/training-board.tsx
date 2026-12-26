"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import type { Session } from "@/lib/fit-next";
import type { FitLog, FitStats } from "@/lib/fit-stats";
import { PLATE, fmtWeight, muscleLabel, type Muscle, type Unit } from "@/lib/fit-units";
import { OpenLogButton } from "./log-launcher";
import { SectionHead } from "./section-head";
import { TrainNext } from "./train-next";
import { WeekBarbell, type BarbellDay } from "./week-barbell";

const fullDay = new Intl.DateTimeFormat("en", { weekday: "long", day: "numeric", month: "short", timeZone: "UTC" });

/** This week's seven days for the barbell. */
function barbellDays(s: FitStats, logs: FitLog[], today: string, unit: Unit): BarbellDay[] {
  const byDay = new Map(logs.map((l) => [l.day, l]));
  return s.gymWeek.map(({ day }) => {
    const l = byDay.get(day);
    const isToday = day === today;
    const name = isToday ? "Today" : fullDay.format(new Date(`${day}T00:00:00Z`));
    if (!l) return { day, muscles: [], state: day > today ? "future" : "open", isToday, text: `${name}: ${day > today ? "coming up" : "not logged, tap to log"}` };
    const what = l.gym ? l.muscles.map(muscleLabel).join(" + ") || "gym, no muscles tagged" : "rest day";
    const kg = fmtWeight(l.kg, unit);
    return { day, muscles: l.muscles, state: l.gym ? "done" : "rest", isToday, text: `${name}: ${what}, ${kg} ${unit}, tap to edit` };
  });
}

/** The bar shows one muscle: which one, how often this week, and the way back. */
function OnlyMuscle({ muscle, days, onClear }: { muscle: Muscle; days: number; onClear: () => void }) {
  return (
    <div role="status" className="flex items-center gap-3">
      <span aria-hidden className="grid size-10 place-items-center rounded-full font-display text-xl font-bold" style={days ? { background: PLATE[muscle].fill, color: PLATE[muscle].ink, boxShadow: "inset 0 0 0 3px rgb(0 0 0 / 0.3)" } : { boxShadow: `inset 0 0 0 3px ${PLATE[muscle].fill}` }}>
        {days}
      </span>
      <span className="flex flex-1 flex-col">
        <span className="font-display text-2xl leading-none font-bold uppercase">{muscleLabel(muscle)}</span>
        <span className="text-[0.8125rem] text-ink-variant"><span className="sr-only">{days} days </span>This week</span>
      </span>
      <button type="button" onClick={onClear} className="h-11 rounded-full border border-outline px-4 text-sm font-bold hover:border-ink hover:bg-hover">
        Show all
      </button>
    </div>
  );
}

/**
 * Home's first row: the week on its bar with the count in the heading, and what to train next. A muscle picked in the
 * Muscles window keeps only the days that trained it lit on the bar. Same two cards as `mobile/src/screens/fit-home.tsx`.
 */
export function TrainingBoard({ uid, s, logs, unit, today, target, session }: { uid: string; s: FitStats; logs: FitLog[]; unit: Unit; today: string; target: number | null; /** Coach's next session, when there is a plan. */ session: Session | null }) {
  const [highlight, setHighlight] = useState<Muscle | null>(null);
  const n = s.gymWeekCount;
  return (
    <div className="grid gap-4 pt-4 sm:gap-6 lg:grid-cols-[3fr_2fr]">
      <section aria-label="This week" className="card-in flex min-w-0 flex-col justify-between gap-5 rounded-2xl border border-outline p-4 sm:p-6">
        <SectionHead title="This week">
          <span aria-hidden>
            <span className="text-4xl leading-6 text-ink">{n}</span> {target ? `/ ${target} gym days` : n === 1 ? "gym day" : "gym days"}
          </span>
          <span className="sr-only">{target ? `${n} of ${target} gym days` : `${n} ${n === 1 ? "gym day" : "gym days"}`}</span>
        </SectionHead>
        {highlight && <OnlyMuscle muscle={highlight} days={s.gymWeek.filter((d) => d.muscles.includes(highlight)).length} onClear={() => setHighlight(null)} />}
        <WeekBarbell
          days={barbellDays(s, logs, today, unit)}
          goal={target ?? 0}
          highlight={highlight}
          empty={
            <OpenLogButton className="inline-flex h-12 items-center gap-1.5 rounded-full bg-primary px-6 font-bold text-primary-foreground ring-8 ring-background transition-colors hover:bg-primary-hover">
              <Plus className="size-4" aria-hidden /> Load the first plate
            </OpenLogButton>
          }
        />
      </section>
      <TrainNext uid={uid} muscles={s.muscles} session={session} onPick={setHighlight} />
    </div>
  );
}
