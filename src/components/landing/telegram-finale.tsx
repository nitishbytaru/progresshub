"use client";

import { BrandMark } from "@/components/shell/brand";
import { motion, type Variants } from "motion/react";
import { Check } from "lucide-react";

const EASE = [0.16, 1, 0.3, 1] as const;

const SQUARE = 14;
/** Two rows of chequered flag across the page. */
const Chequers = () => (
  <svg aria-hidden className="absolute inset-x-0 top-0 w-full" height={SQUARE * 2}>
    <pattern id="finish-chequers" width={SQUARE * 2} height={SQUARE * 2} patternUnits="userSpaceOnUse">
      <path d={`M0 0h${SQUARE * 2}v${SQUARE * 2}H0z`} fill="var(--foreground)" />
      <path d={`M0 0h${SQUARE}v${SQUARE}H0zM${SQUARE} ${SQUARE}h${SQUARE}v${SQUARE}H${SQUARE}z`} fill="var(--background)" />
    </pattern>
    <rect width="100%" height="100%" fill="url(#finish-chequers)" />
  </svg>
);

/** The finish: a chequered line, then solid purple. The rings expand once as the 500K number lands. */
export function FinishMark() {
  return (
    <div className="relative flex justify-center overflow-hidden bg-lap-best pt-20 pb-14 sm:pt-24 sm:pb-16">
      <Chequers />
      {[0, 0.18, 0.36].map((delay) => (
        <motion.span
          key={delay}
          aria-hidden
          className="pointer-events-none absolute top-1/2 left-1/2 size-40 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-background"
          initial={{ opacity: 0, scale: 0.4 }}
          whileInView={{ opacity: [0, 0.8, 0], scale: [0.4, 3.4] }}
          viewport={{ once: true, margin: "0px 0px -25% 0px" }}
          transition={{ duration: 1.5, delay, ease: EASE }}
        />
      ))}
      <motion.p
        data-reveal
        className="relative font-race text-8xl leading-none font-extrabold text-background tabular-nums sm:text-[10rem]"
        initial={{ opacity: 0, scale: 0.7 }}
        whileInView={{ opacity: 1, scale: 1 }}
        viewport={{ once: true, margin: "0px 0px -25% 0px" }}
        transition={{ type: "spring", stiffness: 180, damping: 14 }}
      >
        500K
      </motion.p>
    </div>
  );
}

const script: Variants = { show: { transition: { staggerChildren: 0.7, delayChildren: 0.25 } } };
const bubble: Variants = {
  hidden: { opacity: 0, y: 14, scale: 0.96 },
  show: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.45, ease: EASE } },
};

const Bot = ({ children }: { children: React.ReactNode }) => (
  <motion.div variants={bubble} data-reveal className="max-w-[88%] self-start rounded-2xl rounded-bl-sm border border-border px-3.5 py-2.5 text-sm leading-snug">
    {children}
  </motion.div>
);

/** An example conversation, in the real bot's wording. */
export function PhoneChat() {
  return (
    <div className="mx-auto w-full max-w-[350px] rounded-[2rem] border border-border bg-background p-2">
      <div className="flex items-center justify-between rounded-t-[1.6rem] border-b border-hairline px-4 py-3">
        <span className="flex items-center gap-2 text-sm font-semibold">
          <BrandMark className="size-6" /> progresshub bot
        </span>
        <span className="font-mono text-xs text-subtle">example chat</span>
      </div>
      <motion.div
        variants={script}
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, margin: "0px 0px -20% 0px" }}
        className="flex min-h-[370px] flex-col gap-2.5 px-3 py-4"
      >
        <Bot>
          Hey, you haven&apos;t updated today&apos;s progress yet.
          <span className="mt-1.5 block text-muted-foreground">
            Just reply here with your total, like <b className="text-foreground">28,400</b>.
          </span>
        </Bot>

        <motion.div variants={bubble} data-reveal className="self-end rounded-2xl rounded-br-sm bg-primary px-3.5 py-2 font-mono text-sm font-semibold text-primary-foreground tabular-nums">
          28,400
        </motion.div>

        <Bot>
          Save <b>28,400</b> for today?
          <span className="mt-1.5 block text-muted-foreground">
            That&apos;s <b className="text-lap-faster">+1,200</b> since yesterday.
          </span>
          <span className="mt-2.5 grid grid-cols-2 gap-1.5 text-xs font-semibold">
            <span className="rounded-lg bg-foreground py-1.5 text-center text-background">Save</span>
            <span className="rounded-lg border border-border py-1.5 text-center">Cancel</span>
          </span>
        </Bot>

        <Bot>
          <span className="flex items-center gap-1.5 font-semibold">
            <Check className="size-3.5 text-lap-faster" strokeWidth={3} aria-hidden /> Logged <span className="font-mono tabular-nums">28,400</span>
          </span>
          <span className="mt-1.5 block font-mono text-xs text-muted-foreground">
            <span aria-hidden className="mr-2 inline-block h-1.5 w-20 overflow-hidden rounded-full bg-surface-highest align-middle"><span className="block h-full w-[5.7%] bg-lap-slower" /></span>5.7% of 500K
          </span>
        </Bot>
      </motion.div>
    </div>
  );
}
