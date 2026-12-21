import { fmt, fmtCompact } from "@/lib/format";
import { cn } from "@/lib/utils";

/**
 * A gain on a pit board: one flip card per digit. With `turn` every card flips when it changes (another week picked);
 * without it only the digits that change flip, for a number that follows typing. `null` shows blank cards.
 */
export function PitBoard({ total, turn, className }: { total: number | null; turn?: string; className?: string }) {
  const text = total === null ? "---" : total >= 1_000_000 ? fmtCompact(total) : fmt(total);
  return (
    <span className={cn("pit-board flex items-end gap-[3px] font-race font-extrabold sm:gap-1", className)}>
      <span className="sr-only">{total === null ? "No gain yet" : `+${fmt(total)}`}</span>
      <span aria-hidden className="mr-0.5 self-center text-3xl leading-none">
        +
      </span>
      {[...text].map((ch, i) =>
        /[,.]/.test(ch) ? (
          <span key={i} aria-hidden className="text-3xl leading-none">
            {ch}
          </span>
        ) : (
          <span
            key={turn === undefined ? `${text.length - i}-${ch}` : `${turn}-${i}`}
            aria-hidden
            style={turn === undefined ? undefined : { animationDelay: `${i * 45}ms` }}
            className="flip-card relative grid h-12 w-8 place-items-center rounded-[5px] border border-border bg-background text-[2.5rem] leading-none after:absolute after:inset-x-0 after:top-1/2 after:h-px after:bg-background sm:h-15 sm:w-10 sm:text-5xl"
          >
            {total === null ? "" : ch}
          </span>
        ),
      )}
    </span>
  );
}
