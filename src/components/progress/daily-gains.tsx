"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, Crown } from "lucide-react";
import { fmt, fmtCompact, fmtDate } from "@/lib/format";
import { gainWeeks, WEEKDAYS, weekLabel } from "@/lib/gain-weeks";
import { laps, type DayRow } from "@/lib/progress";
import { cn } from "@/lib/utils";
import { LAP, LapKey } from "./lap-key";
import { CarIcon } from "./race-icons";

/** Percent change on the week before, with an arrow. */
function Change({ pct }: { pct: number | null }) {
  if (pct === null) return <span className="text-subtle">—</span>;
  if (pct === 0) return <span className="text-muted-foreground">0%</span>;
  const Icon = pct > 0 ? ArrowUp : ArrowDown;
  return (
    <span className={cn("inline-flex items-center gap-0.5", pct > 0 ? "text-lap-faster" : "text-lap-slower")}>
      <Icon className="size-3.5" strokeWidth={3} role="img" aria-label={pct > 0 ? "up" : "down"} />
      {fmt(Math.abs(pct))}%
    </span>
  );
}

/** The week's total on a pit board: one flip card per digit. `turn` changes when the cards should flip. */
function PitBoard({ total, turn }: { total: number; turn: string }) {
  const text = total >= 1_000_000 ? fmtCompact(total) : fmt(total);
  return (
    <span className="pit-board flex items-end gap-[3px] font-race font-extrabold sm:gap-1">
      <span className="sr-only">+{fmt(total)}</span>
      <span aria-hidden className="mr-0.5 self-center text-3xl leading-none">
        +
      </span>
      {[...text].map((ch, i) =>
        /[,.]/.test(ch) ? (
          <span key={i} aria-hidden className="text-3xl leading-none">
            {ch}
          </span>
        ) : (
          <span
            key={`${turn}-${i}`}
            aria-hidden
            style={{ animationDelay: `${i * 45}ms` }}
            className="flip-card relative grid h-12 w-8 place-items-center rounded-[5px] border border-border bg-background text-[2.5rem] leading-none after:absolute after:inset-x-0 after:top-1/2 after:h-px after:bg-background sm:h-15 sm:w-10 sm:text-5xl"
          >
            {ch}
          </span>
        ),
      )}
    </span>
  );
}

/**
 * Daily gains, one week at a time: a bar per day in its timing colour with the exact gain above it.
 * The weeks below (beside it on wide screens) compare totals and pick the week shown.
 */
