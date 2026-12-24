import type { ReactNode } from "react";
import { PLATE, type Muscle } from "@/lib/fit-units";

/** A bumper plate from the front, cut by muscle; steel when there is none. The hole is empty, or holds a number or an icon. */
export function PlateDisc({ muscles = [], hole = 30, className = "size-10", children }: { muscles?: Muscle[]; /** Width of the black middle, in percent. */ hole?: number; className?: string; children?: ReactNode }) {
  const n = muscles.length;
  const fill = n ? `conic-gradient(${muscles.map((m, i) => `${PLATE[m].fill} ${(i / n) * 100}% ${((i + 1) / n) * 100}%`).join(", ")})` : "var(--steel)";
  return (
    <span className={`relative grid shrink-0 place-items-center rounded-full ${className}`} style={{ background: fill }} aria-hidden>
      <span className="absolute inset-0 rounded-full shadow-[inset_0_0_0_3px_rgb(0_0_0/0.25)]" />
      <span className="absolute rounded-full bg-background" style={{ width: `${hole}%`, height: `${hole}%` }} />
      <span className="relative grid place-items-center">{children}</span>
    </span>
  );
}
