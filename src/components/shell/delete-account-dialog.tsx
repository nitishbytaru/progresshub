"use client";

import { useActionState, useId, useState } from "react";
import { ChartSpline, Dumbbell, Loader2, Trash2, Trophy, UserRound } from "lucide-react";
import { deleteAccount } from "@/app/(main)/auth/actions";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { Facts } from "./facts";
import { DELETE_CONFIRM_WORD } from "@/lib/validation";

type Props = {
  /** Element that opens the dialog, and what it shows. */
  trigger: React.ReactElement;
  triggerLabel: React.ReactNode;
  /** Fit's pill buttons. */
  round?: boolean;
};

/** Permanently deletes the account, X and Fit, after the creator types the confirm word. */
export function DeleteAccountDialog({ trigger, triggerLabel, round }: Props) {
  const [state, action, pending] = useActionState(deleteAccount, null);
  const [typed, setTyped] = useState("");
  const inputId = useId();
  const ready = typed.trim().toLowerCase() === DELETE_CONFIRM_WORD;

  const shape = cn("h-12 gap-2 px-4 text-base font-semibold", round ? "rounded-full" : "rounded-xl");

  return (
    <Dialog onOpenChange={(open) => !open && setTyped("")}>
      <DialogTrigger render={trigger}>{triggerLabel}</DialogTrigger>
      <DialogContent className="gap-0 rounded-2xl border border-border bg-background p-0 ring-0 sm:max-w-[440px] [&>[data-slot=dialog-close]]:top-4 [&>[data-slot=dialog-close]]:right-4">
        <form action={action}>
          <div className="border-b border-hairline px-5 py-4 pr-14 sm:px-6">
            <DialogTitle className="text-lg font-bold tracking-[-0.015em] text-foreground">Delete your account</DialogTitle>
          </div>

          <div className="p-5 sm:p-6">
            <Facts
              say="This erases your profile, impression logs, leaderboard spot, Google sign-in and all fit data. Posts you already shared on X stay on X."
              items={[
                { Icon: UserRound, label: "Profile", state: "gone" },
                { Icon: ChartSpline, label: "X logs", state: "gone" },
                { Icon: Trophy, label: "Rank", state: "gone" },
                { Icon: Dumbbell, label: "All of Fit", state: "gone" },
              ]}
            />
            <p className="mt-4 text-sm text-muted-foreground">This can&apos;t be undone.</p>

            <label htmlFor={inputId} className="mt-5 block text-sm font-semibold text-foreground">
              Type <span className="font-mono text-primary">{DELETE_CONFIRM_WORD}</span> to confirm
            </label>
            <input
              id={inputId}
              name="confirm"
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              aria-invalid={Boolean(state?.error)}
              aria-describedby={`${inputId}-msg`}
              className="mt-2.5 h-12 w-full rounded-xl border border-hairline bg-surface-high px-4 font-mono text-base text-foreground caret-primary outline-none transition-colors focus:border-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            />
            <p id={`${inputId}-msg`} role="alert" className="mt-2 min-h-5 text-sm font-medium text-foreground">
              {state?.error}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2 border-t border-hairline px-5 py-4 sm:px-6">
            <DialogClose
              render={
                <Button type="button" variant="outline" className={cn(shape, "border-border bg-transparent text-foreground hover:bg-hover dark:border-border dark:bg-transparent dark:hover:bg-hover")} />
              }
            >
              Cancel
            </DialogClose>
            <Button
              type="submit"
              disabled={!ready || pending}
              className={cn(shape, "bg-danger text-white hover:bg-danger-hover disabled:opacity-40")}
            >
              {pending ? <Loader2 className="size-4 animate-spin" /> : <Trash2 className="size-4" />}
              {pending ? "Deleting…" : "Delete"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
