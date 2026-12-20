import type { Metadata } from "next";
import { Suspense } from "react";
import { cookies } from "next/headers";
import {
  getCustomExercises,
  getProfile,
  getSets,
  getWeights,
  trainerReady,
} from "@/lib/fit";
import { LogFlow } from "@/components/fit/log-flow";
import { LogStage } from "@/components/fit/log-stage";
import { SetLogger } from "@/components/fit/set-logger";
import type { FlowGoal } from "@/lib/fit-mascot";
import { e1rm } from "@/lib/fit-exercises";
import { addDays } from "@/lib/fit-stats";
import { UNIT_COOKIE, isUnit } from "@/lib/fit-units";

const isGoal = (v: unknown): v is FlowGoal => v === "lose" || v === "maintain" || v === "gain";

export const metadata: Metadata = { title: "Log" };

const HEADING = (
  <h1 className="font-display text-5xl leading-[0.9] font-bold tracking-[-0.01em] uppercase sm:text-6xl">
    Weigh in.
    <br />
    <span className="text-ink-subtle">Load the bar.</span>
  </h1>
);

export default function FitLog() {
  return (
    <Suspense
      fallback={
        <>
          <div className="pt-6 pb-6 sm:pt-10 lg:pb-8">{HEADING}</div>
          <div className="h-[420px] animate-pulse rounded-2xl border border-outline-variant" aria-hidden />
        </>
      }
    >
      <Logger />
    </Suspense>
  );
}

async function Logger() {
  const [{ today, logs, gymBefore }, jar, profile] = await Promise.all([
    getWeights(),
    cookies(),
    getProfile(),
  ]);
  // Goal for Dumbo's verdicts: the profile's, else what the flow remembered in its cookie.
  const cookieGoal = jar.get("fit_goal")?.value;
  const goal = profile?.goal ?? (isGoal(cookieGoal) ? cookieGoal : null);
  const saved = jar.get(UNIT_COOKIE)?.value;
  const unit = isUnit(saved) ? saved : "kg";
  const [sets, history, ready, customEx] = await Promise.all([
    getSets(today, today),
    getSets(addDays(today, -365), addDays(today, -1)),
    trainerReady(),
    getCustomExercises(),
  ]);
  // Last set per exercise (today first, then history) so reps/weight start where you left off.
  const last: Record<string, { reps: number; weight_kg: number }> = {};
  [...history, ...sets].forEach((x) => (last[x.exercise_key] = { reps: x.reps, weight_kg: x.weight_kg }));
  const bests: Record<string, number> = {};
  history.forEach(
    (s) =>
      (bests[s.exercise_key] = Math.max(
        bests[s.exercise_key] ?? 0,
        e1rm(s.weight_kg, s.reps),
      )),
  );
  const todayLog = logs.find((l) => l.day === today);
  return (
    <LogStage
      heading={HEADING}
      gymToday={Boolean(todayLog?.gym)}
      weigh={<LogFlow inline data={{ today, logs, gymBefore, unit, goal, goalFromProfile: Boolean(profile) }} />}
      sets={
        ready ? (
          <SetLogger
              day={today}
              sets={sets}
              bests={bests}
              last={last}
              unit={unit}
              defaultMuscles={todayLog?.muscles ?? []}
              custom={customEx}
            />
        ) : null
      }
    />
  );
}
