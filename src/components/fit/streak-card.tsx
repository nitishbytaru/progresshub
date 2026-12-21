import type { CSSProperties, ReactNode } from "react";
import type { StreakStats } from "@/lib/fit-insights";

const MAX_PLATES = 12;

function Stat({ label, value, unit, title, children }: { label: string; value: number; unit: string; title: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-3 rounded-2xl border border-outline p-4 sm:p-5" title={title}>
      <dt className="text-sm text-ink-variant">{label}</dt>
      <dd className="flex flex-col gap-4">
        <span className="font-display text-4xl leading-none font-bold tabular-nums">
          {value}
          <span className="ml-1.5 text-lg text-ink-subtle">{unit}</span>
        </span>
        <span aria-hidden className="flex h-8 items-end">{children}</span>
      </dd>
    </div>
  );
}

/**
 * Home's closing row, four quiet numbers: gym weeks in a row (chalk plates on a sleeve, dashed while this week
 * has no gym day), gym days this month and this year, days logged in a row. All chalk: colour means a muscle.
 */
export function StreakCard({ s, today }: { s: StreakStats; today: string }) {
  const n = s.weekStreak;
  const maxMonth = Math.max(1, ...s.perMonth.map((v) => v ?? 0));
  const plural = (v: number, w: string) => (v === 1 ? w : `${w}s`);
  const strip = (days: { day: string; on: boolean; future?: boolean }[]) => (
    <span className="flex h-3 w-full gap-px sm:gap-0.5">
      {days.map((d) => (
        <span key={d.day} className={`flex-1 rounded-[2px] ${d.future ? "bg-outline-variant" : d.on ? "bg-ink" : "bg-track"} ${d.day === today ? "h-5 -translate-y-2" : ""}`} />
      ))}
    </span>
  );

  return (
    <section aria-label="Streaks and totals" className="card-in" style={{ "--card-i": 3 } as CSSProperties}>
      <dl className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
        <Stat label={s.thisWeek ? "Gym streak" : n ? "Train to keep it" : "Gym streak"} value={n} unit={plural(n, "week")} title={`Best ${s.bestWeekStreak} ${plural(s.bestWeekStreak, "week")}`}>
          <span className="relative flex h-full w-full items-center gap-[2px] pl-3">
            <span className="absolute inset-x-0 h-1.5 rounded-full bg-steel" />
            <span className="absolute left-1 h-5 w-1 rounded-[1px] bg-steel" />
            {Array.from({ length: Math.min(n, MAX_PLATES) }, (_, i) => (
              <span key={i} className="relative h-full w-2 rounded-[2px] bg-ink" />
            ))}
            {!s.thisWeek && <span className="relative h-full w-2 rounded-[2px] border border-dashed border-ink bg-background" />}
          </span>
        </Stat>
        <Stat label="This month" value={s.month} unit={plural(s.month, "gym day")} title="Gym days this month">
          {strip(s.monthDays.map((d) => ({ day: d.day, on: d.gym, future: d.future })))}
        </Stat>
        <Stat label="This year" value={s.year} unit={plural(s.year, "gym day")} title="Gym days this year, by month">
          <span className="flex h-full w-full items-end gap-0.5 sm:gap-1">
            {s.perMonth.map((v, m) => (
              <span key={m} className={`flex-1 rounded-[2px] ${v === null ? "bg-outline-variant" : !v ? "bg-track" : m === s.monthIndex ? "bg-ink" : "bg-steel"}`} style={{ height: `${Math.max(10, ((v ?? 0) / maxMonth) * 100)}%` }} />
            ))}
          </span>
        </Stat>
        <Stat label="Logged in a row" value={s.dayStreak} unit={plural(s.dayStreak, "day")} title="Days logged in a row, and the last 14 days">
          {strip(s.last14.map((d) => ({ day: d.day, on: d.logged })))}
        </Stat>
      </dl>
    </section>
  );
}
