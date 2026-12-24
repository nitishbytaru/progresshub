"use client";

import type { ReactNode } from "react";
import { CarIcon } from "@/components/progress/race-icons";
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

/** The finish: a chequered line, then solid purple. A car crosses it once, and the way in is right there. */
export function FinishMark({ children }: { children: ReactNode }) {
  return (
    <section aria-label="The finish line: 500K" className="relative overflow-hidden bg-lap-best pt-20 pb-16 text-background sm:pt-28 sm:pb-20">
      <Chequers />
      <div className="relative mx-auto flex max-w-[1320px] flex-col gap-10 px-5 sm:px-8 lg:px-12 xl:flex-row xl:items-end xl:justify-between">
        <motion.p
          data-reveal
          className="font-race text-[9rem] leading-[0.76] font-extrabold tracking-[-0.02em] tabular-nums min-[380px]:text-[11.25rem] sm:text-[18rem] lg:text-[24rem]"
          initial={{ opacity: 0, x: -60 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, margin: "0px 0px -20% 0px" }}
          transition={{ duration: 0.9, ease: EASE }}
        >
          500K
        </motion.p>
        <div className="flex flex-col gap-5 xl:items-end xl:pb-2">
          {/* The wrapper is what scrolls into view: the car itself starts off the page. */}
          <motion.span aria-hidden className="block w-fit" initial="off" whileInView="home" viewport={{ once: true, margin: "0px 0px -10% 0px" }}>
            <motion.span data-reveal className="block" variants={{ off: { x: "-100vw" }, home: { x: 0, transition: { duration: 1.4, delay: 0.15, ease: EASE } } }}>
              <CarIcon className="size-24 sm:size-36" />
            </motion.span>
          </motion.span>
          {children}
        </div>
      </div>
    </section>
  );
}

const script: Variants = { show: { transition: { staggerChildren: 0.7, delayChildren: 0.25 } } };
const bubble: Variants = {
  hidden: { opacity: 0, y: 14, scale: 0.96 },
  show: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.45, ease: EASE } },
};

const Bot = ({ children }: { children: ReactNode }) => (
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
