import { Suspense } from "react";
import { cookies } from "next/headers";
import { EmptyHome } from "@/components/fit/home-cards";
import { TrainingBoard } from "@/components/fit/training-board";
import { WeightTrend } from "@/components/fit/weight-trend";
import { getProfile, getWeights } from "@/lib/fit";
import { streakStats } from "@/lib/fit-insights";
import { StreakCard } from "@/components/fit/streak-card";
import { analyze } from "@/lib/fit-stats";
import { UNIT_COOKIE, isUnit } from "@/lib/fit-units";

/** Home: the week on the bar, then the split and the weight, then one row of streaks. */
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
  const s = analyze(logs, today, gymBefore);
  const profile = await getProfile();
  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      <TrainingBoard
        s={s}
        logs={logs}
        unit={unit}
        today={today}
        target={profile?.gym_days_target ?? null}
        weight={<WeightTrend s={s} today={today} unit={unit} goal={profile?.goal ?? null} targetKg={profile?.target_kg ?? null} />}
      />
      <StreakCard s={streakStats(logs, today)} today={today} />
    </div>
  );
}
