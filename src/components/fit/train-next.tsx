"use client";

import { useState, type CSSProperties } from "react";
import { ChevronRight } from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { rankMuscles, type Session, type Split } from "@/lib/fit-next";
import { muscleLabel, type Muscle } from "@/lib/fit-units";
import { useStored } from "@/lib/use-stored";
import { NextPlate, NextRack } from "./next-plate";
import { SectionHead } from "./section-head";

const plural = (n: number, word: string) => `${n} ${n === 1 ? word : `${word}s`}`;
const agoText = (n: number | null) => (n === null ? "never trained" : n === 0 ? "trained today" : n === 1 ? "trained yesterday" : `${n} days ago`);
const sinceText = (n: number | null) => (n === null ? "Never" : n === 0 ? "Today" : n === 1 ? "Yesterday" : `${n} days ago`);

/** A skipped muscle and the last day it was trained by then ("" for never). A later day means it was trained since. */
type Skips = Partial<Record<Muscle, string>>;
const parse = (v: string | null): Skips => {
  try {
    return (JSON.parse(v ?? "{}") as Skips | null) ?? {};
  } catch {
    return {};
  }
};

/** Muscles skipped in "Train next": one stays out of the suggestions until it is trained again. Kept in this browser. */
function useSkips(uid: string, muscles: Split) {
  const [stored, keep] = useStored(`fit-skips:${uid}`);
  const skips = parse(stored);
  const skipped = muscles.filter((m) => skips[m.muscle] !== undefined && (m.lastDay ?? "") <= skips[m.muscle]!).map((m) => m.muscle);
  const setSkipped = (muscle: Muscle, on: boolean) => {
    const next = { ...skips };
    if (on) next[muscle] = muscles.find((m) => m.muscle === muscle)?.lastDay ?? "";
    else delete next[muscle];
    keep(JSON.stringify(next));
  };
  return { skipped, setSkipped };
}

/**
 * Every muscle as a bumper plate: its name stamped along the bottom, the days since it was trained in its hole. The next to
 * train come first, chalked round with NEXT stamped along the top; then the longest rested. A click shows it on the week's bar.
 */
function MuscleWall({ ranked, nextUp, skipped, onSkip, onPick }: { ranked: Split; nextUp: Muscle[]; skipped: Muscle[]; onSkip: (m: Muscle, on: boolean) => void; onPick: (m: Muscle) => void }) {
  const isNext = (m: Split[number]) => nextUp.includes(m.muscle);
  const isSkipped = (m: Split[number]) => skipped.includes(m.muscle);
  const rest = (m: Split[number]) => m.daysAgo ?? 9999;
  const plates = [...ranked].sort((a, b) => Number(isNext(b)) - Number(isNext(a)) || Number(isSkipped(a)) - Number(isSkipped(b)) || rest(b) - rest(a));
  const button = "h-12 min-w-32 flex-1 rounded-full border border-outline px-5 font-bold transition-colors hover:border-ink hover:bg-hover";
  return (
    <>
      <ul className="grid grid-cols-3 gap-x-2.5 gap-y-5 pt-2 sm:grid-cols-4">
        {plates.map((m, i) => (
          <li key={m.muscle} className="grid place-items-center">
            <button
              type="button"
              onClick={() => onPick(m.muscle)}
              aria-label={`${muscleLabel(m.muscle)}: ${plural(m.count30, "day")} in 30, ${agoText(m.daysAgo)}${isNext(m) ? ", train next" : isSkipped(m) ? ", skipped" : ""}. Show on the bar`}
              className={`w-full max-w-28 rounded-full border-2 p-[3px] transition-[border-color,opacity] hover:border-ink-subtle ${isNext(m) ? "border-ink" : "border-transparent"} ${isSkipped(m) ? "opacity-40" : ""}`}
            >
              <NextPlate muscle={m.muscle} hub={m.daysAgo === null ? "–" : String(m.daysAgo)} type={33} stamps={[isNext(m) ? "Next" : isSkipped(m) ? "Skipped" : "", muscleLabel(m.muscle)]} delay={i * 50} className="w-full" />
            </button>
          </li>
        ))}
      </ul>
      <p className="text-center text-[0.8125rem] text-ink-variant">Days since trained</p>
      {nextUp.length + skipped.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {nextUp.map((m) => (
            <button key={m} type="button" onClick={() => onSkip(m, true)} aria-label={`Skip ${muscleLabel(m)} until it is trained again`} className={button}>
              Skip {muscleLabel(m)}
            </button>
          ))}
          {skipped.map((m) => (
            <button key={m} type="button" onClick={() => onSkip(m, false)} className={button}>
              Unskip {muscleLabel(m)}
            </button>
          ))}
        </div>
      )}
    </>
  );
}

