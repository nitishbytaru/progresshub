"use client";

import { useState, useTransition, type CSSProperties } from "react";
import { MotionConfig, motion } from "motion/react";
import { ChevronRight, Moon, RefreshCw, Sparkles, X } from "lucide-react";
import { generateWeekPlan } from "@/app/(fit)/fit/coach/actions";
import { musclesText, type MergedDay } from "@/lib/fit-coach-plan";
import { fitBusy, fitError, fitToast } from "./fit-toast";
import { FitWindow } from "./fit-window";
import { PlateDisc } from "./plate-disc";
import { PlateLoader } from "./plate-loader";
import { SectionHead } from "./section-head";
import { WeekBarbell, type BarbellDay } from "./week-barbell";

/** One day in words, for screen readers and the tooltip. */
function says(d: MergedDay, hasPlan: boolean) {
  const was = d.swapped && d.planned ? `, planned ${musclesText(d.planned.muscles)}` : "";
  if (d.status === "done") return `${d.muscles.length ? musclesText(d.muscles) : "Gym"} done${was}`;
  if (d.status === "rest-logged") return `rested${was}`;
  if (d.status === "off") return "day off";
  if (d.status === "missed") return d.planned && !d.planned.rest ? `${musclesText(d.planned.muscles)} not logged` : "not logged";
  if (!hasPlan) return "not planned yet";
  return `${d.rest ? "rest" : `${musclesText(d.muscles)} planned`}${d.note ? `, ${d.note}` : ""}`;
}

const STATE: Partial<Record<MergedDay["status"], string>> = { done: "Done", "rest-logged": "Rested", missed: "Missed", today: "Today", planned: "Planned" };

/** One day on the bar that stands on its end: its plate, what it was for, and how it went. */
function DayLine({ d, today, hasPlan }: { d: MergedDay; today: string; hasPlan: boolean }) {
  const session = !d.rest && d.muscles.length > 0;
  const done = d.status === "done";
  // A planned rest day nobody logged was still a rest.
  const missed = d.status === "missed" && !d.rest;
  const isToday = d.day === today;
  const name = session ? musclesText(d.muscles) : done ? "Gym" : d.rest ? "Rest" : missed ? "Not logged" : "Open";
  const state = (d.status !== "planned" || session) && (d.status !== "missed" || missed) ? STATE[d.status] : undefined;
  return (
    <li className="group flex min-h-15 items-center gap-3">
      <span className="sr-only">{`${isToday ? "Today" : d.weekday}: ${says(d, hasPlan)}`}</span>
      <span aria-hidden className={`w-9 text-sm font-bold ${isToday ? "" : "text-ink-variant"}`}>{d.weekday.slice(0, 3)}</span>
      <span aria-hidden className="relative grid w-[42px] place-items-center">
        {(session && !missed) || done ? (
          <PlateDisc muscles={d.muscles} hole={done ? 30 : 74} className="size-[42px]" />
        ) : (
          <span className="grid size-[30px] place-items-center rounded-full border border-outline bg-background text-ink-variant">{missed ? <X className="size-4" strokeWidth={3} /> : d.rest ? <Moon className="size-4" /> : null}</span>
        )}
      </span>
      <span aria-hidden className="flex min-w-0 flex-1 items-center gap-3 self-stretch border-t border-outline-variant group-first:border-0">
        <span className="flex min-w-0 flex-1 flex-col">
          <span className={`text-[1.0625rem] leading-snug ${session ? "font-bold" : ""} ${session && !missed ? "" : "text-ink-variant"}`}>{name}</span>
          {d.swapped && d.planned && <span className="text-[0.8125rem] text-ink-variant">Planned {musclesText(d.planned.muscles)}</span>}
        </span>
        {state && <span className={`text-[0.8125rem] ${isToday ? "font-bold" : "text-ink-variant"}`}>{state}</span>}
      </span>
    </li>
  );
}

/**
 * The training week on Home's barbell: a solid plate per session done, an outline for today's. The count opens the week in full,
 * a plate per day on a bar standing on its end. The card has a button only when there is something to plan or fix.
 */
