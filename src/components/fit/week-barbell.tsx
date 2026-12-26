"use client";

import type { CSSProperties, ReactNode } from "react";
import { Moon, Plus, X } from "lucide-react";
import { PLATE, muscleLabel, type Muscle } from "@/lib/fit-units";
import { openLog } from "./log-launcher";

export type BarbellDay = {
  day: string;
  muscles: Muscle[];
  /** done loads a plate, and so does a session planned for today; the rest only show in the row of days. */
  state: "done" | "planned" | "missed" | "rest" | "open" | "future";
  isToday: boolean;
  /** The small thing under the day, such as its weight. */
  sub?: ReactNode;
  /** The day in words, for screen readers and the tooltip. */
  text: string;
};

/** Names shrink with the bands: none on a three-muscle plate below 1024px, none at all on four; `thin` drops them on phones. */
const stampSize = (n: number, thin: boolean) =>
  n < 3 ? `text-[0.8125rem] ${n === 2 ? "sm:text-base lg:text-xl" : "sm:text-lg lg:text-2xl"} ${thin ? "hidden sm:block" : ""}` : n === 3 ? "hidden text-sm lg:block" : "hidden";

const stamp = "rotate-180 font-display leading-none font-bold tracking-[0.04em] uppercase [writing-mode:vertical-rl]";

/** A session still to do: the same plate, only its outline in the muscle colours. */
export function PlannedPlate({ muscles, dim = false, thin = false }: { muscles: Muscle[]; dim?: boolean; thin?: boolean }) {
  return (
    <span className={`flex size-full flex-col gap-0.5 transition-opacity duration-300 ${dim ? "opacity-35" : ""}`}>
      {(muscles.length ? muscles : [null]).map((m) => (
        <span key={m ?? "gym"} className="grid min-h-0 flex-1 place-items-center rounded-md bg-background text-ink" style={{ boxShadow: `inset 0 0 0 ${thin ? 2 : 3}px ${m ? PLATE[m].fill : "var(--steel)"}` }}>
          <span className={`${stamp} ${stampSize(muscles.length, thin)}`}>{m ? muscleLabel(m) : "Gym"}</span>
        </span>
      ))}
    </span>
  );
}

/**
 * A plate seen from the side, stamped like the real thing: one band per muscle, its name moulded down the band,
 * a darker rim all round. A gym day with no muscles tagged is solid steel.
 */
export function StampedPlate({ muscles, dim = false, thin = false }: { muscles: Muscle[]; dim?: boolean; thin?: boolean }) {
  return (
    <span className={`relative flex size-full flex-col overflow-hidden rounded-md transition-opacity duration-300 ${dim ? "opacity-20" : ""}`}>
      {(muscles.length ? muscles : [null]).map((m) => (
        <span key={m ?? "gym"} className="grid min-h-0 flex-1 place-items-center" style={m ? { background: PLATE[m].fill, color: PLATE[m].ink } : { background: "var(--steel)", color: "var(--rubber)" }}>
          <span className={`${stamp} ${stampSize(muscles.length, thin)}`}>{m ? muscleLabel(m) : "Gym"}</span>
        </span>
      ))}
      <span className={`absolute inset-0 rounded-md ${thin ? "shadow-[inset_0_0_0_2px_rgb(0_0_0/0.25)]" : "shadow-[inset_0_0_0_3px_rgb(0_0_0/0.25)]"} lg:shadow-[inset_0_0_0_4px_rgb(0_0_0/0.25)]`} />
    </span>
  );
}

/** The same plate face-on, small, for the row of days. */
function Mark({ d }: { d: BarbellDay }) {
  const n = d.muscles.length;
  const slices = n ? `conic-gradient(${d.muscles.map((m, i) => `${PLATE[m].fill} ${(i / n) * 100}% ${((i + 1) / n) * 100}%`).join(", ")})` : "var(--steel)";
  if (d.state === "done")
    return (
      <span className="grid size-5 place-items-center rounded-full" style={{ background: slices }}>
        <span className="size-1.5 rounded-full bg-background" />
      </span>
    );
  if (d.state === "planned")
    return (
      <span className="grid size-5 place-items-center rounded-full" style={{ background: slices }}>
        <span className="size-3.5 rounded-full bg-background" />
      </span>
    );
  if (d.state === "rest") return <Moon className="size-4 text-steel" />;
  if (d.state === "missed") return <X className="size-4 text-ink-subtle" strokeWidth={3} />;
  if (d.state === "future") return <span className="size-1.5 rounded-full bg-track" />;
  return (
    <span className={`grid size-5 place-items-center rounded-full border transition-colors ${d.isToday ? "border-ink text-ink group-hover:bg-hover" : "border-dashed border-outline text-ink-subtle group-hover:border-ink group-hover:text-ink"}`}>
      <Plus className="size-3" strokeWidth={3} />
    </span>
  );
}

