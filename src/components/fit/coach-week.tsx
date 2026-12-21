"use client";

import { useTransition, type CSSProperties } from "react";
import { MotionConfig, motion } from "motion/react";
import { RefreshCw, Sparkles } from "lucide-react";
import { generateWeekPlan } from "@/app/(fit)/fit/coach/actions";
import { musclesText, type MergedDay } from "@/lib/fit-coach-plan";
import { fitBusy, fitError, fitToast } from "./fit-toast";
import { PlateLoader } from "./plate-loader";
import { SectionHead } from "./section-head";
import { muscleLabel } from "@/lib/fit-units";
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

/**
 * The training week on Home's barbell: a solid plate per session done, an outline for today's, and every session
 * named under its day. A filled button only when there is something to plan or fix; otherwise a quiet re-plan icon.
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

  const bar: BarbellDay[] = days.map((d) => {
    const done = d.status === "done";
    const session = !d.rest && d.muscles.length > 0;
    const state: BarbellDay["state"] = done ? "done" : d.rest ? "rest" : d.status === "missed" ? (session ? "missed" : "open") : session ? "planned" : d.day > today ? "future" : "open";
    const sub = d.rest ? null : (
      <span className="flex flex-col text-center text-xs leading-tight sm:text-base sm:leading-tight">
        {d.muscles.map((m) => (
          <span key={m} className={done ? "" : "text-ink-variant"}>
            {muscleLabel(m)}
          </span>
        ))}
      </span>
    );
    return { day: d.day, muscles: d.muscles, state, isToday: d.day === today, sub, text: `${d.day === today ? "Today" : d.weekday}: ${says(d, hasPlan)}` };
  });

  const run = () =>
    start(async () => {
      fitBusy(hasPlan ? "Re-planning your week…" : "Planning your week…");
      const r = await generateWeekPlan();
      if (r.error) return void fitError(r.error, "Plan not saved");
      fitToast({
        title: hasPlan ? "Schedule updated" : "Your week is planned",
        detail: r.source === "rules" ? "Planned from your training history (AI was busy)" : "Completed days kept; the rest is planned around them",
        mood: "proud",
      });
    });

  return (
    <MotionConfig reducedMotion="user">
      <section aria-label="This week's training" className="card-in flex flex-col gap-8 rounded-2xl border border-outline p-4 sm:gap-10 sm:p-8" style={{ "--card-i": 1 } as CSSProperties}>
        <SectionHead title="This week">
          <span className="flex items-center gap-2">
            <span>
              <span className="text-ink">{completedGym}</span>/{gymTarget} done
            </span>
            {!act && (
              <button type="button" onClick={run} disabled={pending} aria-label="Re-plan the remaining days" title="Re-plan the remaining days" className="-my-3 -mr-3 grid size-11 place-items-center rounded-full transition-colors hover:bg-hover hover:text-ink disabled:opacity-60">
                {pending ? <PlateLoader size="sm" /> : <RefreshCw className="size-4" aria-hidden />}
              </button>
            )}
          </span>
        </SectionHead>

        <WeekBarbell key={planKey} days={bar} />

        {act && (
          <motion.button
            type="button"
            onClick={run}
            disabled={pending}
            whileTap={{ scale: 0.96 }}
            className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-primary px-6 font-bold text-primary-foreground transition-colors hover:bg-primary-hover disabled:opacity-60 sm:w-fit"
          >
            {pending ? <PlateLoader size="sm" /> : hasPlan ? <RefreshCw className="size-4" aria-hidden /> : <Sparkles className="size-4" aria-hidden />}
            {pending ? "Planning…" : hasPlan ? "Update my week" : "Plan my week"}
          </motion.button>
        )}
      </section>
    </MotionConfig>
  );
}
