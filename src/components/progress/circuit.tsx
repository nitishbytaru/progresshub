import type { CSSProperties } from "react";
import { CHEQUER, CIRCUIT, CIRCUIT_BOX, START, circuitDash } from "@/lib/circuit";

/**
 * The lap to 500K: coloured road is covered, grey is left, the dot is today. The numbers beside it carry the meaning.
 * `sectors` paints the covered road in other colours, each up to its share of the lap: the landing page's
 * three sectors, or one colour for the whole lap.
 */
export function Circuit({ pct, className, sectors }: { pct: number; className?: string; sectors?: { pct: number; color: string }[] }) {
  const { car, carOffset } = circuitDash(pct);
  // Longest first, so each shorter sector lies on top of the one after it.
  const roads = (sectors ?? [{ pct: 100, color: "var(--foreground)" }])
    .filter((s, i, all) => i === 0 || all[i - 1].pct < pct)
    .map((s) => ({ color: s.color, ...circuitDash(Math.min(pct, s.pct)) }))
    .reverse();
  return (
    <svg viewBox={CIRCUIT_BOX} fill="none" className={className} aria-hidden>
      <path d={CIRCUIT} stroke="var(--surface-highest)" strokeWidth={17} />
      {pct > 0 &&
        roads.map(({ color, road, done }) => (
          <path key={color} className="circuit-run" d={CIRCUIT} stroke={color} strokeWidth={17} strokeDasharray={road.join(" ")} style={{ "--from": done } as CSSProperties} />
        ))}
      <path d={CIRCUIT} stroke="var(--background)" strokeWidth={1.5} strokeDasharray="7 8" />
      <g transform={`translate(${START.x - 7.5} ${START.y - 12.5})`}>
        <path d="M0 0h15v25H0z" fill="var(--foreground)" />
        <path d={CHEQUER} fill="var(--background)" />
      </g>
      {["var(--background)", "var(--foreground)"].map((stroke, i) => (
        <path
          key={stroke}
          className="circuit-car"
          d={CIRCUIT}
          stroke={stroke}
          strokeWidth={i ? 15 : 25}
          strokeLinecap="round"
          strokeDasharray={car.join(" ")}
          strokeDashoffset={carOffset}
        />
      ))}
    </svg>
  );
}
