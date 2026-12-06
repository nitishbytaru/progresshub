"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { motion, useMotionTemplate, useReducedMotion, useScroll, useTransform } from "motion/react";

/** Plates on the sample bar: start, then one count per section, then the full week. */
const PLATES = [0, 2, 4, 5, 5];

type Stops = { scroll: number[]; line: number[] };
const EVEN: Stops = { scroll: [0, 0.25, 0.5, 0.75, 1], line: [0, 0.25, 0.5, 0.75, 1] };

/**
 * The landing's one idea: a bar sleeve that loads as you scroll. Each stop is measured so the
 * chalk fill and the plate count land on that section at mid-screen.
 */
export function LoadRail({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [stops, setStops] = useState<Stops>(EVEN);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end center"] });

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      const box = el.getBoundingClientRect();
      const half = window.innerHeight / 2;
      const span = box.height - half;
      const tops = [...el.querySelectorAll<HTMLElement>("[data-stop]")].map((s) => s.getBoundingClientRect().top - box.top);
      setStops({
        scroll: [0, ...tops.map((t) => Math.max(0.001, (t - half) / span)), 1],
        line: [0, ...tops.map((t) => t / box.height), 1],
      });
    };
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const fill = useTransform(scrollYProgress, stops.scroll, stops.line);
  const value = useTransform(scrollYProgress, stops.scroll, PLATES);
  const text = useTransform(value, (v) => String(Math.round(v)));
  const top = useMotionTemplate`max(${useTransform(fill, (f) => f * 100)}%, 6rem)`;
  const pillOpacity = useTransform(scrollYProgress, [0, 0.04, 0.97, 1], [0, 1, 1, 0]);

  return (
    <div
      ref={ref}
      className="relative mx-auto max-w-[1100px] pr-5 pl-[var(--pad)] [--pad:2.75rem] [--rail:1rem] sm:pr-8 lg:pr-12 lg:[--pad:6.5rem] lg:[--rail:2.5rem]"
    >
      <div aria-hidden className="pointer-events-none absolute inset-y-0 left-[var(--rail)] w-1 -translate-x-1/2 rounded-full bg-track">
        <motion.div style={{ scaleY: reduced ? 1 : fill }} className="h-full origin-top rounded-full bg-primary" />
        {!reduced && (
          <motion.span
            style={{ top, opacity: pillOpacity }}
            className="absolute right-full mr-2 hidden -translate-y-1/2 rounded-md bg-primary px-1.5 py-0.5 font-display text-xs font-bold text-primary-foreground tabular-nums lg:block"
          >
            {text}
          </motion.span>
        )}
      </div>
      {children}
      {!reduced && (
        <motion.div aria-hidden style={{ opacity: pillOpacity }} className="pointer-events-none fixed inset-x-0 top-16 z-20 flex h-8 items-center justify-center border-b border-outline-variant bg-background lg:hidden">
          <div className="flex items-baseline gap-1.5">
            <motion.span className="font-display text-sm font-bold text-ink tabular-nums">{text}</motion.span>
            <span className="text-xs text-ink-subtle">/ 5 plates</span>
          </div>
        </motion.div>
      )}
    </div>
  );
}

/** A plate on the sleeve. Sits at the top of its section. */
export function SleeveStop({ label, color }: { label: string; color: string }) {
  return (
    <div data-stop aria-hidden className="absolute top-0 left-[calc(var(--rail)-var(--pad))] -translate-x-1/2">
      <span className="block size-3.5 rounded-[3px] border-2 border-background" style={{ background: color }} />
      <span className="absolute top-1/2 right-5 hidden -translate-y-1/2 font-display text-xs font-bold tracking-[0.08em] text-ink-subtle uppercase lg:block">{label}</span>
    </div>
  );
}