export function CoachWeek({
  days,
  hasPlan,
  needsUpdate,
  planKey,
  gymTarget,
  completedGym,
  today,
}: {
  days: MergedDay[];
  hasPlan: boolean;
  needsUpdate: boolean;
  /** Changes on every (re)generation, so the cards flip in again. */
  planKey: string;
  gymTarget: number;
  completedGym: number;
  today: string;
}) {
  const [pending, start] = useTransition();
  const act = !hasPlan || needsUpdate;
  const [open, setOpen] = useState(false);

  const bar: BarbellDay[] = days.map((d) => {
    const done = d.status === "done";
    const session = !d.rest && d.muscles.length > 0;
    const state: BarbellDay["state"] = done ? "done" : d.rest ? "rest" : d.status === "missed" ? (session ? "missed" : "open") : session ? "planned" : d.day > today ? "future" : "open";
    return { day: d.day, muscles: d.muscles, state, isToday: d.day === today, text: `${d.day === today ? "Today" : d.weekday}: ${says(d, hasPlan)}` };
  });

  const run = () =>
    start(async () => {
      fitBusy(hasPlan ? "Re-planning your week…" : "Planning your week…");
      const r = await generateWeekPlan();
      if (r.error) return void fitError(r.error, "Plan not saved");
      fitToast({
        title: hasPlan ? "Schedule updated" : "Your week is planned",
        detail: r.source === "rules" ? "Planned from your training history (AI was busy)" : "Completed days kept; the rest is planned around them",
      });
    });

  const button = (
    <motion.button
      type="button"
      onClick={run}
      disabled={pending}
      whileTap={{ scale: 0.96 }}
      className={`inline-flex h-12 w-full items-center justify-center gap-2 rounded-full px-6 font-bold transition-colors disabled:opacity-60 ${act ? "bg-primary text-primary-foreground hover:bg-primary-hover" : "border border-outline hover:border-ink hover:bg-hover"}`}
    >
      {pending ? <PlateLoader size="sm" /> : hasPlan ? <RefreshCw className="size-4" aria-hidden /> : <Sparkles className="size-4" aria-hidden />}
      {pending ? "Planning…" : !hasPlan ? "Plan my week" : needsUpdate ? "Update my week" : "Plan the rest again"}
    </motion.button>
  );

  return (
    <MotionConfig reducedMotion="user">
      <section aria-label="This week's training" className="card-in flex flex-col gap-8 rounded-2xl border border-outline p-4 sm:gap-10 sm:p-8" style={{ "--card-i": 1 } as CSSProperties}>
        <SectionHead title="This week">
          <button type="button" onClick={() => setOpen(true)} aria-label={`${completedGym} of ${gymTarget} gym days done. Show the week`} className="-my-3 -mr-2 flex h-12 items-center gap-1 rounded-full pl-3 hover:text-ink">
            <span>
              <span className="text-ink">{completedGym}</span>/{gymTarget} done
            </span>
            <ChevronRight className="size-5" aria-hidden />
          </button>
        </SectionHead>

        <WeekBarbell key={planKey} days={bar} />

        {act && <div className="flex sm:w-72">{button}</div>}
      </section>
      {open && (
        <FitWindow title="This week" onClose={() => setOpen(false)} className="max-h-[94dvh] overflow-y-auto [scrollbar-width:none]">
          <p className="font-display text-[3.5rem] leading-none font-bold tabular-nums">
            {completedGym} <span className="text-xl text-ink-variant">/ {gymTarget} gym days</span>
          </p>
          <div className="relative py-2.5">
            <span aria-hidden className="absolute inset-y-0 left-[65px] w-2 rounded bg-steel" />
            <span aria-hidden className="absolute top-1.5 left-[57px] h-1.5 w-6 rounded-[2px] bg-steel" />
            <span aria-hidden className="absolute bottom-1.5 left-[57px] h-1.5 w-6 rounded-[2px] bg-steel" />
            <ul className="relative">
              {days.map((d) => (
                <DayLine key={d.day} d={d} today={today} hasPlan={hasPlan} />
              ))}
            </ul>
          </div>
          {button}
        </FitWindow>
      )}
    </MotionConfig>
  );
}
