"use client";

import { useState, type CSSProperties, type ReactNode } from "react";
import { Plus } from "lucide-react";
import { rankMuscles, type Session } from "@/lib/fit-next";
import type { FitLog, FitStats } from "@/lib/fit-stats";
import { MUSCLES, PLATE, fmtWeight, muscleLabel, type Muscle, type Unit } from "@/lib/fit-units";
import { OpenLogButton } from "./log-launcher";
import { PlateDisc } from "./plate-disc";
import { SectionHead } from "./section-head";
import { WeekBarbell, type BarbellDay } from "./week-barbell";

const fullDay = new Intl.DateTimeFormat("en", { weekday: "long", day: "numeric", month: "short", timeZone: "UTC" });

/** This week's seven days for the barbell, with the weigh-in under each. */
function barbellDays(s: FitStats, logs: FitLog[], today: string, unit: Unit): BarbellDay[] {
  const byDay = new Map(logs.map((l) => [l.day, l]));
  return s.gymWeek.map(({ day }) => {
    const l = byDay.get(day);
    const isToday = day === today;
    const name = isToday ? "Today" : fullDay.format(new Date(`${day}T00:00:00Z`));
    if (!l) return { day, muscles: [], state: day > today ? "future" : "open", isToday, text: `${name}: ${day > today ? "coming up" : "not logged, tap to log"}` };
    const what = l.gym ? l.muscles.map(muscleLabel).join(" + ") || "gym, no muscles tagged" : "rest day";
    const kg = fmtWeight(l.kg, unit);
    return { day, muscles: l.muscles, state: l.gym ? "done" : "rest", isToday, sub: kg, text: `${name}: ${what}, ${kg} ${unit}, tap to edit` };
  });
}

const agoText = (n: number | null) => (n === null ? "Never" : n === 0 ? "Today" : n === 1 ? "Yesterday" : `${n} days ago`);

/**
 * Home's hero and the muscles. The page title is the week's count against the target, beside it what to train next,
 * and the loaded barbell under both is the week.
 * Tap a muscle: only the days that trained it stay lit on the bar, and the corner shows that muscle instead.
 */
export function TrainingBoard({ s, logs, unit, today, target, session, weight }: { s: FitStats; logs: FitLog[]; unit: Unit; today: string; target: number | null; /** Coach's next session, when there is a plan. */ session: Session | null; weight: ReactNode }) {
  const [highlight, setHighlight] = useState<Muscle | null>(null);
  const n = s.gymWeekCount;
  const trained = s.muscles.some((m) => m.lastDay);
  const { next } = rankMuscles(s.muscles);
  const nextUp = session?.muscles ?? (next ? [next] : []);
  const corner = highlight
    ? { label: "Last trained", muscles: [highlight], name: agoText(s.muscles.find((m) => m.muscle === highlight)!.daysAgo) }
    : { label: session ? `Next: ${session.when.split(".")[0]}` : "Train next", muscles: nextUp, name: nextUp.map(muscleLabel).join(" + ") };

  return (
    <>
      <section aria-label="This week" className="card-in flex flex-col pt-6 sm:pt-10">
        <div className="flex items-end justify-between gap-4 pb-6 sm:pb-8">
          <h1 className="font-display text-[clamp(2.5rem,12vw,3rem)] leading-[0.9] font-bold whitespace-nowrap uppercase sm:text-7xl">
            {!n ? "Load" : target ? `${n} of ${target}` : n}
            <span className="block text-ink-subtle">{!n ? "the bar" : n === 1 && !target ? "gym day" : "gym days"}</span>
          </h1>
          {corner.muscles.length > 0 && (
            <div role="status" className="flex min-w-0 items-center gap-3 sm:gap-4">
              <span className="flex min-w-0 flex-col items-end gap-1.5 text-right">
                <span className="text-sm leading-none text-ink-variant">{corner.label}</span>
                <span className="font-display text-2xl leading-[0.95] font-bold uppercase sm:text-4xl">{corner.name}</span>
              </span>
              <PlateDisc muscles={corner.muscles} className="size-14 sm:size-20" />
            </div>
          )}
        </div>
        <div className="flex flex-col gap-5 rounded-2xl border border-outline p-4 sm:p-6">
          <SectionHead title="This week">{highlight && <span className="font-sans text-sm">{muscleLabel(highlight)} only</span>}</SectionHead>
          <WeekBarbell
            days={barbellDays(s, logs, today, unit)}
            highlight={highlight}
            empty={
              <OpenLogButton className="inline-flex h-12 items-center gap-1.5 rounded-full bg-primary px-6 font-bold text-primary-foreground ring-8 ring-background transition-colors hover:bg-primary-hover">
                <Plus className="size-4" aria-hidden /> Load the first plate
              </OpenLogButton>
            }
          />
        </div>
      </section>

      <div className="grid gap-4 sm:gap-6 lg:grid-cols-2">
        <section aria-label={`Muscles, gym days in the last 30${trained ? "" : ". Tag muscles when you log a gym day to fill it"}`} className="card-in flex min-w-0 flex-col gap-8 rounded-2xl border border-outline p-4 sm:p-6" style={{ "--card-i": 1 } as CSSProperties}>
          <SectionHead title="Muscles">
            {highlight ? (
              <button type="button" onClick={() => setHighlight(null)} className="-my-3 h-11 rounded-full border border-outline px-4 font-sans text-sm text-ink-variant hover:bg-hover hover:text-ink">
                Show all
              </button>
            ) : (
              "30 days"
            )}
          </SectionHead>
          <ul className="grid grid-cols-4 gap-x-2 gap-y-8 lg:gap-y-12">
            {MUSCLES.map((m) => {
              const stat = s.muscles.find((x) => x.muscle === m)!;
              const on = highlight === m;
              const ago = stat.daysAgo === null ? "never" : stat.daysAgo === 0 ? "today" : `${stat.daysAgo}d ago`;
              return (
                <li key={m}>
                  <button
                    type="button"
                    aria-pressed={on}
                    onClick={() => setHighlight(on ? null : m)}
                    aria-label={`${muscleLabel(m)}: ${stat.count30} ${stat.count30 === 1 ? "day" : "days"} in 30, last trained ${ago}${nextUp.includes(m) ? ", train next" : ""}. Tap to highlight.`}
                    className={`group flex w-full flex-col items-center gap-2.5 rounded-xl text-center transition-opacity ${highlight && !on ? "opacity-45" : ""}`}
                  >
                    <span
                      className={`grid size-16 place-items-center rounded-full font-display text-3xl lg:size-20 lg:text-4xl leading-none font-bold outline-2 outline-offset-4 transition-[outline-color] ${on ? "outline-ink" : "outline-transparent group-hover:outline-ink-subtle"}`}
                      // Zero days: an empty plate ring in the group colour, number still readable.
                      style={
                        stat.count30
                          ? { background: PLATE[m].fill, color: PLATE[m].ink, boxShadow: "inset 0 0 0 4px rgb(0 0 0 / 0.3)" }
                          : { boxShadow: `inset 0 0 0 4px ${PLATE[m].fill}`, color: "var(--chalk-variant)" }
                      }
                    >
                      {stat.count30}
                    </span>
                    <span className="flex flex-col items-center gap-0.5">
                      <span className="text-sm font-semibold">{muscleLabel(m)}</span>
                      {nextUp.includes(m) ? (
                        <span className="rounded-full bg-primary px-2 text-xs leading-5 font-bold text-primary-foreground">next</span>
                      ) : (
                        <span className="text-xs leading-5 text-ink-subtle">{ago}</span>
                      )}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
        {weight}
      </div>
    </>
  );
}
