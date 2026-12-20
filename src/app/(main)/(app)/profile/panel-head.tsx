import type { ReactNode } from "react";

/** The head of a Profile panel: its name in race type, and its status or action on the right. */
export function PanelHead({ id, title, children }: { id?: string; title: string; children?: ReactNode }) {
  return (
    <div className="flex min-h-16 flex-wrap items-center justify-between gap-3 px-5 py-3 sm:px-6">
      <h2 id={id} className="font-race text-[1.75rem] leading-none font-extrabold uppercase">
        {title}
      </h2>
      {children}
    </div>
  );
}
