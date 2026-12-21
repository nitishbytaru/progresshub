"use client";

import { useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { Pencil } from "lucide-react";
import { addDays, daysBetween, type FitStats } from "@/lib/fit-stats";
import { fmtWeight, fromKg, type Unit } from "@/lib/fit-units";
import { openLog } from "./log-launcher";
import { SectionHead } from "./section-head";
import { Tri, goalDir } from "./tri";

const shortDate = new Intl.DateTimeFormat("en", { month: "short", day: "numeric", timeZone: "UTC" });
const fmtDay = (d: string) => shortDate.format(new Date(`${d}T00:00:00Z`));

/**
 * Body weight: one number and the last 30 days as a line. Slide along the line and the number becomes that day's;
 * the pencil (or a click on the line) opens that day in the log window.
 */
export function WeightTrend({ s, today, unit, goal = null, targetKg = null }: { s: FitStats; today: string; unit: Unit; goal?: string | null; targetKg?: number | null }) {
  const from = addDays(today, -29);
  const recent = s.trend.filter((p) => p.day >= from);
  const points = recent.length ? recent : [{ day: s.latest!.day, kg: s.latest!.kg }];
  const last = points.length - 1;
  const [pick, setPick] = useState<number | null>(null);
  const touch = useRef(false);
  const at = Math.min(pick ?? last, last);
  const shown = points[at];

  const kgs = points.map((p) => p.kg);
  const lo = Math.min(...kgs);
  const hi = Math.max(...kgs);
  const pad = Math.max(0, 0.6 - (hi - lo)) / 2;
  const span = Math.max(hi - lo, 0.6);
  const x = (day: string) => (last ? (daysBetween(points[0].day, day) / Math.max(1, daysBetween(points[0].day, points[last].day))) * 100 : 50);
  const y = (kg: number) => 88 - ((kg - lo + pad) / span) * 76;

  const slide = (e: PointerEvent<HTMLDivElement>) => {
    touch.current = e.pointerType !== "mouse";
    const box = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - box.left) / box.width) * 100;
    setPick(points.reduce((best, p, i) => (Math.abs(x(p.day) - px) < Math.abs(x(points[best].day) - px) ? i : best), 0));
  };
  const keys = (e: KeyboardEvent) => {
    const to = { ArrowLeft: at - 1, ArrowDown: at - 1, ArrowRight: at + 1, ArrowUp: at + 1, Home: 0, End: last }[e.key];
    if (to !== undefined) setPick(Math.min(last, Math.max(0, to)));
    else if (e.key === "Enter") openLog(shown.day);
    else return;
    e.preventDefault();
  };

  const dir = goalDir(goal);
  const round = (kg: number) => Math.round(fromKg(kg, unit) * 10) / 10;
  const toGoal = targetKg === null || !dir ? null : Math.max(0, (round(targetKg) - round(s.latest!.kg)) * dir);
  const moves = [
    { label: "This week", kg: s.changeWeek },
    { label: "30 days", kg: s.change30 },
  ];

  return (
    <section aria-label="Body weight" className="card-in flex min-w-0 flex-col gap-6 rounded-2xl border border-outline p-4 sm:p-6" style={{ "--card-i": 2 } as CSSProperties}>
      <SectionHead title="Weight">
        <button type="button" onClick={() => openLog(shown.day)} aria-label={`Edit ${fmtDay(shown.day)}`} className="-my-3 -mr-2 inline-flex h-11 items-center gap-2 rounded-full px-2 transition-colors hover:text-ink">
          {shown.day === today ? "Today" : fmtDay(shown.day)} <Pencil className="size-3.5" aria-hidden />
        </button>
      </SectionHead>

      <p className="font-display text-8xl leading-[0.8] font-bold tracking-[-0.02em] tabular-nums">
        {fmtWeight(shown.kg, unit)}
        <span className="ml-1.5 text-3xl tracking-normal text-ink-subtle">{unit}</span>
      </p>

      <div
        role="slider"
        tabIndex={0}
        aria-label="Weight over the last 30 days"
        aria-valuemin={0}
        aria-valuemax={last}
        aria-valuenow={at}
        aria-valuetext={`${fmtDay(shown.day)}, ${fmtWeight(shown.kg, unit)} ${unit}`}
        onPointerDown={slide}
        onPointerMove={slide}
        onPointerLeave={(e) => e.pointerType === "mouse" && setPick(null)}
        onClick={() => !touch.current && openLog(shown.day)}
        onKeyDown={keys}
        className="relative mx-2 h-32 cursor-pointer touch-pan-y rounded-md outline-offset-8 lg:h-36"
      >
        <span className="absolute -inset-x-2 bottom-0 h-px bg-outline-variant" />
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible" aria-hidden>
          <polyline points={points.map((p) => `${x(p.day)},${y(p.kg)}`).join(" ")} fill="none" stroke="var(--steel)" strokeWidth={3} strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        </svg>
        {pick !== null && <span className="absolute inset-y-0 w-px bg-outline" style={{ left: `${x(shown.day)}%` }} />}
        <span className="absolute size-4 -translate-x-1/2 -translate-y-1/2 rounded-full bg-ink ring-4 ring-background" style={{ left: `${x(shown.day)}%`, top: `${y(shown.kg)}%` }} />
      </div>

      <dl className="flex gap-10">
        {moves.map(({ label, kg }) => {
          const d = kg === null ? null : round(kg);
          return (
            <div key={label} className="flex flex-col gap-1.5">
              <dt className="text-sm text-ink-variant">{label}</dt>
              <dd className="font-display text-2xl leading-none font-bold tabular-nums">
                {d === null ? (
                  <span title="Not enough weigh-ins yet">–</span>
                ) : (
                  <>
                    <span className="sr-only">{d > 0 ? "up " : d < 0 ? "down " : ""}</span>
                    <Tri d={d} dir={dir} /> {Math.abs(d).toFixed(1)}
                  </>
                )}
              </dd>
            </div>
          );
        })}
        {toGoal !== null && (
          <div className="flex flex-col gap-1.5">
            <dt className="text-sm text-ink-variant">To goal</dt>
            <dd className="font-display text-2xl leading-none font-bold tabular-nums">{toGoal.toFixed(1)}</dd>
          </div>
        )}
      </dl>
    </section>
  );
}
