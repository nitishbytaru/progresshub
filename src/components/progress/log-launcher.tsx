"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import { Check, Plus } from "lucide-react";
import { LogForm } from "@/components/progress/log-form";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import type { Entry } from "@/lib/progress";
import { cn } from "@/lib/utils";

const OPEN_LOG = "progresshub:log";

/**
 * Logging happens once a day, so it has no screen of its own: a button in the bottom right corner of
 * every page opens the form in a dialog. It is shaped like a race number plate: white with
 * "Log today" and a plus until today is logged, then black with "Logged" and an orange tick.
 * `?log=today` or `?log=YYYY-MM-DD` opens it from a link (the proxy sends old /progress links there).
 */
export function LogLauncher({ entries, today }: { entries: Entry[]; today: string }) {
  const [pressed, setPressed] = useState(false);
  const linked = useSearchParams().get("log");
  const input = useRef<HTMLInputElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const done = entries.some((e) => e.date === today);

  useEffect(() => {
    const open = () => setPressed(true);
    window.addEventListener(OPEN_LOG, open);
    return () => window.removeEventListener(OPEN_LOG, open);
  }, []);

  const close = () => {
    setPressed(false);
    if (linked === null) return;
    // Drop the parameter so a refresh doesn't open the form again.
    const url = new URL(window.location.href);
    url.searchParams.delete("log");
    window.history.replaceState(null, "", url);
  };

  return (
    <>
      <button
        ref={button}
        type="button"
        data-tour="log"
        data-logged={done || undefined}
        aria-haspopup="dialog"
        aria-label={done ? "Today is logged. Change it or log another day" : "Log today's impressions"}
        onClick={() => setPressed(true)}
        className={cn(
          "fixed right-4 flex flex-col overflow-hidden rounded-lg p-[3px] ring-background transition-[background-color,border-color,scale] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary active:scale-95 motion-reduce:active:scale-100 sm:right-6 lg:right-8 lg:bottom-8 lg:z-30 lg:ring-3",
          // Nothing left to do: a small tick. On phones it sits in the tab bar (which makes room), so it covers nothing.
          done ? "bottom-[calc(0.375rem+env(safe-area-inset-bottom))] z-45 size-11 border lg:size-13 border-muted-foreground/60 bg-background text-foreground hover:border-foreground" : "bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-30 h-17 w-19 ring-3 bg-primary text-primary-foreground hover:bg-primary-hover active:bg-primary-pressed",
        )}
      >
        {!done && <span className="flex h-6 w-full shrink-0 items-center justify-center rounded-t-[5px] bg-background text-[13px] leading-none font-bold whitespace-nowrap text-foreground">Log today</span>}
        <span className="grid w-full flex-1 place-items-center">
          {done ? <Check className="size-7 text-days" strokeWidth={3} aria-hidden /> : <Plus className="size-8" strokeWidth={3} aria-hidden />}
        </span>
      </button>
      <Dialog open={pressed || linked !== null} onOpenChange={(open) => !open && close()}>
        {/* Phones: near the top, so the keyboard doesn't cover it. */}
        <DialogContent initialFocus={input} finalFocus={button} className="top-4 max-h-[calc(100dvh-2rem)] translate-y-0 gap-5 overflow-y-auto border border-border p-4 sm:top-1/2 sm:max-w-md sm:-translate-y-1/2 sm:p-6">
          <LogForm entries={entries} today={today} initialDate={linked && /^\d{4}-\d{2}-\d{2}$/.test(linked) ? linked : undefined} inputRef={input} onSaved={close} />
        </DialogContent>
      </Dialog>
    </>
  );
}

/** Any other button that should open the log form. */
export function OpenLogButton({ children, ...props }: { children: ReactNode; className?: string; "aria-label"?: string }) {
  return (
    <button type="button" aria-haspopup="dialog" onClick={() => window.dispatchEvent(new Event(OPEN_LOG))} {...props}>
      {children}
    </button>
  );
}
