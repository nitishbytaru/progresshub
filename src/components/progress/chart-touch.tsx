"use client";

import { useState, type PointerEvent } from "react";

export type ChartPoint = { left: number; top: number; day: string; total: string };

/**
 * Fingers have no hover, so on touch screens a tap or a sideways drag on the chart shows the nearest
 * logged day, in the same label as the latest one (which steps aside through `peer-data-on`).
 */
export function ChartTouch({ points }: { points: ChartPoint[] }) {
  const [at, setAt] = useState<number | null>(null);
  const p = at === null ? null : points[at];
  const pick = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * 100;
    setAt(points.reduce((best, q, i) => (Math.abs(q.left - x) < Math.abs(points[best].left - x) ? i : best), 0));
  };
  return (
    <div data-chart-touch data-on={p ? "" : undefined} onPointerDown={pick} onPointerMove={pick} className="peer absolute inset-0 z-10 touch-pan-y pointer-fine:hidden" aria-hidden>
      {p && (
        <>
          <span className="absolute inset-y-0 w-px bg-border" style={{ left: `${p.left}%` }} />
          <span className="absolute size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-[2.5px] border-distance bg-background" style={{ left: `${p.left}%`, top: `${p.top}%` }} />
          <span
            className="absolute -translate-x-1/2 -translate-y-[calc(100%+14px)] rounded-lg border border-border bg-background px-2.5 py-1.5 font-mono text-[11px] whitespace-nowrap"
            style={{ left: `clamp(4.5rem, ${p.left}%, calc(100% - 4.5rem))`, top: `${p.top}%` }}
          >
            <span className="block text-subtle">{p.day}</span>
            <span className="font-semibold text-primary">{p.total}</span>
          </span>
        </>
      )}
    </div>
  );
}
