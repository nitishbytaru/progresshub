"use client";

import { useId, type CSSProperties } from "react";
import { PLATE, muscleLabel, type Muscle } from "@/lib/fit-units";

const GROOVE = "rgb(0 0 0 / 0.28)";
/** Baselines for the stamps: over the hub, and under it running the other way so both read upright. */
const OVER = "M34 100A66 66 0 0 1 166 100";
const UNDER = "M18.5 100A81.5 81.5 0 0 0 181.5 100";
/** Midway between the rim and the wider hole a number sits in. */
const OVER_WIDE = "M37 100A63 63 0 0 1 163 100";
const UNDER_WIDE = "M14.5 100A85.5 85.5 0 0 0 185.5 100";
const BOLTS = [0, 1, 2, 3, 4, 5].map((i) => (i * Math.PI) / 3 + Math.PI / 6).map((a) => [(100 + 31.5 * Math.sin(a)).toFixed(2), (100 - 31.5 * Math.cos(a)).toFixed(2)]);

/**
 * A session as a bumper plate seen from the front, stamped around its rim like a real one. It rolls in from the right and
 * stops with its stamps upright. No muscle yet: an empty steel rim. Same drawing as `mobile/src/next-plate.tsx`.
 */
export function NextPlate({ muscle, stamps, hung, type = 23, hub, delay = 0, className = "" }: {
  muscle: Muscle | null;
  /** Over and under the hub. */
  stamps?: [string, string] | null;
  /** On a rack's peg, which fills its hole. */
  hung?: boolean;
  /** The stamps' size, on a plate 200 wide. */
  type?: number;
  /** A number in a wide open hole, instead of the steel hub. */
  hub?: string;
  /** In milliseconds. */
  delay?: number;
  className?: string;
}) {
  const id = useId().replace(/:/g, "");
  return (
    <svg viewBox="0 0 200 200" className={`plate-roll block ${className}`} style={{ animationDelay: `${delay}ms` } as CSSProperties} aria-hidden>
      <defs>
        <path id={`${id}o`} d={hub === undefined ? OVER : OVER_WIDE} />
        <path id={`${id}u`} d={hub === undefined ? UNDER : UNDER_WIDE} />
      </defs>
      <circle cx={100} cy={100} r={muscle ? 98 : 96} fill={muscle ? PLATE[muscle].fill : "var(--rubber)"} stroke="var(--steel)" strokeWidth={muscle ? 0 : 4} />
      {muscle && (
        <>
          <circle cx={100} cy={100} r={94} fill="none" stroke={GROOVE} strokeWidth={8} />
          <circle cx={100} cy={100} r={51} fill="none" stroke={GROOVE} strokeWidth={5} />
        </>
      )}
      {hub === undefined ? (
        <>
          <circle cx={100} cy={100} r={44} fill="var(--steel)" />
          <circle cx={100} cy={100} r={41} fill="none" stroke={GROOVE} strokeWidth={2} />
          {BOLTS.map(([x, y]) => (
            <circle key={x + y} cx={x} cy={y} r={3.6} fill="rgb(0 0 0 / 0.55)" />
          ))}
          <circle cx={100} cy={100} r={20} fill={hung ? "#d5dade" : "var(--rubber)"} stroke={hung ? "rgb(0 0 0 / 0.55)" : GROOVE} strokeWidth={6} />
        </>
      ) : (
        <>
          <circle cx={100} cy={100} r={55} fill="var(--rubber)" stroke="var(--steel)" strokeWidth={6} />
          <text x={100} y={124} fill="var(--chalk)" fontSize={68} textAnchor="middle" className="font-display font-bold">
            {hub}
          </text>
        </>
      )}
      {stamps?.map((s, i) => (
        <text key={i} fill={muscle ? PLATE[muscle].ink : "var(--chalk)"} fontSize={Math.min(type, 175 / (Math.max(1, s.length) * 0.47))} letterSpacing={i ? 2 : 0.6} textAnchor="middle" className="font-display font-bold">
          <textPath href={`#${id}${i ? "u" : "o"}`} startOffset="50%">
            {s.toUpperCase()}
          </textPath>
        </text>
      ))}
    </svg>
  );
}

/** Two muscles or more: a plate for each, hung down a rack's steel upright, its name big beside it and how long it has rested. */
export function NextRack({ items }: { items: { muscle: Muscle; rested: string }[] }) {
  const size = items.length > 3 ? "3.75rem" : items.length === 3 ? "4.75rem" : "5.75rem";
  return (
    <span className="relative flex flex-col gap-2 py-2" style={{ "--p": size } as CSSProperties}>
      <span aria-hidden className="absolute inset-y-0 left-[calc(var(--p)/2-9px)] flex w-[18px] flex-col items-center justify-evenly rounded-[3px] bg-track">
        {Array.from({ length: items.length * 5 }, (_, i) => (
          <span key={i} className="size-1.5 rounded-full bg-background" />
        ))}
      </span>
      {items.map(({ muscle, rested }, i) => (
        <span key={muscle} className="relative flex items-center gap-4">
          <NextPlate muscle={muscle} hung delay={i * 110} className="size-(--p) shrink-0" />
          <span className="flex min-w-0 flex-col">
            <span className="truncate font-display leading-none font-bold uppercase" style={{ fontSize: "calc(var(--p) * 0.6)" }}>
              {muscleLabel(muscle)}
            </span>
            <span className="text-sm text-ink-variant">{rested}</span>
          </span>
        </span>
      ))}
    </span>
  );
}
