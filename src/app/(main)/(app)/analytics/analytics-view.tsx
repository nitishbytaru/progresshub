import { FirstLogPrompt } from "@/components/progress/page-skeleton";
import { LapHero } from "@/components/progress/lap-hero";
import { DailyGains } from "@/components/progress/daily-gains";
import { PaceDials } from "@/components/progress/pace-dials";
import { TargetDateCard } from "@/components/progress/target-date-card";
import { TrajectoryChart } from "@/components/progress/trajectory-chart";
import type { Progress } from "@/lib/data";

/** The Analytics screen for one creator's progress. Pure: the page loads the data. */
export function AnalyticsView({ p, origin, savedTarget }: { p: Progress; origin: string; savedTarget?: string }) {
  const { latest, rows } = p;
  if (!latest || rows.length < 2) {
    return (
      <div className="flex flex-col gap-4 sm:gap-6 lg:gap-8">
        <h1 className="sr-only sm:not-sr-only text-[1.75rem] leading-tight font-bold tracking-[-0.025em] sm:text-[2rem]">Analytics</h1>
        {latest && <LapHero total={latest.total} logged={rows.map((r) => r.date)} today={p.today} />}
        <FirstLogPrompt
          title={latest ? "One more day and the forecast unlocks" : "Nothing to analyse yet"}
          body="Projections need at least two days of logs to measure your pace. Log today, then come back tomorrow."
          short="Needs 2 days of logs. Back tomorrow."
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 sm:gap-6 lg:gap-8">
      <header className="max-sm:absolute">
        <h1 className="sr-only sm:not-sr-only text-[1.75rem] leading-tight font-bold tracking-[-0.025em] sm:text-[2rem]">Analytics</h1>
        <p className="mt-1 hidden max-w-[60ch] sm:block text-sm text-muted-foreground">
          Projections assume your pace stays the same. They&apos;re estimates, not promises.
        </p>
      </header>

      <LapHero total={latest.total} logged={rows.map((r) => r.date)} today={p.today} />

      <section className="panel-dark rounded-2xl p-4 sm:p-6">
        <h2 className="mb-4 text-xl font-bold tracking-[-0.015em] sm:mb-5">When you&apos;ll reach 500K</h2>
        <PaceDials
          bestDay={Math.max(0, ...rows.map((r) => r.delta ?? 0))}
          paces={[
            { label: "Last 7 days", perDay: p.pace7, eta: p.eta },
            { label: "Last 28 days", perDay: p.pace28, eta: p.etaSlow },
          ]}
        />
        <div className="mt-6 sm:mt-8">
          <TrajectoryChart rows={rows} eta={p.eta} pace={p.pace7} etaSlow={p.etaSlow} paceSlow={p.pace28} height="h-64 sm:h-80" />
        </div>
      </section>

      <section className="panel-dark rounded-2xl p-4 sm:p-6">
        <h2 className="mb-5 text-xl font-bold tracking-[-0.015em]">Daily gains</h2>
        <DailyGains rows={rows} today={p.today} />
      </section>

      <TargetDateCard total={latest.total} from={latest.date} today={p.today} pace7={p.pace7} savedTarget={savedTarget}
        share={p.profile.handle ? { handle: p.profile.handle, origin } : undefined}
      />
    </div>
  );
}
