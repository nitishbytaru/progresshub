import type { ReactNode } from "react";

/** Every section on every Fit page opens the same way: a stamped title, its one number or control on the right. */
export function SectionHead({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="flex items-end justify-between gap-4">
      <h2 className="font-display text-3xl leading-none font-bold uppercase">{title}</h2>
      {children && <div className="font-display text-xl leading-none font-bold text-ink-subtle tabular-nums">{children}</div>}
    </div>
  );
}
