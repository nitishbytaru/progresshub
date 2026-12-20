import { fmt, fmtCompact, fmtDate, fmtDateShort, fmtSigned } from "@/lib/format";
import type { Forecast } from "@/lib/progress";
import { cn } from "@/lib/utils";
import { InView } from "./in-view";

const LIGHTS = 25;
/** The dial opens at the bottom: from 150° round to 390°. */
const angle = (i: number) => ((150 + (i / (LIGHTS - 1)) * 240) * Math.PI) / 180;
const point = (i: number, r: number) => `${(60 + r * Math.cos(angle(i))).toFixed(2)} ${(58 + r * Math.sin(angle(i))).toFixed(2)}`;

type Pace = { label: string; perDay: number; eta: Forecast };

/** Rev lights: lit up to this pace. The last light is the best day ever, so it is always in that timing colour. */
function Dial({ perDay, best, main }: { perDay: number; best: number; main?: boolean }) {
  const lit = perDay > 0 ? Math.max(1, Math.round((perDay / best) * LIGHTS)) : 0;
  return (
    <svg viewBox="0 0 120 100" className="w-26 shrink-0 sm:w-28" aria-hidden>
      {Array.from({ length: LIGHTS }, (_, i) => (
        <path key={i} d={`M${point(i, 43)}L${point(i, 55)}`} stroke={i === LIGHTS - 1 ? "var(--lap-best)" : "var(--surface-highest)"} strokeWidth="5" />
      ))}
      {Array.from({ length: lit }, (_, i) => (
        <path key={i} data-lit className="chart-fade reveal-anim" style={{ animationDelay: `${i * 35}ms` }} d={`M${point(i, 43)}L${point(i, 55)}`} stroke={i === LIGHTS - 1 ? "var(--lap-best)" : main ? "var(--distance)" : "var(--distance-dim)"} strokeWidth="5" />
      ))}
      <text x="60" y="66" textAnchor="middle" className="fill-foreground font-race text-[30px] font-extrabold">{fmtCompact(Math.max(0, perDay))}</text>
      <text x="60" y="80" textAnchor="middle" className="fill-muted-foreground text-[12px]">a day</text>
      <text x="12" y="99" textAnchor="middle" className="fill-muted-foreground text-[12px]">0</text>
      <text x="106" y="99" textAnchor="middle" className="fill-muted-foreground text-[12px]">{fmtCompact(best)}</text>
    </svg>
  );
}

/** When 500K lands at each pace: a dial for the pace, the day in race type beside it. The first one is the main forecast. */
export function PaceDials({ paces, bestDay }: { paces: Pace[]; bestDay: number }) {
  const best = Math.max(1, bestDay, ...paces.map((p) => p.perDay));
  return (
    <InView className="grid grid-cols-2 divide-x divide-hairline">
      {paces.map((p, i) => (
        <div
          key={p.label}
          role="img"
          aria-label={`${p.label}: ${fmtSigned(p.perDay)} a day, ${p.eta ? `500K around ${fmtDate(p.eta.etaDate)}, ${p.eta.daysLeft} days to go` : "no estimate yet"}. Your best day was ${fmt(best)}.`}
          className="pace-dial flex min-w-0 flex-col items-center gap-2 first:pr-3 last:pl-3 sm:flex-row sm:gap-5 sm:first:pr-5 sm:last:pl-5 lg:last:pl-8"
        >
          <Dial perDay={p.perDay} best={best} main={i === 0} />
          <div className="flex min-w-0 flex-col items-center gap-1.5 sm:items-start sm:gap-2">
            <span className="text-xs font-semibold text-muted-foreground">{p.label}</span>
            <span className={cn("font-race text-[2rem] leading-[0.85] font-extrabold whitespace-nowrap uppercase sm:text-5xl sm:leading-[0.85]", i > 0 && "text-foreground/60")}>
              {p.eta ? fmtDateShort(p.eta.etaDate) : "—"}
            </span>
            <span className="font-mono text-xs text-muted-foreground">
              {p.eta ? (
                <>
                  <span className="font-semibold text-foreground">{fmt(p.eta.daysLeft)}</span> {p.eta.daysLeft === 1 ? "day" : "days"} · {p.eta.etaDate.slice(0, 4)}
                </>
              ) : (
                "No pace yet"
              )}
            </span>
          </div>
        </div>
      ))}
    </InView>
  );
}
