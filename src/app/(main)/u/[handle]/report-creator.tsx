"use client";

import { useState, useTransition } from "react";
import { Eye, Image as Photo, Loader2, UserRound } from "lucide-react";
import { Dialog, DialogClose, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Facts } from "@/components/shell/facts";
import { reportCreator } from "./actions";

const shape = "inline-flex h-12 items-center justify-center gap-2 rounded-xl px-4 text-base font-semibold transition-colors";

/** One quiet line at the foot of a creator's page. It asks first, and the answer lands in the same window. */
export function ReportCreator({ id, handle }: { id: string; handle: string }) {
  const [pending, start] = useTransition();
  const [result, setResult] = useState<{ error?: string } | null>(null);
  const sent = result !== null && !result.error;
  const send = () => start(async () => setResult(await reportCreator(id).catch(() => ({ error: "No connection. Try again in a moment." }))));
  return (
    <Dialog onOpenChange={(open) => open && setResult(null)}>
      <DialogTrigger className="mx-auto inline-flex min-h-11 items-center px-4 text-sm text-muted-foreground underline underline-offset-4 transition-colors hover:text-foreground">Report creator</DialogTrigger>
      <DialogContent className="gap-5 rounded-2xl border border-border bg-background p-5 ring-0 sm:max-w-[400px]">
        <DialogTitle className="pr-8 text-lg font-bold wrap-anywhere">{sent ? "Reported" : `Report @${handle}?`}</DialogTitle>
        <Facts
          say={sent ? "Thank you. We will review the name and photo." : "We review the name and photo."}
          items={[{ Icon: UserRound, label: "Name" }, { Icon: Photo, label: "Photo" }, { Icon: Eye, label: "We review", state: sent ? "keep" : undefined }]}
        />
        {result?.error && <p role="alert" className="text-sm font-semibold">{result.error}</p>}
        {sent ? (
          <DialogClose className={`${shape} bg-primary text-primary-foreground hover:bg-primary-hover`}>Done</DialogClose>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            <DialogClose className={`${shape} border border-border text-foreground hover:bg-hover`}>Cancel</DialogClose>
            <button type="button" disabled={pending} onClick={send} className={`${shape} bg-primary text-primary-foreground hover:bg-primary-hover disabled:opacity-60`}>
              {pending && <Loader2 className="size-4 animate-spin" aria-hidden />} Report
            </button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
