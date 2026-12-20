import { Suspense } from "react";
import { cookies } from "next/headers";
import { EmptyHome, WeightBlock } from "@/components/fit/home-cards";
import { TrendChart } from "@/components/fit/trend-chart";
import { TrainingBoard } from "@/components/fit/training-board";
import { getProfile, getWeights } from "@/lib/fit";
import { LogHistory } from "@/components/fit/log-history";
import { streakStats } from "@/lib/fit-insights";
import { StreakCard } from "@/components/fit/streak-card";
import { addDays, analyze, weekStart } from "@/lib/fit-stats";
import { UNIT_COOKIE, isUnit } from "@/lib/fit-units";

/** Home: the week as a loaded bar, this week's weigh-ins, then the weight trend. */
export default function FitHome() {
  return (
    <>
      <h1 className="sr-only">Your training</h1>
      <Suspense
        fallback={
          <div className="flex flex-col gap-5 pt-4" aria-hidden>
            {["h-[190px]", "h-[180px]", "h-[300px]"].map((h) => (
              <div key={h} className={`${h} animate-pulse rounded-2xl border border-outline-variant`} />
            ))}
          </div>
        }
      >
        <Analysis />
      </Suspense>
    </>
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
    <div className="grid grid-cols-1 gap-5 pt-4 md:grid-cols-12 md:gap-6 lg:gap-x-10 lg:gap-y-8 lg:pt-8">
      <TrainingBoard
        s={s}
        unit={unit}
        today={today}
        weight={<WeightBlock s={s} unit={unit} goal={profile?.goal ?? null} />}
        after={<StreakCard s={streakStats(logs, today)} today={today} />}
      />

      <LogHistory
        mode="home"
        logs={logs}
        today={today}
        unit={unit}
        goal={profile?.goal ?? null}
        week={Array.from({ length: 7 }, (_, i) => addDays(weekStart(today), i))}
      />

      <TrendChart
        points={s.trend}
        gym={logs.filter((l) => l.gym).map((l) => ({ day: l.day, muscles: l.muscles }))}
        unit={unit}
        target={profile?.goal === "maintain" ? null : (profile?.target_kg ?? null)}
      />
    </div>
  );
}