export function DailyGains({ rows, today, weeks = 5 }: { rows: DayRow[]; today: string; weeks?: number }) {
  const byDate = new Map(rows.map((r) => [r.date, r]));
  const lap = laps(rows);
  const gain = (d: string) => Math.max(0, byDate.get(d)?.delta ?? 0);
  const list = gainWeeks(rows, today, weeks);

  const [picked, setPicked] = useState(list[0].start);
  const week = list.find((w) => w.start === picked) ?? list[0];
  const max = Math.max(1, ...week.days.map(gain));
  const bestWeek = Math.max(1, ...list.map((w) => w.total));

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-10">
      <div>
        <dl className="flex flex-wrap items-end gap-x-8 gap-y-4" aria-live="polite">
          <div>
            <dt className="mb-2 text-xs font-semibold text-muted-foreground">{weekLabel(week.start)}</dt>
            <dd>
              <PitBoard total={week.total} turn={week.start} />
            </dd>
          </div>
          <div className="grid min-w-44 flex-1 divide-y divide-hairline border-y border-hairline sm:max-w-60">
            {[
              { label: "A day", value: fmt(week.perDay) },
              { label: "vs week before", value: <Change pct={week.change} /> },
            ].map((x) => (
              <div key={x.label} className="flex items-center justify-between gap-4 py-1.5">
                <dt className="text-xs text-muted-foreground">{x.label}</dt>
                <dd className="font-race text-xl leading-none font-extrabold tabular-nums sm:text-2xl">{x.value}</dd>
              </div>
            ))}
          </div>
        </dl>

        <ol className="mt-6 grid grid-cols-7 gap-1 sm:gap-3">
          {week.days.map((d, i) => {
            const row = byDate.get(d);
            const timing = lap.get(d);
            const future = d > today;
            const Icon = timing === "best" ? Crown : timing === "faster" ? ArrowUp : ArrowDown;
            const says = future
              ? "still to come"
              : !row
                ? "no log"
                : row.delta == null
                  ? "first log"
                  : `+${fmt(gain(d))}${timing ? `, ${LAP[timing].label.toLowerCase()}` : ""}, ${fmt(row.total)} in total`;
            return (
              <li key={d} title={`${fmtDate(d)}: ${says}`} className="flex min-w-0 flex-col items-center">
                <span className="sr-only">
                  {fmtDate(d)}: {says}
                </span>
                <div aria-hidden className="flex h-48 w-full flex-col items-center justify-end border-b border-border sm:h-56">
                  {timing ? (
                    <>
                      <Icon className={cn("size-3.5 shrink-0", LAP[timing].text)} strokeWidth={2.75} />
                      <span className="mt-1 mb-1.5 font-mono text-xs leading-none font-semibold min-[360px]:text-[13px] sm:text-base">
                        {gain(d) >= 100_000 ? fmtCompact(gain(d)) : fmt(gain(d))}
                      </span>
                      <span
                        className={cn("w-full max-w-14 rounded-t-[4px] transition-[height] duration-300 ease-out motion-reduce:transition-none", LAP[timing].bg)}
                        style={{ height: `${Math.max((gain(d) / max) * 78, 1.5)}%` }}
                      />
                    </>
                  ) : (
                    !future && <span className="mb-2 text-center font-mono text-[11px] leading-tight text-subtle">{row ? "first log" : "no log"}</span>
                  )}
                </div>
                <span aria-hidden className={cn("mt-2 text-xs", d === today ? "font-bold text-foreground" : "text-muted-foreground")}>
                  {WEEKDAYS[i]}
                </span>
                <span
                  aria-hidden
                  className={cn(
                    "mt-0.5 flex h-6 min-w-6 items-center justify-center rounded-full px-1 font-mono text-xs",
                    d === today ? "bg-primary font-semibold text-primary-foreground" : "text-subtle",
                  )}
                >
                  {Number(d.slice(8))}
                </span>
              </li>
            );
          })}
        </ol>
        <LapKey className="mt-4 text-xs text-muted-foreground" />
      </div>

      {/* A timing tower: the open week is lit with a car beside it, the others are dimmed. Each bar is built from its days in their timing colours. */}
      <ul aria-label="Weeks" className="flex flex-col divide-y divide-hairline border-y border-hairline lg:self-stretch">
        {list.map((w) => {
          const on = w.start === week.start;
          return (
            <li key={w.start} className="flex lg:flex-1">
              <button
                type="button"
                aria-pressed={on}
                onClick={() => setPicked(w.start)}
                className={cn(
                  "gain-week group/week grid min-h-16 w-full grid-cols-[1fr_auto_3.5rem] content-center items-center gap-x-3 gap-y-2 py-2.5 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
                  !on && "cursor-pointer",
                )}
              >
                <span className={cn("flex items-center gap-2 text-sm transition-colors", on ? "font-bold" : "text-muted-foreground group-hover/week:text-foreground")}>
                  {on && <CarIcon className="size-5 shrink-0" />}
                  {weekLabel(w.start)}
                </span>
                <span className={cn("font-race text-2xl leading-none font-extrabold tabular-nums transition-opacity", !on && "opacity-60 group-hover/week:opacity-100")}>+{fmtCompact(w.total)}</span>
                <span className="flex justify-end font-mono text-sm font-semibold">
                  <Change pct={w.change} />
                </span>
                <span aria-hidden className={cn("col-span-3 flex gap-px overflow-hidden rounded-[3px] bg-surface-highest transition-[height,opacity] duration-300 motion-reduce:transition-none", on ? "h-3.5" : "h-2 opacity-50 group-hover/week:opacity-100")}>
                  {w.days.map((d) => {
                    const timing = lap.get(d);
                    return timing && gain(d) > 0 ? <span key={d} className={LAP[timing].bg} style={{ width: `${(gain(d) / bestWeek) * 100}%` }} /> : null;
                  })}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
