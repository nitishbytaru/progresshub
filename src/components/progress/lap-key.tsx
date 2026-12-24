import { cn } from "@/lib/utils";
import type { Lap } from "@/lib/progress";

/** Timing colours for daily gains: best day ever, up on the log before or an average day or better, or neither. Same rule as the Android app. */
export const LAP: Record<Lap, { label: string; bg: string; fill: string; text: string }> = {
  best: { label: "Best", bg: "bg-lap-best", fill: "var(--lap-best)", text: "text-lap-best" },
  faster: { label: "Good", bg: "bg-lap-faster", fill: "var(--lap-faster)", text: "text-lap-faster" },
  slower: { label: "Slow", bg: "bg-lap-slower", fill: "var(--lap-slower)", text: "text-lap-slower" },
};

export function LapKey({ className }: { className?: string }) {
  return (
    <span className={cn("flex items-center gap-3", className)}>
      {(["best", "faster", "slower"] as const).map((k) => (
        <span key={k} className="flex items-center gap-1.5">
          <span aria-hidden className={cn("h-2 w-3 rounded-[2px]", LAP[k].bg)} />
          {LAP[k].label}
        </span>
      ))}
    </span>
  );
}
