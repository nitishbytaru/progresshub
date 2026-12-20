"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { motion, useScroll, useTransform, type MotionValue } from "motion/react";
import { CHEQUER, CIRCUIT, CIRCUIT_BOX, START, circuitDash } from "@/lib/circuit";
import { GOAL } from "@/lib/progress";
import { cn } from "@/lib/utils";
import { useReduced } from "./motion-bits";
import { sectorColor, SECTORS } from "./sectors";

const VALUES = [0, ...SECTORS.map((s) => s.to)];
const label = (v: number) => (v < 500 ? "0" : `${Math.round(v / 1000)}K`);

/**
 * The page's one idea: reading it is one lap to 500K. The lap tower stays beside the page (a slim bar on phones)
 * and its car drives round as you scroll. Where the Race and Post parts begin is measured, so the car is at exactly
 * 250K and 375K as each meets mid-screen, and at the line when the page reaches the finish.
 */
export function RaceTrack({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [stops, setStops] = useState([0, 0.4, 0.65, 1]);
  const reduced = useReduced();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start center", "end center"] });

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      const box = el.getBoundingClientRect();
      const tops = SECTORS.slice(1).map((s) => ((document.getElementById(s.id)?.getBoundingClientRect().top ?? box.top) - box.top) / box.height);
      setStops([0, ...tops, 1]);
    };
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const driven = useTransform(scrollYProgress, stops, VALUES);
  // Reduced motion: the finished lap, standing still.
  const total = useTransform(driven, (v) => (reduced ? GOAL : v));
  const text = useTransform(total, label);

  return (
    <div ref={ref} className="relative mx-auto max-w-[1320px] px-5 sm:px-8 lg:grid lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-16 lg:px-12 xl:grid-cols-[15rem_minmax(0,1fr)] xl:gap-20">
      {/* Phones and tablets: the lap as a slim bar under the header. */}
      <div aria-hidden className="sticky top-16 z-20 -mx-5 flex h-14 items-center gap-4 border-b border-hairline bg-background px-5 sm:-mx-8 sm:px-8 lg:hidden">
        <Lap total={total} className="h-9 w-auto shrink-0" />
        <motion.span className="w-16 shrink-0 font-race text-3xl leading-none font-extrabold tabular-nums">{text}</motion.span>
        <div className="flex flex-1 -skew-x-12 gap-1.5">
          {SECTORS.map((s, i) => (
            <Fill key={s.id} i={i} total={total} className="h-3 flex-1" />
          ))}
        </div>
      </div>

      <aside className="hidden lg:block">
        <div className="sticky top-28 flex flex-col gap-7">
          <div aria-hidden className="flex flex-col gap-5">
            <Lap total={total} className="h-auto w-full" />
            <p className="flex items-baseline gap-2">
              <motion.span className="font-race text-7xl leading-[0.8] font-extrabold tabular-nums">{text}</motion.span>
              <span className="text-sm font-semibold text-muted-foreground">of 500K</span>
            </p>
          </div>
          <nav aria-label="Parts of this page">
            <ul className="flex flex-col gap-2.5">
              {SECTORS.map((s, i) => (
                <li key={s.id}>
                  <a href={`#${s.id}`} className="group relative block -skew-x-12 overflow-hidden border-2 border-surface-highest transition-colors hover:border-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary">
                    <Fill i={i} total={total} className="absolute inset-x-0 bottom-0 h-1.5" />
                    <span className="flex skew-x-12 items-baseline justify-between px-4 pt-2 pb-3">
                      <span className="font-race text-2xl leading-none font-extrabold uppercase">{s.name}</span>
                      <span className="text-xs font-semibold text-muted-foreground">{s.range}</span>
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </aside>

      <div className="min-w-0">{children}</div>
    </div>
  );
}

/** One sector's share of the lap, filling in its colour. */
function Fill({ i, total, className }: { i: number; total: MotionValue<number>; className?: string }) {
  const scaleX = useTransform(total, [VALUES[i], VALUES[i + 1]], [0, 1]);
  return (
    <span className={cn("block overflow-hidden bg-surface-highest", className)}>
      <motion.span className="block size-full origin-left" style={{ scaleX, background: SECTORS[i].color }} />
    </span>
  );
}

/** The circuit with the car where the scroll has got to, the road behind it in the sectors' colours. */
function Lap({ total, className }: { total: MotionValue<number>; className?: string }) {
  const offset = useTransform(total, (v) => circuitDash((v / GOAL) * 100).carOffset);
  const ring = useTransform(total, (v) => sectorColor(Math.max(0, v - 1)));
  return (
    <svg viewBox={CIRCUIT_BOX} fill="none" className={className}>
      <path d={CIRCUIT} stroke="var(--surface-highest)" strokeWidth={17} />
      {SECTORS.map((_, i) => (
        <Road key={i} i={SECTORS.length - 1 - i} total={total} />
      ))}
      <path d={CIRCUIT} stroke="var(--background)" strokeWidth={1.5} strokeDasharray="7 8" />
      <g transform={`translate(${START.x - 7.5} ${START.y - 12.5})`}>
        <path d="M0 0h15v25H0z" fill="var(--foreground)" />
        <path d={CHEQUER} fill="var(--background)" />
      </g>
      <motion.path d={CIRCUIT} stroke="var(--background)" strokeWidth={34} strokeLinecap="round" strokeDasharray={circuitDash(0).car.join(" ")} style={{ strokeDashoffset: offset }} />
      <motion.path d={CIRCUIT} strokeWidth={24} strokeLinecap="round" strokeDasharray={circuitDash(0).car.join(" ")} style={{ strokeDashoffset: offset, stroke: ring }} />
      <motion.path d={CIRCUIT} stroke="var(--foreground)" strokeWidth={13} strokeLinecap="round" strokeDasharray={circuitDash(0).car.join(" ")} style={{ strokeDashoffset: offset }} />
    </svg>
  );
}

/** Road covered up to sector `i`'s end. Drawn longest first, so the earlier sectors lie on top. */
function Road({ i, total }: { i: number; total: MotionValue<number> }) {
  const dash = useTransform(total, (v) => circuitDash((Math.min(v, SECTORS[i].to) / GOAL) * 100).road.join(" "));
  return <motion.path d={CIRCUIT} stroke={SECTORS[i].color} strokeWidth={17} style={{ strokeDasharray: dash }} />;
}
