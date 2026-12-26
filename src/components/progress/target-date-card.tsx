"use client";

import { ChevronDown, Share2 } from "lucide-react";
import { XShareDialog } from "@/components/progress/share-dialog";
import { DateField } from "@/components/progress/date-field";
import { CarIcon } from "@/components/progress/race-icons";
import { useTarget } from "@/components/progress/use-target";
import { targetHooks } from "@/lib/hooks";
import { fmt, fmtCompact, fmtDate, fmtDateShort, fmtSigned } from "@/lib/format";
import { pickTarget, targetPlan, targetRange } from "@/lib/progress";
import { cn } from "@/lib/utils";

type Props = {
  /** Latest logged total and its day: the starting point of the countdown. */
  total: number;
  from: string;
  today: string;
  /** Average daily gain over the last week, for the post text. */
  pace7: number;
  /** The deadline picked earlier, if any. */
  savedTarget?: string;
  /** Public handle + site origin, for the share link. Omitted = no share button. */
  share?: { handle: string; origin: string };
};

/** One lane to the finish line. The coloured road is how far that pace gets; `tag` says what it leads to. */
function Lane({ label, perDay, share, tag, main }: { label: string; perDay: number; share: number; tag?: string; main?: boolean }) {
  // Room for the tag: on the coloured road behind the car, or on the open road ahead of it.
  const behind = share > 0.55;
  return (
    <div role="img" aria-label={`${label}: ${fmtSigned(perDay)} a day${tag ? `, ${tag}` : ""}`} className="grid gap-2 sm:grid-cols-[10rem_minmax(0,1fr)] sm:items-center sm:gap-6">
      <div className="flex items-baseline justify-between gap-3 sm:flex-col sm:items-start sm:gap-1">
        <span className="text-xs text-muted-foreground">{label}</span>
        <span className={cn("font-mono leading-none font-semibold tracking-[-0.03em]", main ? "text-2xl sm:text-3xl" : "text-lg text-muted-foreground sm:text-xl")}>{fmtSigned(perDay)}</span>
      </div>
      <div className="relative h-12 overflow-hidden rounded-md bg-surface-highest sm:h-14">
        <span className="absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 bg-[repeating-linear-gradient(90deg,var(--muted-foreground)_0_14px,transparent_14px_28px)] opacity-50" />
        {/* The chequered finish line. */}
        <span className="absolute inset-y-0 right-0 w-6 bg-[repeating-conic-gradient(var(--background)_0_25%,var(--foreground)_0_50%)] bg-size-[12px_12px]" />
        <span className="absolute inset-y-0 left-0 right-6">
          <span
            className={cn("absolute inset-y-0 left-0 flex min-w-11 items-center justify-end rounded-r-md transition-[width] duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none", "text-background", main ? "bg-deadline" : "bg-distance")}
            style={{ width: `${share * 100}%` }}
          >
            {tag && behind && <span className="mr-auto truncate pl-3 text-sm font-bold">{tag}</span>}
            <CarIcon className="mr-1.5 size-8 shrink-0" />
            {tag && !behind && <span className="absolute left-full rounded-sm bg-surface-highest px-3 text-sm font-bold whitespace-nowrap text-foreground">{tag}</span>}
          </span>
        </span>
      </div>
    </div>
  );
}

/** The picked day as a page of a tear-off calendar. A press opens the calendar. */
function DayPage({ day }: { day: string }) {
  const [month, date] = fmtDateShort(day).split(" ");
  return (
    <span className="relative block w-24 shrink-0 pt-1.5 text-center sm:w-28">
      <span className="flex flex-col overflow-hidden rounded-lg border-2 border-deadline transition-colors group-hover/date:bg-surface-highest">
        <span className="bg-deadline py-1 font-race text-xl leading-none font-extrabold text-background uppercase">{month}</span>
        <span className="pt-2 font-race text-6xl leading-[0.9] font-extrabold sm:text-7xl sm:leading-[0.9]">{date}</span>
        <span className="flex items-center justify-center gap-1 pt-1 pb-2 font-mono text-xs text-muted-foreground">
          {day.slice(0, 4)} <ChevronDown className="size-3" aria-hidden />
        </span>
      </span>
      {/* The two rings it hangs on. */}
      <span className="absolute top-0 left-1/4 h-4 w-2 -translate-x-1/2 rounded-full border-2 border-background bg-foreground" aria-hidden />
      <span className="absolute top-0 left-3/4 h-4 w-2 -translate-x-1/2 rounded-full border-2 border-background bg-foreground" aria-hidden />
    </span>
  );
}