/** What to train next (Coach's session if there is a plan) and how long it has rested. Every muscle is behind the click. Same card as `mobile/src/fit-home-cards.tsx`. */
export function TrainNext({ uid, muscles, session: plan, onPick }: { uid: string; muscles: Split; session: Session | null; onPick: (m: Muscle) => void }) {
  const [open, setOpen] = useState(false);
  const { skipped, setSkipped } = useSkips(uid, muscles);
  const split = rankMuscles(muscles, skipped);
  // Coach's session without what was skipped. Nothing left of it: the longest rested instead.
  const planned = plan?.muscles.filter((m) => !skipped.includes(m)) ?? [];
  const session = plan && planned.length ? { ...plan, muscles: planned } : null;
  const nextUp = session?.muscles ?? (split.next ? [split.next] : []);
  const why = nextUp.flatMap((m) => muscles.find((x) => x.muscle === m) ?? []);
  const several = why.length > 1;
  const stamps: [string, string] | null = why.length !== 1 ? null : why[0].daysAgo === null ? ["Not trained", "yet"] : ["Last trained", sinceText(why[0].daysAgo)];
  const words = nextUp.length ? [muscleLabel(nextUp[0])] : ["Your", "pick"];
  const line = session ? session.when : nextUp.length ? "Longest rest" : skipped.length ? "All skipped" : "No muscles logged yet";
  const [when, rest] = line.split(". ");
  const spoken = why.map((m) => `${muscleLabel(m.muscle)}: ${agoText(m.daysAgo)}`).join(", ");
  return (
    <section aria-label="Train next" className="card-in flex min-w-0" style={{ "--card-i": 1 } as CSSProperties}>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-label={`Train next: ${nextUp.length ? nextUp.map(muscleLabel).join(" + ") : "Your pick"}. ${line}. ${spoken ? `${spoken}. ` : ""}Show all muscles`}
        onClick={() => setOpen(true)}
        className="flex w-full min-w-0 flex-col gap-4 overflow-hidden rounded-2xl border border-outline p-4 text-left transition-colors hover:border-ink sm:p-6"
      >
        <span className="w-full">
          <SectionHead title="Train next">
            <span className="flex items-center gap-1 text-ink">
              {several && when} <ChevronRight className="size-6 text-ink-subtle" aria-hidden />
            </span>
          </SectionHead>
        </span>
        {several ? (
          <span key={nextUp.join()} className="my-auto flex w-full flex-col gap-2">
            <NextRack items={why.map((m) => ({ muscle: m.muscle, rested: sinceText(m.daysAgo) }))} />
            {rest && <span className="text-sm text-ink-variant">{rest}</span>}
          </span>
        ) : (
          <span className="@container my-auto flex w-full items-center justify-between gap-3">
            <span className="flex min-w-0 flex-1 flex-col gap-2">
              <span className="font-display leading-[0.9] font-bold uppercase" style={{ fontSize: `clamp(2rem, ${(48 / (Math.max(...words.map((w) => w.length)) * 0.5)).toFixed(1)}cqw, 5.25rem)` }}>
                {words.map((w) => (
                  <span key={w} className="block">{w}</span>
                ))}
              </span>
              <span className={`font-display text-2xl leading-none font-bold ${session ? "" : "text-ink-variant"}`}>{when}</span>
              {rest && <span className="text-sm text-ink-variant">{rest}</span>}
            </span>
            <NextPlate key={nextUp.join()} muscle={nextUp[0] ?? null} stamps={stamps} className="w-[clamp(8rem,46cqw,15rem)] shrink-0" />
          </span>
        )}
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="gap-5 rounded-2xl border border-outline bg-background p-5 sm:max-w-[34rem] sm:p-6">
          <DialogTitle className="font-display text-3xl leading-none font-bold uppercase">Muscles</DialogTitle>
          <MuscleWall
            ranked={split.ranked}
            nextUp={nextUp}
            skipped={skipped}
            onSkip={setSkipped}
            onPick={(m) => {
              setOpen(false);
              onPick(m);
            }}
          />
        </DialogContent>
      </Dialog>
    </section>
  );
}
