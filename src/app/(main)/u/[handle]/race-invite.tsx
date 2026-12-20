import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { CarIcon } from "@/components/progress/race-icons";
import { fmtCompact } from "@/lib/format";
import { GOAL } from "@/lib/progress";

/** The closing challenge: their car is already down the road, yours waits at the start beside the way in. */
export function RaceInvite({ handle, total, finished = false }: { handle: string; total: number; finished?: boolean }) {
  const pct = Math.min((total / GOAL) * 100, 100);
  return (
    <section aria-labelledby="invite-title" className="panel-dark overflow-hidden rounded-2xl border-foreground/40 lg:col-span-3">
      <div className="flex flex-col gap-6 p-5 sm:flex-row sm:items-end sm:justify-between sm:p-8">
        <div className="min-w-0">
          <h2 id="invite-title" className="font-race text-[2rem] leading-none! font-extrabold break-words uppercase min-[380px]:text-[2.5rem] sm:text-7xl">
            {finished ? (
              <>
                @{handle}
                <br />
                finished. Your turn.
              </>
            ) : (
              <>
                Race @{handle}
                <br />
                to 500K
              </>
            )}
          </h2>
          <p className="mt-3 text-sm text-muted-foreground">Log your X impressions daily. Free.</p>
        </div>
        <Link
          href="/login"
          className="group inline-flex h-14 shrink-0 items-center justify-center gap-2.5 rounded-lg bg-primary px-7 text-base font-bold text-primary-foreground transition-colors hover:bg-primary-hover active:bg-primary-pressed"
        >
          Track your own
          <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" strokeWidth={2.5} aria-hidden />
        </Link>
      </div>

      <div role="img" aria-label={finished ? `@${handle} reached 500K. You start at 0.` : `@${handle} is at ${fmtCompact(total)} of 500K. You start at 0.`} className="grid gap-1">
        <Lane>
          <span className="absolute inset-y-0 left-0 flex min-w-12 items-center justify-end bg-distance text-background" style={{ width: `${pct}%` }}>
            {pct > 45 && <span className="mr-auto truncate pl-4 font-mono text-xs font-semibold sm:pl-8 sm:text-sm">@{handle}</span>}
            <CarIcon className="mr-2 size-9 shrink-0 sm:size-11" />
          </span>
          <span className="absolute inset-y-0 flex items-center pl-3 font-mono text-xs font-semibold whitespace-nowrap sm:text-sm" style={{ left: `max(3rem, ${pct}%)` }}>
            {pct <= 45 ? `@${handle}` : pct < 80 ? fmtCompact(total) : null}
          </span>
        </Lane>
        <Lane>
          <span className="absolute inset-y-0 left-0 flex items-center gap-3 pl-1.5 text-foreground">
            <CarIcon className="animate-pulse size-9 motion-reduce:animate-none sm:size-11" />
            <span className="font-race text-2xl leading-none font-extrabold uppercase sm:text-3xl">You</span>
          </span>
        </Lane>
      </div>
    </section>
  );
}

const Lane = ({ children }: { children: ReactNode }) => (
  <div className="relative h-14 overflow-hidden bg-surface-highest sm:h-16">
    <span className="absolute inset-y-0 right-0 w-6 bg-[repeating-conic-gradient(var(--background)_0_25%,var(--foreground)_0_50%)] bg-size-[12px_12px]" />
    <div className="absolute inset-y-0 left-0 right-6">{children}</div>
  </div>
);
