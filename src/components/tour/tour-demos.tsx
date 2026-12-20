"use client";

import { motion } from "motion/react";
import { ArrowLeftRight, BellRing, Check, Plus } from "lucide-react";
import { useReduced } from "@/components/landing/motion-bits";
import { CarIcon } from "@/components/progress/race-icons";
import { BrandMark } from "@/components/shell/brand";

type Frames = Record<string, (number | string)[]>;

/** Loops keyframes while the step is on screen; with reduced motion, jumps to the final frame. */
function useLoop(duration = 3.4) {
  const reduced = useReduced();
  return (frames: Frames, times: number[]) =>
    reduced
      ? {
          animate: Object.fromEntries(Object.entries(frames).map(([k, v]) => [k, v[v.length - 1]])),
          transition: { duration: 0 },
        }
      : {
          initial: Object.fromEntries(Object.entries(frames).map(([k, v]) => [k, v[0]])),
          animate: frames,
          transition: { duration, times, repeat: Infinity, repeatDelay: 0.9, ease: "easeOut" as const },
        };
}

/** The chequered 500K line at the end of every road. */
const Finish = () => <span className="absolute inset-y-0 right-0 w-4 bg-[repeating-conic-gradient(var(--background)_0_25%,var(--foreground)_0_50%)] bg-size-[8px_8px]" />;

const PLATE = "absolute inset-0 flex flex-col overflow-hidden rounded-lg p-[3px]";

/** The button in the corner: pressed once, it turns from the white plate to the black one with the orange tick. */
export function LogDemo() {
  const loop = useLoop();
  return (
    <div className="flex h-full items-center justify-center gap-7 px-4">
      <motion.span className="font-race text-5xl leading-none font-extrabold" {...loop({ clipPath: ["inset(0 100% 0 0)", "inset(0 0% 0 0)", "inset(0 0% 0 0)"] }, [0, 0.35, 1])}>
        28,400
      </motion.span>
      <motion.span className="relative h-17 w-19 shrink-0" {...loop({ scale: [1, 1, 0.88, 1, 1] }, [0, 0.46, 0.52, 0.6, 1])}>
        <span className={`${PLATE} bg-primary text-primary-foreground`}>
          <span className="flex h-6 items-center justify-center rounded-t-[5px] bg-background text-[13px] leading-none font-bold text-foreground">Log today</span>
          <Plus className="m-auto size-8" strokeWidth={3} />
        </span>
        <motion.span className={`${PLATE} border border-muted-foreground/60 bg-background`} {...loop({ opacity: [0, 0, 1, 1] }, [0, 0.52, 0.56, 1])}>
          <span className="flex h-6 items-center justify-center text-[13px] leading-none font-bold">Logged</span>
          <Check className="m-auto size-7 text-days" strokeWidth={3} />
        </motion.span>
      </motion.span>
    </div>
  );
}

const GAINS = [38, 60, 46, 82, 64, 100];

/** The road to 500K: the car drives on while the daily gains land under it. */
export function RoadDemo() {
  const loop = useLoop();
  return (
    <div className="flex h-full flex-col justify-center gap-4 px-4">
      <div className="relative h-11 overflow-hidden rounded-md bg-surface-highest">
        <Finish />
        <motion.span className="absolute inset-y-0 left-0 flex min-w-10 items-center justify-end rounded-r-md bg-distance text-background" {...loop({ width: ["14%", "66%", "66%"] }, [0, 0.62, 1])}>
          <CarIcon className="mr-1 size-7 shrink-0" />
        </motion.span>
      </div>
      <div className="flex h-12 items-end gap-2">
        {GAINS.map((h, i) => (
          <motion.span
            key={i}
            className={`flex-1 origin-bottom rounded-sm ${i === 5 ? "bg-lap-best" : h > (GAINS[i - 1] ?? 0) ? "bg-lap-faster" : "bg-lap-slower"}`}
            style={{ height: `${h}%` }}
            {...loop({ scaleY: [0, 0, 1, 1] }, [0, 0.08 + i * 0.09, 0.2 + i * 0.09, 1])}
          />
        ))}
      </div>
    </div>
  );
}

/** Two lanes, as on the deadline card: your pace (blue) against the pace the picked day needs (coral). */
export function DeadlineDemo() {
  const loop = useLoop();
  const lane = (colour: string, label: string, to: string) => (
    <div className="grid grid-cols-[4rem_1fr] items-center gap-2">
      <span className="text-xs font-semibold text-muted-foreground">{label}</span>
      <div className="relative h-11 overflow-hidden rounded-md bg-surface-highest">
        <Finish />
        <motion.span className={`absolute inset-y-0 left-0 flex min-w-10 items-center justify-end rounded-r-md text-background ${colour}`} {...loop({ width: ["16%", to, to] }, [0, 0.66, 1])}>
          <CarIcon className="mr-1 size-7 shrink-0" />
        </motion.span>
      </div>
    </div>
  );
  return (
    <div className="flex h-full flex-col justify-center gap-3 px-4">
      {lane("bg-distance", "You", "93%")}
      {lane("bg-deadline", "Needed", "70%")}
    </div>
  );
}

