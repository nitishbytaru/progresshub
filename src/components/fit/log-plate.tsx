"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Check, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { isAt } from "./fit-nav";

/**
 * Logging is the one thing done every day, so it is a button in the bottom right corner of every page,
 * not a tab (as in the X app). It is a bumper plate: chalk with "Log" and a plus until today is logged,
 * then black with "Logged" and a tick. It opens the Log page, where sets are added too, and steps aside there.
 */
export function LogPlate({ done }: { done: boolean }) {
  const path = usePathname();
  if (isAt(path, "/log")) return null;
  return (
    <Link
      href="/log"
      data-log-plate
      aria-label={done ? "Today is logged. Change it, add sets or log another day" : "Log today's weight and training"}
      className={cn(
        "log-plate fixed right-4 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-30 grid size-18 place-items-center rounded-full border-2 ring-4 ring-background transition-[background-color,border-color,scale] focus-visible:outline-2 focus-visible:outline-offset-6 focus-visible:outline-primary active:scale-95 motion-reduce:active:scale-100 sm:right-6 md:right-8 md:bottom-8 md:size-20",
        done ? "border-steel bg-background text-ink hover:border-ink" : "border-primary bg-primary text-primary-foreground hover:bg-primary-hover active:bg-primary-pressed",
      )}
    >
      {/* The moulded ring every plate carries. */}
      <span aria-hidden className={cn("pointer-events-none absolute inset-1 rounded-full border-2", done ? "border-ink/20" : "border-black/20")} />
      <span className="flex flex-col items-center gap-0.5">
        {done ? <Check className="size-6" strokeWidth={3.25} aria-hidden /> : <Plus className="size-7" strokeWidth={3.25} aria-hidden />}
        <span className="font-display text-base leading-none font-bold tracking-[0.04em] uppercase">{done ? "Logged" : "Log"}</span>
      </span>
    </Link>
  );
}
