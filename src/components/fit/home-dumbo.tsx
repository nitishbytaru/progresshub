"use client";

import { useEffect, useState } from "react";
import type { Mood } from "@/lib/fit-mascot";
import type { FitLog } from "@/lib/fit-stats";
import { PLATE, muscleLabel, type Muscle } from "@/lib/fit-units";
import { Dumbo } from "./dumbo";

type Says = { mood: Mood; line: string; muscle: Muscle | null };

/** Dumbo's one line on Home, short enough to never wrap beside the title: about the muscle picked in the split, else about today, else what to train next. */
export function dumboSays({ today, highlight, muscles, due, left }: { today: FitLog | null; highlight: Muscle | null; muscles: { muscle: Muscle; daysAgo: number | null }[]; due: Muscle[]; left: number | null }): Says {
  if (highlight) {
    const ago = muscles.find((m) => m.muscle === highlight)?.daysAgo ?? null;
    const name = muscleLabel(highlight);
    if (ago === null) return { mood: "curious", line: "Never tried", muscle: highlight };
    if (ago === 0) return { mood: "proud", line: "Done today", muscle: highlight };
    if (ago === 1) return { mood: "sore", line: "Still sore", muscle: highlight };
    if (due.includes(highlight)) return { mood: "flex", line: `${name} next!`, muscle: highlight };
    return { mood: "happy", line: `${ago} days rest`, muscle: highlight };
  }
  if (today?.gym) {
    const m = today.muscles[0] ?? null;
    const done = left !== null && left <= 0;
    return { mood: done ? "flex" : "proud", line: today.muscles.length === 1 ? `${muscleLabel(today.muscles[0])} done` : "Gym done", muscle: m };
  }
  if (today) return { mood: "sleepy", line: "Rest day", muscle: null };
  if (due.length) return { mood: "curious", line: `${muscleLabel(due[0])} today?`, muscle: due[0] };
  return { mood: "happy", line: "Load me up", muscle: null };
}

/** Dumbo standing on the top edge of the week card, plates in the colour of the muscle he is talking about. */
export function HomeDumbo({ mood, tint, line, left, target }: { mood: Mood; tint: Muscle | null; line: string; left: number | null; target: number | null }) {
  const [blink, setBlink] = useState(false);
  useEffect(() => {
    let off: ReturnType<typeof setTimeout>;
    const on = setInterval(() => {
      setBlink(true);
      off = setTimeout(() => setBlink(false), 130);
    }, 4000);
    return () => {
      clearInterval(on);
      clearTimeout(off);
    };
  }, []);
  return (
    <div className="flex w-28 shrink-0 flex-col items-center gap-3 whitespace-nowrap sm:w-auto sm:flex-row-reverse sm:items-end sm:gap-5">
      {/* The drawing keeps empty floor under his plates; the negative margin stands them on the card. */}
      <div className="order-2 w-28 shrink-0 sm:order-none sm:w-44">
        <Dumbo mood={mood} tint={tint ? PLATE[tint].fill : undefined} blink={blink} size={176} className="-mb-[15%] h-auto w-full" />
      </div>
      <p role="status" className="flex flex-col gap-1 text-center sm:pb-12 sm:text-right">
        <span className="font-display text-xl leading-none font-bold sm:text-3xl">{line}</span>
        {left !== null && (
          <span className="text-sm leading-none text-ink-subtle sm:text-base" title={`Your target is ${target} gym days a week`}>
            {left > 0 ? `${left} to go this week` : "Week target hit"}
          </span>
        )}
      </p>
    </div>
  );
}