const ROW = 38;

function BoardRow({ frames, you, width }: { frames: number[]; you?: boolean; width: string }) {
  const loop = useLoop();
  return (
    <motion.div
      className={`absolute inset-x-3 flex h-8 items-center gap-2.5 rounded-lg border-2 px-2.5 ${you ? "z-10 border-tour bg-background" : "border-transparent"}`}
      {...loop({ y: frames }, [0, 0.35, 0.65, 1])}
    >
      <span className="flex-1">
        <span className={`block h-2 rounded-full ${you ? "bg-distance" : "bg-distance-dim"}`} style={{ width }} />
      </span>
      {you && <span className="rounded-md bg-rank px-1.5 text-xs font-bold text-background">You</span>}
    </motion.div>
  );
}

export function LeaderboardDemo() {
  return (
    <div className="relative h-full py-3">
      <BoardRow you width="74%" frames={[ROW * 2, ROW * 2, 0, 0]} />
      <BoardRow width="62%" frames={[0, 0, ROW, ROW]} />
      <BoardRow width="48%" frames={[ROW, ROW, ROW * 2, ROW * 2]} />
    </div>
  );
}

export function ShareDemo() {
  const loop = useLoop();
  return (
    <div className="flex h-full items-center justify-center gap-6 px-4">
      <div className="grid grid-cols-3 gap-1.5">
        <span className="flex h-20 w-12 items-end rounded-md border border-border p-1.5"><span className="h-2 w-full rounded-full bg-days" /></span>
        <motion.span
          className="z-10 flex h-20 w-12 items-end rounded-md border-2 border-tour bg-background p-1.5"
          {...loop({ x: [0, 0, 130, 130, 0, 0], y: [0, -6, 0, 0, 0, 0], scale: [1, 1.1, 0.55, 0.55, 1, 1], opacity: [1, 1, 1, 0, 0, 1] }, [0, 0.3, 0.68, 0.76, 0.77, 1])}
        >
          <span className="h-2 w-full rounded-full bg-distance" />
        </motion.span>
        <span className="flex h-20 w-12 items-end rounded-md border border-border p-1.5"><span className="h-2 w-full rounded-full bg-rank" /></span>
      </div>
      <motion.span className="shrink-0 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground" {...loop({ scale: [1, 1, 1.14, 1, 1] }, [0, 0.66, 0.74, 0.84, 1])}>
        Post on X
      </motion.span>
    </div>
  );
}

/** The logo in the header is the way between the two apps: the last word flips when it is pressed. */
export function SwitchDemo() {
  const loop = useLoop(3);
  const word = "font-race absolute left-0 text-3xl leading-none font-extrabold";
  return (
    <div className="flex h-full items-center justify-center gap-2.5">
      <BrandMark className="size-10 shrink-0" />
      <span className="text-xl font-bold tracking-[-0.02em]">progresshub</span>
      <span className="relative h-8 w-11 overflow-hidden">
        <motion.span className={word} {...loop({ y: [0, 0, -34, -34] }, [0, 0.4, 0.55, 1])}>X</motion.span>
        <motion.span className={word} {...loop({ y: [34, 34, 0, 0] }, [0, 0.4, 0.55, 1])}>FIT</motion.span>
      </span>
      <motion.span className="grid size-9 shrink-0 place-items-center rounded-md border-2 border-tour" {...loop({ scale: [1, 1, 0.82, 1, 1] }, [0, 0.3, 0.37, 0.46, 1])}>
        <ArrowLeftRight className="size-4" strokeWidth={2.25} />
      </motion.span>
    </div>
  );
}

export function ConnectDemo() {
  const loop = useLoop();
  return (
    <div className="flex h-full flex-col justify-center gap-2 px-4">
      <motion.span className="flex size-8 items-center justify-center self-start rounded-full border-2 border-tour" {...loop({ rotate: [0, -14, 14, -8, 0, 0] }, [0, 0.06, 0.12, 0.18, 0.24, 1])}>
        <BellRing className="size-4" aria-hidden />
      </motion.span>
      <motion.span className="self-end rounded-xl rounded-br-sm bg-primary px-3 py-1 font-mono text-sm font-semibold text-primary-foreground tabular-nums" {...loop({ opacity: [0, 0, 1, 1], y: [10, 10, 0, 0] }, [0, 0.28, 0.4, 1])}>
        28,400
      </motion.span>
      <motion.span className="flex items-center gap-1.5 self-start rounded-xl rounded-bl-sm border border-border px-3 py-1 text-sm font-semibold" {...loop({ opacity: [0, 0, 1, 1], y: [10, 10, 0, 0] }, [0, 0.58, 0.7, 1])}>
        <Check className="size-3.5 text-days" strokeWidth={3} aria-hidden /> Saved
      </motion.span>
    </div>
  );
}