/** Pick any future day: your pace races the pace that day needs. Last on Analytics. */
export function TargetDateCard({ total, from, today, pace7, savedTarget, share }: Props) {
  const { min, max } = targetRange(from, today);
  const [target, pick] = useTarget(pickTarget(savedTarget, from, today));

  const { remaining, days, perDay: needed } = targetPlan(total, from, target, today);
  // Whoever is faster stands at the line when the deadline comes; the other is as far as its pace gets.
  const onTime = pace7 * days >= remaining;
  const fastest = Math.max(pace7, needed, 1);
  const early = onTime && pace7 > 0 ? days - Math.ceil(remaining / pace7) : 0;
  const result = !onTime ? `${fmtCompact(remaining - pace7 * days)} short` : early > 0 ? `${fmt(early)} ${early === 1 ? "day" : "days"} early` : "On time";
  const version = encodeURIComponent(`${from}-${total}`);
  return (
    <section aria-labelledby="target-title" className="panel-dark rounded-2xl p-4 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <h2 id="target-title" className="text-xl font-bold tracking-[-0.015em]">
          Beat your deadline
        </h2>
        {share && (
          <XShareDialog
            // Fresh post text whenever the picked day changes.
            key={target}
            trigger={
              <button
                type="button"
                aria-label={`Share target ${fmtDate(target)} on X`}
                className="-mt-1 -mr-1 inline-flex size-9 shrink-0 items-center justify-center rounded-lg text-primary transition-colors hover:bg-primary-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              />
            }
            triggerLabel={<Share2 className="size-4" />}
            title="Share your target"
            description="Your link shows this card when you post it on X."
            hooks={targetHooks({ remaining, perDay: needed, days, target, pace7 })}
            shareUrl={`${share.origin}/u/${share.handle}?target=${target}&v=${version}`}
            imagePath={`/u/${share.handle}/target-card?d=${target}&v=${version}`}
            imageAlt={`Target card: ${fmtDate(target)}`}
          />
        )}
      </div>
      <div className="mt-4 flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
        <DateField
          title="Target day"
          value={target}
          min={min}
          max={max}
          today={today}
          onChange={pick}
          className="group/date h-auto w-auto gap-5 rounded-lg border-0 p-0 hover:bg-transparent"
        >
          <DayPage day={target} />
          <span className="flex flex-col items-start gap-1.5 text-left">
            <span className="font-mono text-6xl leading-none font-semibold tracking-[-0.04em] sm:text-7xl">{fmt(days)}</span>
            <span className="text-sm text-muted-foreground">{days === 1 ? "day left" : "days left"}</span>
          </span>
        </DateField>
        {remaining > 0 && (
          <dl className="flex flex-col gap-1.5 font-mono sm:text-right">
            <dt className="text-xs text-muted-foreground">To go</dt>
            <dd className="text-xl leading-none font-semibold sm:text-2xl">{fmt(remaining)}</dd>
          </dl>
        )}
      </div>
      {remaining === 0 ? (
        <p className="mt-6 text-sm font-semibold">You&apos;ve already reached 500K.</p>
      ) : (
        <div className="mt-6 grid gap-4 border-t border-hairline pt-6 sm:gap-3">
          <Lane label="Needed a day" perDay={needed} share={needed / fastest} main />
          <Lane label="Your pace" perDay={pace7} share={Math.max(0, pace7) / fastest} tag={result} />
        </div>
      )}
    </section>
  );
}
