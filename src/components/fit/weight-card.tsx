"use client";

import { useState, type CSSProperties } from "react";
import { ChevronRight, Pencil } from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import type { FitStats } from "@/lib/fit-stats";
import { fmtWeight, fromKg, type Unit } from "@/lib/fit-units";
import { fmtDateShort } from "@/lib/format";
import { openLog } from "./log-launcher";
import { SectionHead } from "./section-head";
import { Tri, goalDir, toneColor } from "./tri";
import { WeightBeam, WeightDial } from "./weight-beam";

const changeText = (d: number | null, unit: Unit) => (d === null ? "not enough weigh-ins yet" : d === 0 ? "no change" : `${d > 0 ? "up" : "down"} ${Math.abs(d).toFixed(1)} ${unit}`);

type Props = { s: FitStats; today: string; unit: Unit; goal: string | null; targetKg: number | null };

/** Body weight: the number, which way it goes, and both on a balance beam. The rest is behind the click. */
export function WeightCard({ s, today, unit, goal, targetKg }: Props) {
  const [open, setOpen] = useState(false);
  const latest = s.latest!;
  const dir = goalDir(goal);
  const round = (kg: number) => Math.round(fromKg(kg, unit) * 10) / 10;
  const now = round(latest.kg);
  const target = targetKg === null ? null : round(targetKg);
  const d = s.change30 === null ? null : round(s.change30);
  const toGoal = target === null || !dir ? null : Math.max(0, (target - now) * dir);
  // The coloured stretch starts at the first weigh-in of the last 90 days.
  const start = round((s.trend[0] ?? latest).kg);
  const name = latest.day === today ? "Today" : fmtDateShort(latest.day);
  // Said in words, so nobody has to guess what a number is.
  const facts = [
    { when: "this week", kg: s.changeWeek },
    { when: "in 30 days", kg: s.change30 },
  ].map(({ when, kg }) => {
    const by = kg === null ? null : round(kg);
    return { when, value: by === null ? "–" : Math.abs(by).toFixed(1), word: by === null ? "no change yet" : by < 0 ? "lost" : by > 0 ? "gained" : "no change", tone: by ? toneColor(by, dir) : undefined };
  });
  if (toGoal !== null) facts.push({ when: "to your goal", value: toGoal.toFixed(1), word: "left", tone: undefined });
  return (
    <section aria-label="Body weight" className="card-in flex min-w-0" style={{ "--card-i": 2 } as CSSProperties}>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-label={`Weight: ${fmtWeight(latest.kg, unit)} ${unit}. 30 days: ${changeText(d, unit)}. Show details`}
        onClick={() => setOpen(true)}
        className="flex w-full min-w-0 flex-col justify-between gap-5 rounded-2xl border border-outline p-4 text-left transition-colors hover:border-ink sm:p-6"
      >
        <span className="w-full">
          <SectionHead title="Weight">
            <ChevronRight className="size-6" aria-hidden />
          </SectionHead>
        </span>
        <span className="flex w-full items-center justify-between gap-4">
          <span className="font-display text-7xl leading-[0.85] font-bold tabular-nums sm:text-8xl sm:leading-[0.85]">
            {fmtWeight(latest.kg, unit)}<span className="ml-1.5 text-2xl text-ink-variant">{unit}</span>
          </span>
          {d !== null && (
            <span className="flex flex-col items-end gap-1">
              <span className="font-display text-3xl leading-none font-bold tabular-nums">
                <span className="text-xl"><Tri d={d} dir={dir} /></span> {Math.abs(d).toFixed(1)}
              </span>
              <span className="text-sm text-ink-variant">30 days</span>
            </span>
          )}
        </span>
        <WeightBeam key={unit} now={now} was={d === null ? null : now - d} goal={target} tone={toneColor(d ?? 0, dir)} />
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="gap-6 rounded-2xl border border-outline bg-background p-5 sm:max-w-md sm:p-6">
          <DialogTitle className="font-display text-3xl leading-none font-bold uppercase">Weight</DialogTitle>
          <WeightDial now={now} start={start} goal={target} tone={toneColor(now - start, dir)}>
            <span className="font-display text-7xl leading-none font-bold tabular-nums">
              {fmtWeight(latest.kg, unit)}<span className="ml-1.5 text-2xl text-ink-variant">{unit}</span>
            </span>
            <button
              type="button"
              aria-label={`Edit ${name}`}
              onClick={() => {
                setOpen(false);
                openLog(latest.day);
              }}
              className="inline-flex h-11 items-center gap-2 rounded-full px-3 font-display text-xl font-bold text-ink-variant hover:bg-hover hover:text-ink"
            >
              {name} <Pencil className="size-3.5" aria-hidden />
            </button>
          </WeightDial>
          <dl className="flex divide-x divide-outline">
            {facts.map((f) => (
              <div key={f.when} className="flex flex-1 flex-col items-center gap-1 px-1 text-center">
                <dd className="font-display text-4xl leading-none font-bold tabular-nums">
                  {f.value} <span className="text-base text-ink-variant">{unit}</span>
                </dd>
                <dt>
                  <span className="block text-[0.9375rem] font-bold" style={{ color: f.tone }}>{f.word}</span>
                  <span className="block text-[0.8125rem] text-ink-variant">{f.when}</span>
                </dt>
              </div>
            ))}
          </dl>
        </DialogContent>
      </Dialog>
    </section>
  );
}
