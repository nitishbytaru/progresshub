import { Suspense } from "react";
import { cookies } from "next/headers";
import { EmptyHome } from "@/components/fit/home-cards";
import { TrainingBoard } from "@/components/fit/training-board";
import { WeightCard } from "@/components/fit/weight-card";
import { getProfile, getUserId, getWeekPlan, getWeights } from "@/lib/fit";
import { streakStats } from "@/lib/fit-insights";
import { StreakCard } from "@/components/fit/streak-card";
import { homeStats, nextSession } from "@/lib/fit-next";
import { weekStart } from "@/lib/fit-stats";
import { UNIT_COOKIE, isUnit } from "@/lib/fit-units";

/** Home, the app's four cards: the week and what to train next, then the weight and the gym streak. */
export default function FitHome() {
  return (
    <Suspense
      fallback={
        <div className="flex flex-col gap-14 pt-10" aria-hidden>
          <div className="h-14 w-72 animate-pulse rounded-md bg-track" />
          <div className="my-24 h-3 animate-pulse rounded-full bg-track" />
        </div>
      }
    >
      <Analysis />
    </Suspense>
  );
}

async function Analysis() {
  const [{ today, logs, gymBefore }, jar] = await Promise.all([getWeights(), cookies()]);
  if (!logs.length) return <EmptyHome />;
  const saved = jar.get(UNIT_COOKIE)?.value;
  const unit = isUnit(saved) ? saved : "kg";
  const s = homeStats(logs, today, gymBefore);
  const [profile, plan, uid] = await Promise.all([getProfile(), getWeekPlan(weekStart(today)), getUserId()]);
  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      <h1 className="sr-only">Home</h1>
      <TrainingBoard uid={uid ?? ""} s={s} logs={logs} unit={unit} today={today} target={profile?.gym_days_target ?? null} session={nextSession(plan, logs, today, profile?.gym_days_target ?? null)} />
      <div className="grid gap-4 sm:gap-6 lg:grid-cols-2">
        <WeightCard s={s} today={today} unit={unit} goal={profile?.goal ?? null} targetKg={profile?.target_kg ?? null} />
        <StreakCard s={streakStats(logs, today)} logs={logs} today={today} />
      </div>
    </div>
  );
}
