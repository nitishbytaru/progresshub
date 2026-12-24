"use client";

import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { PlateLoader } from "./plate-loader";

/** One end of the bar. `label` is what it does in full; `short` is the word on the plate. */
export type Plate = { Icon: LucideIcon; label: string; short: string; onPress: () => void; disabled?: boolean };

const Steel = ({ end }: { end?: "left" | "right" }) => <span aria-hidden className={`h-2.5 w-1.5 shrink-0 bg-steel ${end === "left" ? "rounded-l-[3px]" : end === "right" ? "rounded-r-[3px]" : ""}`} />;

function PlateButton({ plate: { Icon, label, short, onPress, disabled } }: { plate: Plate }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onPress}
      className="relative grid size-16 shrink-0 place-content-center justify-items-center gap-0.5 rounded-full border-[2.5px] border-steel bg-secondary text-ink transition-[border-color,scale] hover:border-ink active:scale-95 disabled:opacity-40 motion-reduce:active:scale-100 max-[339px]:size-12"
    >
      <span aria-hidden className="absolute inset-[3px] rounded-full border-2 border-background" />
      <Icon className="size-[1.15rem]" strokeWidth={2.4} aria-hidden />
      <span className="text-[0.6875rem] leading-none font-bold max-[339px]:hidden">{short}</span>
    </button>
  );
}

/**
 * Every action of a workout screen on one barbell: the main one is the bar, the others are the plates on its ends, so
 * buttons never pile up. An end without a plate shows the bare sleeve. Same object as `mobile/src/load-bar.tsx`.
 */
export function LoadBar({ label, onPress, quiet, busy, disabled, left, right }: { label: ReactNode; onPress: () => void; /** Not the thing to do next. */ quiet?: boolean; /** What it is doing while it works. */ busy?: string | false; disabled?: boolean; left?: Plate; right?: Plate }) {
  return (
    <div className="mx-auto flex min-h-16 w-full max-w-[560px] items-center">
      <Steel end="left" />
      {left && (
        <>
          <PlateButton plate={left} />
          <Steel />
        </>
      )}
      <button
        type="button"
        onClick={onPress}
        disabled={disabled || Boolean(busy)}
        aria-busy={Boolean(busy)}
        className={`inline-flex min-h-[3.375rem] min-w-0 flex-1 items-center justify-center gap-2 rounded-[14px] border-2 px-2 text-center text-lg leading-tight font-bold transition-colors disabled:opacity-40 max-[359px]:text-base ${quiet ? "border-steel bg-background text-ink hover:bg-hover" : "border-primary bg-primary text-primary-foreground hover:bg-primary-hover"}`}
      >
        {busy ? (
          <>
            <PlateLoader size="sm" /> {busy}
          </>
        ) : (
          label
        )}
      </button>
      {right && (
        <>
          <Steel />
          <PlateButton plate={right} />
        </>
      )}
      <Steel end="right" />
    </div>
  );
}
