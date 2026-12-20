"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, Crown } from "lucide-react";
import { fmt, fmtCompact, fmtDate, fmtDateShort } from "@/lib/format";
import { addDays, laps, toUTC, type DayRow } from "@/lib/progress";
import { cn } from "@/lib/utils";
import { LAP, LapKey } from "./lap-key";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const monday = (d: string) => addDays(d, -((new Date(toUTC(d)).getUTCDay() + 6) % 7));

/** "Dec 14 – 20", or "Nov 30 – Dec 6" across two months. */
function weekLabel(start: string) {
  const end = addDays(start, 6);
  return `${fmtDateShort(start)} – ${start.slice(0, 7) === end.slice(0, 7) ? Number(end.slice(8)) : fmtDateShort(end)}`;
}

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

/**
 * Daily gains, one week at a time: a bar per day in its timing colour with the exact gain above it.
 * The weeks below (beside it on wide screens) compare totals and pick the week shown.
 */
export function DailyGains({ rows, today, weeks = 5 }: { rows: DayRow[]; today: string; weeks?: number }) {
  const byDate = new Map(rows.map((r) => [r.date, r]));
  const lap = laps(rows);
  const gain = (d: string) => Math.max(0, byDate.get(d)?.delta ?? 0);
  const sum = (start: string, days = 7) => Array.from({ length: days }, (_, i) => gain(addDays(start, i))).reduce((a, b) => a + b, 0);

  const firstWeek = monday(rows[0]?.date ?? today);
  const lastWeek = monday(rows.at(-1)?.date ?? today);
  const list = Array.from({ length: weeks }, (_, i) => addDays(lastWeek, -7 * i))
    .filter((start) => start >= firstWeek)
    .map((start) => {
      const days = Array.from({ length: 7 }, (_, i) => addDays(start, i));
      const total = sum(start);
      // A week still running is compared with the same days of the week before.
      const before = sum(addDays(start, -7), days.filter((d) => d <= today).length);
      const timed = days.filter((d) => byDate.get(d)?.delta != null).length;
      return { start, days, total, perDay: timed ? total / timed : 0, change: before > 0 ? Math.round(((total - before) / before) * 100) : null };
    });

  const [picked, setPicked] = useState(lastWeek);
  const week = list.find((w) => w.start === picked) ?? list[0];
  const max = Math.max(1, ...week.days.map(gain));
  const bestWeek = Math.max(1, ...list.map((w) => w.total));

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-10">
      <div>
        <dl className="grid grid-cols-[1.5fr_1fr_1fr] gap-3 font-mono" aria-live="polite">
          <div>
            <dt className="text-xs text-muted-foreground">{weekLabel(week.start)}</dt>
            <dd className="mt-1 text-[1.75rem] leading-none font-semibold tracking-[-0.03em] sm:text-4xl">+{fmt(week.total)}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">A day</dt>
            <dd className="mt-1 flex h-7 items-end text-lg leading-none font-semibold text-muted-foreground sm:h-9 sm:text-xl">{fmt(week.perDay)}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">
              Change<span className="sr-only"> on the week before</span>
            </dt>
            <dd className="mt-1 flex h-7 items-end text-lg leading-none font-semibold sm:h-9 sm:text-xl">
              <Change pct={week.change} />
            </dd>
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

      <ul aria-label="Weeks" className="flex flex-col gap-1 border-t border-hairline pt-4 lg:border-t-0 lg:pt-0">
        {list.map((w) => {
          const on = w.start === week.start;
          return (
            <li key={w.start} className="lg:flex-1">
              <button
                type="button"
                aria-pressed={on}
                onClick={() => setPicked(w.start)}
                className={cn(
                  "grid h-full min-h-13 w-full grid-cols-[1fr_auto_3.75rem] items-center gap-x-3 gap-y-2 rounded-lg border px-3 py-2.5 text-left font-mono text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
                  on ? "border-foreground" : "border-transparent hover:bg-hover",
                )}
              >
                <span className={on ? "text-foreground" : "text-muted-foreground"}>{weekLabel(w.start)}</span>
                <span className={cn("font-semibold", on ? "text-foreground" : "text-muted-foreground")}>+{fmtCompact(w.total)}</span>
                <span className="flex justify-end font-semibold">
                  <Change pct={w.change} />
                </span>
                <span aria-hidden className="col-span-3 h-1 overflow-hidden rounded-full bg-surface-highest">
                  <span className={cn("block h-full rounded-full", on ? "bg-foreground" : "bg-foreground/45")} style={{ width: `${(w.total / bestWeek) * 100}%` }} />
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
