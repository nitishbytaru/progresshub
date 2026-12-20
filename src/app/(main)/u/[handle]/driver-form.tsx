import { Crown, Flame } from "lucide-react";
import { fmt, fmtDate, fmtDateShort, fmtSigned } from "@/lib/format";
import { addDays } from "@/lib/progress";
import { cn } from "@/lib/utils";

const DAYS = 14;

type Props = { best: { gain: number; date: string } | null; streak: number; logged: string[]; today: string };

/** Best day on a purple plate, and the streak over the last two weeks of logs. */
export function DriverForm({ best, streak, logged, today }: Props) {
  const done = new Set(logged);
  const days = Array.from({ length: DAYS }, (_, i) => addDays(today, i - DAYS + 1));
  return (
    <section aria-label="Best day and streak" className="panel-dark grid divide-y divide-hairline rounded-2xl">
      <div className="flex flex-col justify-center gap-4 p-5 sm:p-6" role="group" aria-label={best ? `Best day: ${fmtSigned(best.gain)} on ${fmtDate(best.date)}` : "No best day yet"}>
        <p className="flex items-baseline justify-between gap-3 text-xs text-muted-foreground">
          Best day {best && <span className="font-mono">{fmtDateShort(best.date)}</span>}
        </p>
        {best ? (
          <p className="mx-1.5 flex h-16 -skew-x-12 items-center justify-center bg-lap-best text-background">
            <span className="flex skew-x-12 items-center gap-2.5 font-race text-5xl leading-none font-extrabold tabular-nums">
              <Crown className="size-6" strokeWidth={2.5} aria-hidden />
              {fmtSigned(best.gain)}
            </span>
          </p>
        ) : (
          <p className="font-race text-5xl leading-none font-extrabold">—</p>
        )}
      </div>
      <div className="flex flex-col justify-center gap-4 p-5 sm:p-6">
        <p className="flex items-center justify-between gap-3">
          <span className="text-xs text-muted-foreground">Streak</span>
          <span className="flex items-center gap-1.5 font-race text-4xl leading-none font-extrabold tabular-nums">
            {streak > 0 && <Flame className="size-5 text-days" aria-hidden />}
            {fmt(streak)}d
          </span>
        </p>
        <div role="img" aria-label={`Logged ${days.filter((d) => done.has(d)).length} of the last ${DAYS} days`} className="mx-1 flex -skew-x-12 gap-1">
          {days.map((d) => (
            <span key={d} className={cn("h-5 flex-1", done.has(d) ? "bg-days" : "bg-surface-highest", d === today && !done.has(d) && "ring-1 ring-days ring-inset")} />
          ))}
        </div>
      </div>
    </section>
  );
}
