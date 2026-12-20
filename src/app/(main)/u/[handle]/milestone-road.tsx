import { Flag } from "lucide-react";
import { CountUp } from "@/components/progress/count-up";
import { CarIcon } from "@/components/progress/race-icons";
import { fmt, fmtCompact, fmtDate, fmtDateShort, fmtPct } from "@/lib/format";
import { GOAL, MILESTONE_STEP, type Forecast, type MilestoneStatus } from "@/lib/progress";
import { cn } from "@/lib/utils";

const CHEQUER = "bg-[repeating-conic-gradient(var(--background)_0_25%,var(--foreground)_0_50%)] bg-size-[10px_10px]";

type Props = { total: number; eta: Forecast; lastLogged: string | null; milestones: MilestoneStatus[] };

/** The total, when 500K lands, and the road there: one slanted block per 25K milestone, the car at the head of the blue. */
export function MilestoneRoad({ total, eta, lastLogged, milestones }: Props) {
  const pct = Math.min((total / GOAL) * 100, 100);
  const reached = milestones.filter((m) => m.reachedOn).length;
  const next = milestones.find((m) => !m.reachedOn);
  // Near the line there is no open road left for the car, so it stands on the blue instead.
  const ahead = pct <= 85;
  const reachedOn = milestones.find((m) => m.target === GOAL)?.reachedOn;
  const [when, day] = reachedOn ? ["500K reached", reachedOn] : eta ? ["500K around", eta.etaDate] : ["Last logged", lastLogged];
  return (
    <section aria-label="Road to 500K">
      <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
        <p className="font-race text-[5rem] leading-[0.82] font-extrabold tabular-nums lg:text-[7.5rem]">
          <CountUp value={total} duration={1400} />
          <span className="ml-2 font-sans text-base whitespace-nowrap font-semibold text-muted-foreground sm:ml-3 sm:text-lg">/ 500K</span>
        </p>
        {day && (
          <p className="flex flex-col gap-1.5 sm:items-end">
            <span className="text-xs text-muted-foreground">{when}</span>
            <span className="flex items-baseline gap-2">
              <span className="font-race text-4xl leading-[0.85] font-extrabold uppercase sm:text-5xl sm:leading-[0.85]">{fmtDateShort(day)}</span>
              <span className="font-mono text-xs text-muted-foreground">{day.slice(0, 4)}</span>
            </span>
          </p>
        )}
      </div>

      <div
        role="img"
        aria-label={`${fmt(total)} of 500,000 impressions, ${fmtPct(pct)}. ${reached} of ${milestones.length} milestones reached${next ? `, next ${fmtCompact(next.target)}${next.estimatedOn ? ` around ${fmtDate(next.estimatedOn)}` : ""}` : ""}.`}
      >
        <div className="relative mx-1.5 mt-7 h-12 -skew-x-12 sm:mx-2 sm:h-16">
          <div className="flex h-full gap-[3px] sm:gap-1">
            {milestones.map((m, i) => {
              const fill = Math.min(Math.max((total - (m.target - MILESTONE_STEP)) / MILESTONE_STEP, 0), 1) * 100;
              const last = m.target === GOAL;
              return (
                <span key={m.target} className={cn("min-w-0 flex-1 overflow-hidden [scale:1]!", last ? CHEQUER : "bg-surface-highest")}>
                  {fill > 0 && !last && <span className="animate-track-fill block h-full bg-distance" style={{ width: `${fill}%`, animationDelay: `${i * 40}ms` }} />}
                </span>
              );
            })}
          </div>
          <span
            className={cn("absolute top-1/2 -translate-y-1/2", ahead ? "ml-1 text-foreground" : "-ml-1 -translate-x-full text-background")}
            style={{ left: `${Math.min(pct, 94.5)}%` }}
          >
            <CarIcon className="size-9 skew-x-12 sm:size-12" />
          </span>
        </div>
        <div className="mt-3 flex items-baseline justify-between gap-4 font-mono text-xs text-muted-foreground">
          <span>
            <span className="font-race text-xl leading-none font-extrabold text-foreground">{fmtPct(pct)}</span>
          </span>
          <span>
            <span className="font-race text-xl leading-none font-extrabold text-foreground">{reached}</span>/{milestones.length}
            <span className="max-[359px]:hidden"> milestones</span>
          </span>
          <span className="flex items-baseline gap-1.5">
            <Flag className="size-3 self-center" aria-hidden />
            <span className="font-race text-xl leading-none font-extrabold text-foreground">{fmtCompact(next?.target ?? GOAL)}</span>
            {next?.estimatedOn && next.target < GOAL && <span>{fmtDateShort(next.estimatedOn)}</span>}
          </span>
        </div>
      </div>
    </section>
  );
}
