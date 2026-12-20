"use client";

import { motion } from "motion/react";
import { CarIcon } from "@/components/progress/race-icons";
import { fmt, fmtPct } from "@/lib/format";
import { GOAL } from "@/lib/progress";
import { cn } from "@/lib/utils";
import { SAMPLE_BOARD } from "./sectors";

const EASE = [0.16, 1, 0.3, 1] as const;
const PLACE = ["bg-gold", "bg-silver", "bg-bronze"];

/** The leaderboard as the race it is: one lane per creator, each car as far along as its total, one finish line for all. */
export function GridRace() {
  return (
    <ol className="relative flex flex-col gap-2 pr-9 sm:gap-2.5 sm:pr-12">
      {/* One chequered line down every lane. */}
      <span aria-hidden className="absolute inset-y-0 right-0 w-6 bg-[repeating-conic-gradient(var(--background)_0_25%,var(--foreground)_0_50%)] bg-size-[12px_12px] sm:w-8 sm:bg-size-[16px_16px]" />
      {SAMPLE_BOARD.map((c, i) => {
        const pct = (c.total / GOAL) * 100;
        return (
          <li key={c.name} className="grid grid-cols-[2.25rem_minmax(0,1fr)] items-center gap-x-3 sm:grid-cols-[2.75rem_7rem_minmax(0,1fr)] sm:gap-x-4">
            <span className={cn("grid h-9 -skew-x-12 place-items-center font-race text-2xl leading-none font-extrabold max-sm:row-span-2 sm:h-11 sm:text-3xl", PLACE[i] ? `${PLACE[i]} text-background` : "bg-surface-highest text-foreground")}>
              <span className="skew-x-12">{i + 1}</span>
            </span>
            <span className="flex min-w-0 items-baseline justify-between gap-2 sm:flex-col sm:items-start sm:gap-0.5">
              <span className={cn("text-sm whitespace-nowrap", c.you ? "font-bold" : "font-medium text-muted-foreground")}>{c.name}</span>
              <span className="font-mono text-sm font-semibold tabular-nums">
                {fmt(c.total)}
                <span className="sr-only">, {fmtPct(pct)} of 500K</span>
              </span>
            </span>
            <span aria-hidden className="relative block h-8 overflow-hidden bg-surface-highest/60 max-sm:col-start-2 sm:h-12">
              <span className="absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 bg-[repeating-linear-gradient(90deg,var(--muted-foreground)_0_14px,transparent_14px_28px)] opacity-50" />
              <motion.span
                data-reveal
                className={cn("absolute inset-y-0 left-0 block", c.you ? "bg-distance" : "bg-distance-dim")}
                style={{ width: `${pct}%` }}
                initial={{ clipPath: "inset(0 100% 0 0)" }}
                whileInView={{ clipPath: "inset(0 0% 0 0)" }}
                viewport={{ once: true, margin: "0px 0px -12% 0px" }}
                transition={{ duration: 1.5, delay: 0.1 + i * 0.07, ease: EASE }}
              >
                <CarIcon className="absolute top-1/2 right-1 size-7 -translate-y-1/2 text-background sm:right-2 sm:size-9" />
              </motion.span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
