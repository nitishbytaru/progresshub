"use client";

import { ChevronRight } from "lucide-react";
import type { CSSProperties } from "react";
import { HexPhoto } from "@/components/fit/hex-photo";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { addDays, type FitLog } from "@/lib/fit-stats";
import { MUSCLES, PLATE, muscleLabel, withArmParts, type Muscle } from "@/lib/fit-units";

const DAYS = 30;
const TALL = 104;
/** A steel plate rack, one plate per muscle: the more days it was trained, the bigger the plate. */
function Rack({ split }: { split: { m: Muscle; n: number }[] }) {
  const slots = Math.max(split.length, 5);
  const peg = <span className="h-7 w-1 shrink-0 rounded-t-[2px] bg-steel" />;
  return (
    <span aria-hidden className="relative block w-full overflow-hidden" style={{ height: TALL + 16 }}>
      <span className="absolute inset-x-2 bottom-3 flex items-end justify-between gap-1" style={{ height: TALL }}>
        {peg}
        {Array.from({ length: slots }, (_, i) => {
          const x = split[i];
          return (
            <span key={i} className="contents">
              <span className="flex h-full max-w-14 min-w-0 flex-1 items-end">
                {x && (
                  <span
                    className="plate-load grid w-full place-items-center overflow-hidden rounded-md shadow-[inset_0_0_0_3px_rgb(0_0_0/0.25)]"
                    style={{ height: 46 + (TALL - 46) * (x.n / split[0].n), background: PLATE[x.m].fill, color: PLATE[x.m].ink, "--i": i / 2 } as CSSProperties}
                  >
                    <span className="rotate-180 font-display leading-none font-bold uppercase [writing-mode:vertical-rl]" style={{ fontSize: Math.min(17, (30 + (TALL - 46) * (x.n / split[0].n)) / (muscleLabel(x.m).length * 0.54)) }}>
                      {muscleLabel(x.m)}
                    </span>
                  </span>
                )}
              </span>
              {peg}
            </span>
          );
        })}
      </span>
      {/* The rail runs in front, so the plates stand in it. */}
      <span className="absolute inset-x-0 bottom-[5px] h-[11px] rounded-[3px] bg-steel" />
      <span className="absolute bottom-0 left-3.5 h-[5px] w-[18px] bg-steel" />
      <span className="absolute right-3.5 bottom-0 h-[5px] w-[18px] bg-steel" />
    </span>
  );
}

/** Who you are, and what you trained in 30 days: photo, name and a rack with one plate per muscle. The rack opens the count of days. */
export function LifterCard({ name, handle, photo, logs, today }: { name: string; handle: string | null; photo: string | null; logs: FitLog[]; today: string }) {
  const recent = logs.filter((l) => l.gym && l.day >= addDays(today, 1 - DAYS));
  const split = MUSCLES.map((m) => ({ m, n: recent.filter((l) => withArmParts([m]).some((x) => l.muscles.includes(x))).length }))
    .filter((x) => x.n > 0)
    .sort((a, b) => b.n - a.n);
  const days = recent.length === 1 ? "gym day" : "gym days";
  const count = (big: string) => (
    <span className={`font-display leading-none font-bold tabular-nums ${big}`}>
      {recent.length} <span className="text-lg text-ink-variant">{days}</span>
    </span>
  );
  const longest = Math.max(...name.split(/\s+/).map((w) => w.length));
  return (
    <section aria-label="You" className="card-in flex min-w-0 flex-col justify-between overflow-hidden rounded-2xl border border-outline">
      <div className="flex items-center gap-4 p-4 pb-2 sm:gap-6 sm:p-6 sm:pb-2">
        <HexPhoto src={photo} name={name} className="w-32 sm:w-40" />
        <div className="@container flex min-w-0 flex-1 flex-col gap-1">
          <h1 className="line-clamp-3 font-display leading-none font-bold wrap-anywhere uppercase" style={{ fontSize: `clamp(1.25rem, ${(100 / (longest * 0.52)).toFixed(1)}cqw, 3.25rem)` }}>
            {name}
          </h1>
          {handle && <span className="truncate text-sm text-ink-variant">@{handle}</span>}
        </div>
      </div>
      <Dialog>
        <DialogTrigger
          disabled={!split.length}
          aria-label={`${recent.length} ${days} in the last ${DAYS} days. ${split.map((x) => `${muscleLabel(x.m)} ${x.n}`).join(", ")}${split.length ? ". Show details" : ""}`}
          className="flex flex-col gap-3 p-4 pt-2 text-left transition-colors enabled:hover:bg-hover sm:p-6 sm:pt-3"
        >
          <span className="flex items-center justify-between gap-3">
            {count("text-3xl")}
            <span className="flex items-center gap-0.5 text-sm text-ink-variant">
              Last {DAYS} days {split.length > 0 && <ChevronRight className="size-4" aria-hidden />}
            </span>
          </span>
          <Rack split={split} />
        </DialogTrigger>
        <DialogContent className="gap-4 rounded-2xl border border-outline p-5 ring-0 sm:max-w-[420px]">
          <DialogTitle className="text-lg font-bold">Last {DAYS} days</DialogTitle>
          {count("text-5xl")}
          <ul className="flex flex-col gap-2.5 border-t border-outline-variant pt-4">
            {split.map(({ m, n }) => (
              <li key={m} aria-label={`${muscleLabel(m)}: ${n} ${n === 1 ? "day" : "days"}`} className="grid grid-cols-[5.5rem_1fr_1.75rem] items-center gap-3">
                <span className="text-sm text-ink-variant">{muscleLabel(m)}</span>
                <span className="h-3 rounded-full bg-track">
                  <span className="block h-full rounded-full" style={{ width: `${(n / split[0].n) * 100}%`, background: PLATE[m].fill }} />
                </span>
                <span className="text-right font-display text-2xl leading-none font-bold">{n}</span>
              </li>
            ))}
          </ul>
        </DialogContent>
      </Dialog>
    </section>
  );
}
