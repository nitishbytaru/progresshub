"use client";

import { ChartSpline, Dumbbell, Loader2, LogOut } from "lucide-react";
import { useFormStatus } from "react-dom";
import { signOut } from "@/app/(main)/auth/actions";
import { Dialog, DialogClose, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Facts } from "./facts";

function Leave({ className }: { className: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={`${className} bg-primary text-primary-foreground hover:bg-primary-hover disabled:opacity-60`}>
      {pending && <Loader2 className="size-4 animate-spin" aria-hidden />} Sign out
    </button>
  );
}

/**
 * Sign out as a button of its own, on both profile pages. It asks first, and whatever erases things sits far below it in a
 * red box, so a tap that misses one can't land on the other (user request, 2026-12-24).
 */
export function SignOutDialog({ round, onLeave }: { /** Fit's pill buttons. */ round?: boolean; onLeave?: () => void }) {
  const shape = `inline-flex h-12 items-center justify-center gap-2 px-4 text-base font-semibold transition-colors ${round ? "rounded-full" : "rounded-xl"}`;
  const outline = `${shape} border border-border text-foreground hover:bg-hover`;
  return (
    <Dialog>
      <DialogTrigger className={`${outline} h-14 w-full`}>
        <LogOut className="size-5" aria-hidden /> Sign out
      </DialogTrigger>
      <DialogContent className="gap-5 rounded-2xl border border-border bg-background p-5 ring-0 sm:max-w-[400px]">
        <DialogTitle className="text-lg font-bold">Sign out?</DialogTitle>
        <Facts say="Your logs stay in your account." items={[{ Icon: ChartSpline, label: "X logs", state: "keep" }, { Icon: Dumbbell, label: "Fit logs", state: "keep" }]} />
        <form action={signOut} onSubmit={onLeave} className="grid grid-cols-2 gap-2">
          <DialogClose className={outline}>Stay</DialogClose>
          <Leave className={shape} />
        </form>
      </DialogContent>
    </Dialog>
  );
}
