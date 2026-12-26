"use client";

import type { ReactNode } from "react";
import { ChevronRight } from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";

/** A window over the page: a stamped title and what was asked for. */
export function FitWindow({ title, onClose, className = "", children }: { title: string; onClose: () => void; className?: string; children: ReactNode }) {
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className={`grid-cols-[minmax(0,1fr)] gap-5 rounded-2xl border border-outline bg-background p-5 sm:max-w-md sm:p-6 ${className}`}>
        <DialogTitle className="pr-10 font-display text-3xl leading-none font-bold uppercase">{title}</DialogTitle>
        {children}
      </DialogContent>
    </Dialog>
  );
}

/** Two answers, side by side: never one above the other. */
export const Pair = ({ children }: { children: ReactNode }) => <div className="flex gap-2">{children}</div>;

const LOOK = {
  solid: "bg-primary text-primary-foreground hover:bg-primary-hover",
  outline: "border border-outline hover:border-ink hover:bg-hover",
  danger: "bg-danger text-white hover:bg-danger-hover",
};
export function FitButton({ kind = "solid", label, say, disabled, onPress }: { kind?: keyof typeof LOOK; label: string; say?: string; disabled?: boolean; onPress: () => void }) {
  return (
    <button type="button" aria-label={say} disabled={disabled} onClick={onPress} className={`min-h-12 min-w-0 flex-1 rounded-full px-4 py-2 font-bold transition-colors disabled:opacity-40 ${LOOK[kind]}`}>
      {label}
    </button>
  );
}

/** One choice in a window: its picture and a few words. */
export function WindowRow({ say, title, left, onPress }: { say: string; title: string; left: ReactNode; onPress: () => void }) {
  return (
    <button type="button" aria-label={say} onClick={onPress} className="-mx-2 flex min-h-16 items-center gap-4 rounded-xl px-2 text-left hover:bg-hover">
      <span className="grid w-10 place-items-center" aria-hidden>{left}</span>
      <span className="flex-1 font-display text-[1.375rem] leading-none font-bold">{title}</span>
      <ChevronRight className="size-5 text-ink-subtle" aria-hidden />
    </button>
  );
}
