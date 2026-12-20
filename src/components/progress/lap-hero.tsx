import { fmt, fmtDate, fmtPct } from "@/lib/format";
import { GOAL } from "@/lib/progress";
import { Circuit } from "./circuit";

/** Where the creator is on the lap to 500K. */
export function LapHero({ total, days, since }: { total: number; days: number; since: string }) {
  const pct = (total / GOAL) * 100;
  return (
    <section aria-label={`${fmt(total)} of 500,000 impressions, ${days} ${days === 1 ? "day" : "days"} logged`} className="grid items-center gap-x-10 gap-y-2 sm:grid-cols-[minmax(0,22rem)_1fr]">
      <Circuit pct={pct} className="h-auto w-full" />
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
        <p className="font-race text-[5rem] leading-[0.85] font-extrabold tabular-nums lg:text-[7.5rem]">{fmt(total)}</p>
        <dl className="flex gap-8">
          <div>
            <dt className="text-sm text-muted-foreground">of 500K</dt>
            <dd className="font-race text-4xl font-extrabold tabular-nums">{fmtPct(pct)}</dd>
          </div>
          <div>
            <dt className="text-sm text-muted-foreground">since {fmtDate(since)}</dt>
            <dd className="font-race text-4xl font-extrabold tabular-nums">
              {days} {days === 1 ? "day" : "days"}
            </dd>
          </div>
        </dl>
      </div>
    </section>
  );
}
