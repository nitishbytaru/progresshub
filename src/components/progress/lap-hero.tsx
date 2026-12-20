import type { ReactNode } from "react";
import { fmt, fmtDate, fmtPct } from "@/lib/format";
import { addDays, GOAL } from "@/lib/progress";
import { cn } from "@/lib/utils";
import { Circuit } from "./circuit";

const BLOCKS = 10;
const ROAD = [{ pct: 100, color: "var(--distance)" }];

/** Where the creator is on the lap to 500K. `logged` is every day with a log, oldest first. */
export function LapHero({ total, logged, today }: { total: number; logged: string[]; today: string }) {
  const pct = (total / GOAL) * 100;
  const days = logged.length;
  const done = new Set(logged);
  const recent = Array.from({ length: BLOCKS }, (_, i) => addDays(today, i - BLOCKS + 1));
  return (
    <section
      aria-label={`${fmt(total)} of 500,000 impressions, ${days} ${days === 1 ? "day" : "days"} logged since ${fmtDate(logged[0])}`}
      className="grid items-center gap-x-10 gap-y-2 sm:grid-cols-[minmax(0,22rem)_1fr]"
    >
      <Circuit pct={pct} sectors={ROAD} className="h-auto w-full" />
      <div className="flex flex-col items-start gap-5">
        <p className="font-race text-[5rem] leading-[0.85] font-extrabold tabular-nums lg:text-[7.5rem]">{fmt(total)}</p>
        <div className="grid w-full max-w-md grid-cols-2 gap-5 sm:w-auto sm:gap-6">
          {/* One block is 50K. */}
          <Plate solid value={fmtPct(pct)} unit="of 500K" title="Each block is 50,000 impressions">
            {recent.map((_, i) => {
              const fill = Math.min(100, Math.max(0, pct * (BLOCKS / 100) * 100 - i * 100));
              return (
                <Block key={i}>
                  <span className="block h-full bg-distance" style={{ width: `${fill}%` }} />
                </Block>
              );
            })}
          </Plate>
          {/* One block is a day; the last one is today. */}
          <Plate value={fmt(days)} unit={days === 1 ? "day" : "days"} title={`Last ${BLOCKS} days, logged since ${fmtDate(logged[0])}`}>
            {recent.map((day) => (
              <Block key={day} className={cn(day === today && !done.has(day) && "ring-1 ring-days ring-inset")}>
                {done.has(day) && <span className="block h-full bg-days" />}
              </Block>
            ))}
          </Plate>
        </div>
      </div>
    </section>
  );
}

/** A slanted plate, like the graphics on a race broadcast, over a strip of ten slanted blocks. Distance is solid blue, days are outlined in orange. */
function Plate({ value, unit, title, solid, children }: { value: string; unit: string; title: string; solid?: boolean; children: ReactNode }) {
  return (
    <div className="lap-plate min-w-0 -skew-x-12 px-1 sm:w-44" title={title}>
      <p className={cn("flex h-13 items-center justify-center border-2", solid ? "border-distance bg-distance text-background" : "border-days text-foreground")}>
        <span className="flex skew-x-12 items-baseline gap-1 whitespace-nowrap min-[380px]:gap-1.5">
          <span className="font-race text-[1.75rem] leading-none min-[380px]:text-4xl font-extrabold tabular-nums">{value}</span>
          <span className="text-[11px] font-bold min-[380px]:text-xs">{unit}</span>
        </span>
      </p>
      <div aria-hidden className="mt-1.5 flex gap-1">
        {children}
      </div>
    </div>
  );
}

const Block = ({ className, children }: { className?: string; children?: ReactNode }) => (
  <span className={cn("h-2.5 flex-1 overflow-hidden bg-surface-highest", className)}>{children}</span>
);
