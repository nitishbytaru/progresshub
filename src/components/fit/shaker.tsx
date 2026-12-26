"use client";

import { motion } from "motion/react";
import { useReducedMotion } from "@/lib/use-reduced-motion";

/** The target's line. The room above it is for going over. */
const FULL = 0.86;
const MARKS = [0.25, 0.5, 0.75];

/** A gym shaker filling up to its target line. No target: it stays empty. */
export function Shaker({ share, color, i }: { /** Eaten out of the target, 1 is on it. */ share: number | null; color: string; i: number }) {
  const reduce = useReducedMotion();
  const level = share === null ? 0 : Math.min(1, share * FULL);
  return (
    <span aria-hidden className="flex w-full max-w-[74px] flex-col items-center">
      {/* The flip top, the lid, then the bottle. */}
      <span className="ml-[26%] h-2.5 w-[34%] rounded-t bg-steel" />
      <span className="h-[18px] w-full rounded border-b-4 border-black/30 bg-steel" />
      <span className="relative h-32 w-[90%] overflow-hidden rounded-b-[14px] border-2 border-t-0 border-steel bg-panel-high">
        <motion.span className="absolute inset-x-0 bottom-0" style={{ background: color }} initial={reduce ? false : { height: 0 }} animate={{ height: `${level * 100}%` }} transition={{ type: "spring", stiffness: 90, damping: 16, delay: 0.15 + i * 0.09 }} />
        {MARKS.map((m) => (
          <span key={m} className={`absolute right-0 h-0.5 w-[9px] ${level > m * FULL ? "bg-black/55" : "bg-steel"}`} style={{ bottom: `${m * FULL * 100}%` }} />
        ))}
        {share !== null && <span className={`absolute inset-x-0 h-0.5 ${share >= 1 ? "bg-black" : "bg-ink"}`} style={{ bottom: `${FULL * 100}%` }} />}
      </span>
    </span>
  );
}
