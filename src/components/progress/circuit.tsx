import type { CSSProperties } from "react";
import { CHEQUER, CIRCUIT, CIRCUIT_BOX, START, circuitDash } from "@/lib/circuit";

/** The lap to 500K: white road is covered, grey is left, the dot is today. The numbers beside it carry the meaning. */
export function Circuit({ pct, className }: { pct: number; className?: string }) {
  const { road, car, carOffset, done } = circuitDash(pct);
  return (
    <svg viewBox={CIRCUIT_BOX} fill="none" className={className} aria-hidden>
      <path d={CIRCUIT} stroke="var(--surface-highest)" strokeWidth={17} />
      {done > 0 && (
        <path className="circuit-run" d={CIRCUIT} stroke="var(--foreground)" strokeWidth={17} strokeDasharray={road.join(" ")} style={{ "--from": done } as CSSProperties} />
      )}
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
