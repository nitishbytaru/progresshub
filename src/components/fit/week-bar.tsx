"use client";

import type { CSSProperties } from "react";
import { useSearchParams } from "next/navigation";
import { Moon, Plus } from "lucide-react";
import type { FitLog } from "@/lib/fit-stats";
import { PLATE, fmtWeight, muscleLabel, type Muscle, type Unit } from "@/lib/fit-units";
import { openLog } from "./log-launcher";

const fullDay = new Intl.DateTimeFormat("en", { weekday: "long", day: "numeric", month: "short", timeZone: "UTC" });

/**
 * A plate seen from the side, stamped like the real thing: one band per muscle, its name moulded down the band,
 * a darker rim all round. Three muscles leave room for names only on wide screens.
 */
function StampedPlate({ muscles, dim }: { muscles: Muscle[]; dim: boolean }) {
  const text = muscles.length < 3 ? "text-[0.8125rem] sm:text-lg lg:text-2xl" : muscles.length === 3 ? "hidden text-sm lg:block" : "hidden";
  return (
    <span className={`relative flex size-full flex-col overflow-hidden rounded-md transition-opacity duration-300 ${dim ? "opacity-20" : ""}`}>
      {(muscles.length ? muscles : [null]).map((m) => (
        <span key={m ?? "gym"} className="grid min-h-0 flex-1 place-items-center" style={m ? { background: PLATE[m].fill, color: PLATE[m].ink } : { background: "var(--steel)", color: "var(--rubber)" }}>
          <span className={`rotate-180 font-display leading-none font-bold tracking-[0.04em] uppercase [writing-mode:vertical-rl] ${text}`}>{m ? muscleLabel(m) : "Gym"}</span>
        </span>
      ))}
      <span className="absolute inset-0 rounded-md shadow-[inset_0_0_0_3px_rgb(0_0_0/0.25)] lg:shadow-[inset_0_0_0_4px_rgb(0_0_0/0.25)]" />
    </span>
  );
}

/**
 * Home's one big object: the week as a steel bar with a place for each day. A gym day hangs its plate there,
 * banded by muscle; a rest day is a moon; a day still to log is a dashed plate. Tap a day to open it.
 */
export function WeekBar({ logs, days, today, unit, highlight }: { logs: FitLog[]; days: string[]; today: string; unit: Unit; highlight: Muscle | null }) {
  const picked = useSearchParams().get("log");
  const byDay = new Map(logs.map((l) => [l.day, l]));
  return (
    <div className="relative">
      {/* The bar runs behind the plates, level with their middle: 28px of day letter, then half a plate. */}
      <div className="absolute inset-x-0 top-7 flex h-36 items-center sm:h-44 lg:h-56" aria-hidden>
        <span className="h-9 w-2 shrink-0 rounded-[2px] bg-steel sm:h-11 sm:w-2.5" />
        <span className="h-2.5 flex-1 bg-steel sm:h-3" />
        <span className="h-9 w-2 shrink-0 rounded-[2px] bg-steel sm:h-11 sm:w-2.5" />
      </div>
      <ol className="relative grid grid-cols-7 px-2 sm:px-4">
        {days.map((d, i) => {
          const l = byDay.get(d);
          const future = d > today;
          const isToday = d === today;
          const muscles = l?.muscles.map(muscleLabel).join(" + ") ?? "";
          const what = l ? `${l.gym ? muscles || "gym, no muscles tagged" : "rest day"}, ${fmtWeight(l.kg, unit)} ${unit}, tap to edit` : "not logged, tap to log";
          const faded = highlight !== null && l && !l.muscles.includes(highlight);
          return (
            <li key={d} className="min-w-0">
              <button
                type="button"
                onClick={() => openLog(d)}
                disabled={future}
                aria-label={`${isToday ? "Today" : fullDay.format(new Date(`${d}T00:00:00Z`))}: ${future ? "coming up" : what}`}
                className="group flex w-full flex-col items-center rounded-xl disabled:cursor-default"
              >
                <span className={`h-7 text-sm leading-5 font-bold ${isToday ? "text-ink" : "text-ink-subtle"}`} aria-hidden>
                  {"MTWTFSS"[i]}
                </span>
                <span className="grid h-36 w-full place-items-center sm:h-44 lg:h-56" aria-hidden>
                  {l?.gym ? (
                    <span
                      className={`plate-load h-full w-8 rounded-md bg-background outline-2 outline-offset-3 transition-[outline-color] sm:w-11 lg:w-16 ${d === picked ? "outline-ink" : "outline-transparent group-hover:outline-ink-subtle"}`}
                      style={{ "--i": i } as CSSProperties}
                    >
                      <StampedPlate muscles={l.muscles} dim={!!faded} />
                    </span>
                  ) : l ? (
                    <span className="grid size-9 place-items-center rounded-full bg-background text-steel transition-colors group-hover:text-ink sm:size-11">
                      <Moon className={`size-5 transition-opacity duration-300 ${faded ? "opacity-30" : ""}`} />
                    </span>
                  ) : isToday ? (
                    <span className="grid h-full w-8 place-items-center rounded-md border-2 border-dashed border-ink bg-background text-ink transition-colors group-hover:bg-hover sm:w-11 lg:w-16">
                      <Plus className="size-5" strokeWidth={3} />
                    </span>
                  ) : future ? null : (
                    <span className="grid size-9 place-items-center rounded-full border border-dashed border-outline bg-background text-ink-subtle transition-colors group-hover:border-ink group-hover:text-ink sm:size-11">
                      <Plus className="size-4" />
                    </span>
                  )}
                </span>
                <span className="mt-3 h-6 font-display text-lg leading-none font-bold tabular-nums sm:text-2xl" aria-hidden>
                  {l ? fmtWeight(l.kg, unit) : isToday ? "Log" : ""}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
