"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Check, Plus } from "lucide-react";
import { addDays } from "@/lib/fit-stats";
import { cn } from "@/lib/utils";
import { LogFlow, type FlowData } from "./log-flow";

const withLog = (day: string | null) => {
  const url = new URL(window.location.href);
  if (day) url.searchParams.set("log", day);
  else url.searchParams.delete("log");
  return url;
};

/** Opens the log window, on one day if given. It lives in the address (`?log=`), so Back closes it and links can open it. */
export const openLog = (day = "today") => window.history.pushState(null, "", withLog(day));

/** Any button that should open the log window. */
export function OpenLogButton({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <button type="button" aria-haspopup="dialog" onClick={() => openLog()} className={className}>
      {children}
    </button>
  );
}

/**
 * Logging is the one thing done every day, so it is a button in the bottom right corner of every page,
 * not a page or a tab (as in the X app). It is a bumper plate: chalk with "Log" and a plus until today is
 * logged, then a small black one with a tick. It opens the log window: the weigh-in, and that day's sets.
 */
export function LogLauncher({ data }: { data: FlowData }) {
  const linked = useSearchParams().get("log");
  const { today, logs } = data;
  const done = logs.some((l) => l.day === today);
  const start = linked && /^\d{4}-\d{2}-\d{2}$/.test(linked) && linked <= today && linked >= addDays(today, -365) ? linked : null;
  const router = useRouter();
  const open = linked !== null;
  // A tab left open past midnight still has yesterday as "today": read the day again when logging starts.
  useEffect(() => {
    if (open && new Date().toLocaleDateString("en-CA") > today) router.refresh();
  }, [open, today, router]);
  return (
    <>
      <button
        type="button"
        data-log-plate
        data-logged={done || undefined}
        aria-haspopup="dialog"
        aria-label={done ? "Today is logged. Change it, add sets or log another day" : "Log today's weight and training"}
        onClick={() => openLog()}
        className={cn(
          "fixed right-4 grid place-items-center rounded-full border-2 ring-background transition-[background-color,border-color,scale] focus-visible:outline-2 focus-visible:outline-offset-6 focus-visible:outline-primary active:scale-95 motion-reduce:active:scale-100 sm:right-6 md:right-8 md:bottom-8 md:z-30 md:ring-4",
          // Nothing left to do: a small tick. On phones it sits in the tab bar (BottomNav makes room), so it covers nothing.
          done ? "bottom-[calc(0.375rem+env(safe-area-inset-bottom))] z-45 size-13 border-steel bg-background text-ink hover:border-ink" : "bottom-[calc(5rem+env(safe-area-inset-bottom))] z-30 size-18 border-primary ring-4 bg-primary text-primary-foreground hover:bg-primary-hover active:bg-primary-pressed md:size-20",
        )}
      >
        {/* The moulded ring every plate carries. */}
        <span aria-hidden className={cn("pointer-events-none absolute inset-1 rounded-full border-2", done ? "border-ink/20" : "border-black/20")} />
        <span className="flex flex-col items-center gap-0.5">
          {done ? <Check className="size-6" strokeWidth={3.25} aria-hidden /> : <Plus className="size-7" strokeWidth={3.25} aria-hidden />}
          {!done && <span className="font-display text-base leading-none font-bold tracking-[0.04em] uppercase">Log</span>}
        </span>
      </button>
      {/* A new day from a link starts a fresh flow on that day's weight. */}
      <LogFlow key={start ?? today} start={start} open={open} onClose={() => window.history.replaceState(null, "", withLog(null))} data={data} />
    </>
  );
}
