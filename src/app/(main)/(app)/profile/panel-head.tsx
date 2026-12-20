import type { ReactNode } from "react";

/** The head of a Profile panel: its name in race type, and its status or action on the right. */
export function PanelHead({ id, title, children }: { id?: string; title: string; children?: ReactNode }) {
  return (
    <div className="flex min-h-14 flex-wrap items-center justify-between gap-x-3 gap-y-2 px-4 py-2.5 sm:min-h-16 sm:gap-3 sm:px-6 sm:py-3">
      <h2 id={id} className="font-race text-2xl leading-none sm:text-[1.75rem] font-extrabold uppercase">
        {title}
      </h2>
      {children}
    </div>
  );
}
