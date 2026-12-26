import type { CSSProperties } from "react";
import { PLATE, muscleLabel, type Muscle } from "@/lib/fit-units";

/** Plates from the side on a rod, one per `each`; the last one is as thick as what is left over. `most` is the fullest bar beside it, so every plate is as wide as the next. */
export function Loaded({ amount, most, each, color, widest = 16 }: { amount: number; most: number; each: number; color: string; /** In px. */ widest?: number }) {
  const width = `min(${widest}px, (100% - 14px) / ${Math.max(1, most / each)})`;
  return (
    <span aria-hidden className="relative flex h-[38px] min-w-0 flex-1 items-center overflow-hidden">
      <span className={`absolute inset-x-0 h-1.5 rounded-r bg-steel ${amount ? "" : "opacity-45"}`} />
      <span className="relative mr-[3px] h-[22px] w-1.5 shrink-0 rounded-[2px] bg-steel" />
      {Array.from({ length: Math.ceil(amount / each) }, (_, i) => (
        <span
          key={i}
          className="plate-load relative h-full shrink-0 rounded-[3px] shadow-[inset_0_0_0_1.5px_rgb(0_0_0/0.28)]"
          style={{ width: `calc(${width} * ${Math.min(1, amount / each - i)} - 1px)`, marginRight: 1, background: color, "--i": i / 4 } as CSSProperties}
        />
      ))}
    </span>
  );
}

/** A storage rack: a peg per muscle, a plate for every day it was trained. */
export function MuscleRack({ split }: { split: { m: Muscle; n: number }[] }) {
  return (
    <ul className="relative flex flex-col gap-3 py-1.5">
      <span aria-hidden className="absolute inset-y-0 left-0 w-3.5 rounded bg-steel shadow-[inset_0_0_0_2px_rgb(0_0_0/0.28)]" />
      {split.map(({ m, n }) => (
        <li key={m} aria-label={`${muscleLabel(m)}: ${n} ${n === 1 ? "day" : "days"}`} className="relative flex flex-col gap-1">
          <span className="pl-[26px] font-display text-[1.375rem] leading-none font-bold uppercase">{muscleLabel(m)}</span>
          <span className="flex items-center">
            <span aria-hidden className="grid w-3.5 shrink-0 place-items-center">
              <span className="size-1.5 rounded-full bg-black/60" />
            </span>
            <Loaded amount={n} most={split[0].n} each={1} color={PLATE[m].fill} widest={12} />
            <span className="w-10 text-right font-display text-2xl leading-none font-bold tabular-nums">{n}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}
