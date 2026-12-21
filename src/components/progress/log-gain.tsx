import { ArrowDown, ArrowUp, Crown, Flag } from "lucide-react";
import { fmt, fmtCompact, fmtDateShort } from "@/lib/format";
import { daysBetween, laps, withDeltas, type Entry } from "@/lib/progress";
import { cn } from "@/lib/utils";
import { LAP } from "./lap-key";
import { PitBoard } from "./pit-board";

const DAYS_SHOWN = 7;

/**
 * What the number being typed is worth: the gain since the log before on a pit board in its timing colour, how it
 * compares, and its bar beside the days before it. `value` is null until the typed total is a valid one.
 */
export function LogGain({ entries, date, value, milestone }: { entries: Entry[]; date: string; value: number | null; milestone: number | null }) {
  const others = entries.filter((e) => e.date !== date);
  const rows = withDeltas(value === null ? others : [...others, { date, total: value }]);
  const lap = laps(rows);
  const past = rows.filter((r) => r.date < date);
  const before = past.at(-1);

  if (!before) {
    return (
      <p className="flex items-center gap-2 py-2 text-sm font-semibold">
        <Flag className="size-4" aria-hidden /> First log: your starting line. Gains show from the next one.
      </p>
    );
  }

  const gap = daysBetween(before.date, date);
  const mine = value === null ? null : (rows.find((r) => r.date === date)?.delta ?? 0);
  const timing = mine === null ? undefined : lap.get(date);
  const Icon = timing === "best" ? Crown : timing === "faster" ? ArrowUp : ArrowDown;
  const diff = mine !== null && before.delta !== null ? mine - before.delta : null;
  const verdict =
    timing === "best"
      ? "Best day ever"
      : diff === null
        ? "Your first gain"
        : diff === 0
          ? `Same as ${fmtDateShort(before.date)}`
          : `${fmt(Math.abs(diff))} ${gap > 1 ? "a day " : ""}${diff > 0 ? "up" : "down"} on ${fmtDateShort(before.date)}`;

  const bars = past.filter((r) => r.delta !== null).slice(-(DAYS_SHOWN - 1));
  const max = Math.max(1, mine ?? 0, ...bars.map((r) => r.delta ?? 0));
  const height = (n: number) => `${Math.max((n / max) * 100, 3)}%`;

  return (
    <div className="grid gap-3 pt-1 sm:gap-4">
      <div role="status" className="grid gap-2.5">
        <p className="flex items-baseline justify-between gap-3 text-sm">
          <span className="font-semibold">Gained</span>
          <span className="text-muted-foreground">{gap > 1 ? `in ${gap} days${mine === null ? "" : `, ${fmt(mine)} a day`}` : `since ${fmtDateShort(before.date)}`}</span>
        </p>
        <PitBoard total={value === null ? null : value - before.total} className={cn("transition-colors", timing ? LAP[timing].text : value === null && "text-subtle")} />
        <p className="flex min-h-5 flex-wrap items-center gap-x-3 gap-y-1 text-sm font-semibold">
          {timing && (
            <span className="flex items-center gap-1.5">
              <Icon className={cn("size-4", LAP[timing].text)} strokeWidth={2.75} aria-hidden /> {verdict}
            </span>
          )}
          {milestone !== null && (
            <span className="flex items-center gap-1.5">
              <Flag className="size-4" aria-hidden /> Passes {fmtCompact(milestone)}
            </span>
          )}
        </p>
      </div>

      {bars.length > 0 && (
        <ol aria-hidden className="flex gap-1.5">
          {bars.map((r) => (
            <li key={r.date} className="flex min-w-0 flex-1 flex-col items-center gap-1.5">
              <span className="flex h-12 w-full items-end sm:h-16">
                <span className={cn("w-full rounded-t-[3px] opacity-45 transition-[height] duration-300 ease-out motion-reduce:transition-none", LAP[lap.get(r.date) ?? "slower"].bg)} style={{ height: height(r.delta ?? 0) }} />
              </span>
              <span className="font-mono text-[11px] leading-none text-subtle">{Number(r.date.slice(8))}</span>
            </li>
          ))}
          <li className="flex min-w-0 flex-1 flex-col items-center gap-1.5">
            <span className="flex h-12 w-full items-end sm:h-16">
              {timing ? (
                <span className={cn("w-full rounded-t-[3px] transition-[height] duration-300 ease-out motion-reduce:transition-none", LAP[timing].bg)} style={{ height: height(mine ?? 0) }} />
              ) : (
                <span className="size-full rounded-t-[3px] border border-b-0 border-dashed border-muted-foreground/60" />
              )}
            </span>
            <span className="font-mono text-[11px] leading-none font-bold">{Number(date.slice(8))}</span>
          </li>
        </ol>
      )}
    </div>
  );
}
