import { Trash2 } from "lucide-react";
import { DeleteAccountDialog } from "@/components/shell/delete-account-dialog";

/** The last row of the red box: the whole account, X included. The window asks for the word first. */
export function DeleteRow() {
  return (
    <div className="flex items-center gap-4 p-4 sm:p-5">
      <span aria-hidden className="grid size-12 shrink-0 place-items-center rounded-full border border-danger text-danger-hover">
        <Trash2 className="size-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-display text-2xl leading-none font-bold uppercase">Delete account</span>
        <span className="mt-1 block text-xs text-ink-subtle">X + Fit</span>
      </span>
      <DeleteAccountDialog
        round
        trigger={<button type="button" aria-label="Delete account" className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full border border-danger/60 px-4 text-sm font-semibold text-ink transition-colors hover:bg-danger hover:text-white sm:px-5" />}
        triggerLabel="Delete"
      />
    </div>
  );
}
