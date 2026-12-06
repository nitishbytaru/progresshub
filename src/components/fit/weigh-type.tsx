"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useInView, useReducedMotion } from "motion/react";

const TYPED = "71.8";

/** A miniature of the weigh-in: the number types itself, then saves. Sample only. */
export function WeighType() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "0px 0px -15% 0px" });
  const reduced = useReducedMotion();
  const [typed, setTyped] = useState(reduced ? TYPED.length : 0);
  const done = typed >= TYPED.length;

  useEffect(() => {
    if (!inView || reduced) return;
    let i = 0;
    const timer = setInterval(() => {
      setTyped(i);
      if (i++ >= TYPED.length) clearInterval(timer);
    }, 160);
    return () => clearInterval(timer);
  }, [inView, reduced]);

  return (
    <div ref={ref} className="max-w-sm rounded-2xl border border-outline p-4" role="img" aria-label="Sample weigh-in: typing 71.8 kilograms, then saving it">
      <div className="flex items-center justify-between gap-3" aria-hidden>
        <span className="font-display text-5xl leading-none font-bold tabular-nums">
          {TYPED.slice(0, typed)}
          {!done && <span className="ml-0.5 inline-block h-8 w-0.5 translate-y-1 animate-pulse bg-primary" />}
          <span className="ml-1 text-lg text-ink-subtle">kg</span>
        </span>
        <motion.span
          animate={{ opacity: done ? 1 : 0, scale: done ? 1 : 0.8 }}
          transition={{ duration: 0.35, ease: [0.2, 0.9, 0.25, 1] }}
          className="rounded-full bg-primary px-3 py-1.5 text-sm font-bold text-primary-foreground"
        >
          Saved
        </motion.span>
      </div>
    </div>
  );
}
