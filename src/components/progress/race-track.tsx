import { CarIcon } from "@/components/progress/race-icons";
import { cn } from "@/lib/utils";

/** One small lane of the race: coloured road up to the car, open road ahead of it, and the chequered line at 500K. */
export function RaceTrack({ pct, className = "bg-distance", label }: { pct: number; /** The road's colour. */ className?: string; label: string }) {
  return (
    <span role="img" aria-label={label} className="relative block h-[18px] overflow-hidden rounded-[3px] bg-surface-highest">
      <span className="absolute inset-x-0 top-1/2 h-[1.5px] -translate-y-1/2 bg-[repeating-linear-gradient(90deg,var(--muted-foreground)_0_7px,transparent_7px_14px)] opacity-50" />
      <span className="absolute inset-y-0 right-0 w-3 bg-[repeating-conic-gradient(var(--background)_0_25%,var(--foreground)_0_50%)] bg-size-[6px_6px]" />
      {/* The road ends at the line, so 100% stands right on it. */}
      <span className="absolute inset-y-0 right-3 left-0">
        <span className={cn("animate-track-fill flex h-full min-w-[26px] items-center justify-end rounded-r-[3px] pr-[3px] text-background", className)} style={{ width: `${Math.max(0, Math.min(100, pct))}%` }}>
          <CarIcon className="size-5 shrink-0" />
        </span>
      </span>
    </span>
  );
}
