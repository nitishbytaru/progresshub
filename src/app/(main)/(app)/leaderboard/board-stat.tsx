"use client";

import { useState, type ComponentProps, type ReactNode } from "react";
import { CarIcon } from "@/components/progress/race-icons";
import { fmt } from "@/lib/format";
import { cn } from "@/lib/utils";

type Props = ComponentProps<"button"> & {
  icon: ReactNode;
  count: number;
  /** One word, then what it means: "finished", "at 500K". */
  label: string;
  note: string;
  /** The viewer is in this group: the edge turns white. */
  you?: boolean;
};

/**
 * One of the three counts above the race table. Only an icon until it is pointed at, focused or open;
 * then it turns white and grows to show the number and what it counts.
 */
export function BoardStat({ icon, count, label, note, you, className, ...props }: Props) {
  return (
    <button
      type="button"
      className={cn(
        "board-stat group/stat inline-flex h-11 shrink-0 items-center rounded-lg border bg-background text-foreground transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
        "hover:border-foreground hover:bg-foreground hover:text-background focus-visible:border-foreground focus-visible:bg-foreground focus-visible:text-background aria-expanded:border-foreground aria-expanded:bg-foreground aria-expanded:text-background",
        you ? "border-foreground" : "border-border",
        className,
      )}
      {...props}
    >
      <span className="grid size-[42px] shrink-0 place-items-center">{icon}</span>
      <span
        aria-hidden
        className="grid grid-cols-[0fr] opacity-0 transition-[grid-template-columns,opacity] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/stat:grid-cols-[1fr] group-hover/stat:opacity-100 group-focus-visible/stat:grid-cols-[1fr] group-focus-visible/stat:opacity-100 group-aria-expanded/stat:grid-cols-[1fr] group-aria-expanded/stat:opacity-100 motion-reduce:transition-none"
      >
        <span className="flex min-w-0 items-center gap-2 overflow-hidden whitespace-nowrap">
          <span className="font-race text-[28px] leading-none font-extrabold">{fmt(count)}</span>
          <span className="pr-3 text-left text-xs leading-[1.15] font-bold">
            {label}
            <span className="hidden font-medium opacity-70 sm:block">{note}</span>
          </span>
        </span>
      </span>
    </button>
  );
}

/** How many creators are racing. Nothing to open, so a tap (phones have no hover) just grows it. */
export function RacingStat({ count }: { count: number }) {
  const [open, setOpen] = useState(false);
  return (
    <BoardStat
      icon={<CarIcon />}
      count={count}
      label="racing"
      note="right now"
      aria-label={`${fmt(count)} ${count === 1 ? "creator" : "creators"} racing`}
      aria-expanded={open}
      onClick={() => setOpen((o) => !o)}
      onBlur={() => setOpen(false)}
    />
  );
}