/**
 * The week as a loaded barbell: one plate per session on each sleeve, collar outward in day order, both sides alike.
 * Trained days are solid plates, today's planned session is an outline; later ones wait in the row of days. A slim row of the seven days sits under it; tap one to open it.
 */
export function WeekBarbell({ days, goal = 0, highlight = null, empty, slam }: { days: BarbellDay[]; /** Gym days aimed for: the ones still to do wait on the bar as thin outlines. */ goal?: number; highlight?: Muscle | null; empty?: ReactNode; /** This day's plate goes on last. */ slam?: string }) {
  const loaded = days.filter((d) => d.state === "done" || (d.state === "planned" && d.isToday));
  // An empty bar shows its button instead.
  const left = loaded.length ? Math.max(0, goal - loaded.length) : 0;
  const thin = loaded.length + left / 3 > 4;
  const faded = (d: BarbellDay) => highlight !== null && !d.muscles.includes(highlight);
  const steel = "shrink-0 bg-steel";

  const sleeve = (side: -1 | 1) => (
    <div className={`flex h-full min-w-0 flex-1 items-center gap-0.5 sm:gap-1 ${side === -1 ? "flex-row-reverse" : ""}`}>
      <span className={`${steel} h-10 w-2 rounded-[2px] sm:h-14 sm:w-2.5 lg:h-16 lg:w-3`} />
      {loaded.map((d, i) => (
        // The row of days below is the keyboard and screen reader way in; the plates are a bigger target for a pointer.
        <button
          key={d.day}
          type="button"
          tabIndex={-1}
          title={d.text}
          onClick={() => openLog(d.day)}
          className="plate-load h-full min-w-0 shrink basis-7 rounded-md bg-background outline-2 outline-offset-2 outline-transparent transition-[outline-color] enabled:hover:outline-ink-subtle disabled:cursor-default sm:basis-10 lg:basis-14"
          style={{ "--from": side, "--i": d.day === slam ? loaded.length + 2 : i } as CSSProperties}
        >
          {d.state === "done" ? <StampedPlate muscles={d.muscles} dim={faded(d)} thin={thin} /> : <PlannedPlate muscles={d.muscles} dim={faded(d)} thin={thin} />}
        </button>
      ))}
      {Array.from({ length: left }, (_, i) => (
        <span key={`left-${i}`} className={`h-full w-2.5 shrink-0 rounded border-[1.5px] border-steel bg-background sm:w-3.5 lg:w-4 ${highlight ? "opacity-25" : "opacity-70"}`} />
      ))}
    </div>
  );

  return (
    <div className="flex flex-col gap-5 sm:gap-6">
      <div className="relative">
        <div className={`relative flex items-center ${loaded.length ? "h-36 sm:h-44 lg:h-56" : "h-28 sm:h-32"}`} aria-hidden>
          <span className="absolute inset-x-1 h-2.5 rounded-full bg-steel sm:h-3" />
          <span className={`${steel} relative h-6 w-1.5 rounded-sm sm:h-8 sm:w-2.5`} />
          <div className="relative flex h-full min-w-0 flex-1 items-center overflow-x-clip [overflow-clip-margin:4px]">
            {sleeve(-1)}
            {/* The grip: knurled steel between the collars. */}
            <span className="h-2.5 w-[17%] shrink-0 sm:h-3 lg:w-[20%]" style={{ background: "repeating-linear-gradient(90deg, var(--track) 0 2px, var(--steel) 2px 4px)" }} />
            {sleeve(1)}
          </div>
          <span className={`${steel} relative h-6 w-1.5 rounded-sm sm:h-8 sm:w-2.5`} />
        </div>
        {!loaded.length && empty && <div className="absolute inset-0 grid place-items-center">{empty}</div>}
      </div>

      <ol className="grid grid-cols-7">
        {days.map((d) => (
          <li key={d.day} className="min-w-0">
            <button
              type="button"
              onClick={() => openLog(d.day)}
              disabled={d.state === "future" || (d.state === "planned" && !d.isToday)}
              title={d.text}
              aria-label={d.text}
              className={`group flex w-full flex-col items-center gap-1.5 rounded-xl py-1 transition-opacity duration-300 enabled:hover:bg-hover disabled:cursor-default ${faded(d) && d.muscles.length ? "opacity-30" : ""}`}
            >
              <span className={`text-xs leading-4 font-bold ${d.isToday ? "text-ink" : "text-ink-subtle"}`} aria-hidden>
                {"SMTWTFS"[new Date(`${d.day}T00:00:00Z`).getUTCDay()]}
              </span>
              <span className="grid h-5 place-items-center" aria-hidden>
                <Mark d={d} />
              </span>
              {d.sub && (
                <span className="grid min-h-5 place-items-center font-display text-base leading-none font-bold tabular-nums sm:text-lg" aria-hidden>
                  {d.sub}
                </span>
              )}
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}
