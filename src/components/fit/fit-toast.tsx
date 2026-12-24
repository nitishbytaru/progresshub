"use client";

import { useEffect } from "react";
import { MotionConfig, motion } from "motion/react";
import { Check, Minus, X } from "lucide-react";
import { Toaster, toast } from "sonner";
import { PlateDisc } from "./plate-disc";
import { PlateLoader } from "./plate-loader";

/**
 * Fit toasts: every action answers on a small card with a bumper plate that says how it went (a tick, a minus for
 * something removed, an exclamation mark for an error), while a thin bar counts the toast down.
 */

type Kind = "good" | "gone" | "bad" | "busy";

export type FitToast = {
  title: string;
  detail?: string;
  /** Left out for something that worked. */
  kind?: Kind;
  /** Reuse an id to update one toast in place (e.g. "thinking" → result). */
  id?: string;
  duration?: number;
};

const QUEUE_KEY = "fit-toast-next";

const BUSY_ID = "fit-busy";
/** The action in flight: its loader shows only if it runs longer than BUSY_DELAY. */
let busy: { timer: ReturnType<typeof setTimeout>; shown: boolean } | null =
  null;
const BUSY_DELAY = 250;

/**
 * Call when an action starts. If it is still running after a beat, the plate loader
 * shows; the next fitToast/fitError replaces that loader with the result.
 */
export function fitBusy(label = "Saving…") {
  fitIdle();
  const b = { shown: false, timer: setTimeout(() => {}, 0) };
  b.timer = setTimeout(() => {
    b.shown = true;
    toast.custom(() => <LoaderToast label={label} />, {
      id: BUSY_ID,
      duration: 20000,
    });
  }, BUSY_DELAY);
  busy = b;
}

/** Call when an action ends without a result toast (safe to call always). Returns whether the loader was on screen. */
export function fitIdle(): boolean {
  if (!busy) return false;
  clearTimeout(busy.timer);
  const shown = busy.shown;
  busy = null;
  if (shown) toast.dismiss(BUSY_ID);
  return shown;
}

/** Show a toast now (it takes over the loader's slot if one is showing). */
export function fitToast(t: FitToast) {
  const duration = t.duration ?? (t.kind === "busy" ? Infinity : 3600);
  let id = t.id;
  if (busy) {
    clearTimeout(busy.timer);
    const shown = busy.shown;
    busy = null;
    if (shown) {
      if (id && id !== BUSY_ID) toast.dismiss(BUSY_ID);
      else id = BUSY_ID;
    }
  }
  return toast.custom(
    (tid) => <PlateToast {...t} toastId={tid} duration={duration} />,
    { id, duration },
  );
}

/** Error toast: says what went wrong. */
export const fitError = (
  detail: string,
  title = "That didn't save",
  id?: string,
) => fitToast({ title, detail, kind: "bad", duration: 5000, id });

/** Show a toast after a full-page navigation (sign in, sign out). */
export function queueFitToast(t: FitToast) {
  try {
    sessionStorage.setItem(QUEUE_KEY, JSON.stringify(t));
  } catch {
    /* storage blocked: skip the toast */
  }
}

/** Drop a queued toast (e.g. the sign-in redirect failed). */
export function clearQueuedFitToast() {
  try {
    sessionStorage.removeItem(QUEUE_KEY);
  } catch {
    /* storage blocked */
  }
}

/** The toaster for both fit layouts; also shows any toast queued before a navigation. */
export function FitToaster() {
  useEffect(() => {
    let queued: string | null = null;
    try {
      queued = sessionStorage.getItem(QUEUE_KEY);
      sessionStorage.removeItem(QUEUE_KEY);
    } catch {
      /* storage blocked */
    }
    if (!queued) return;
    try {
      const t = JSON.parse(queued) as FitToast;
      const timer = setTimeout(() => fitToast(t), 450);
      return () => clearTimeout(timer);
    } catch {
      /* malformed: ignore */
    }
  }, []);

  return (
    <Toaster
      position="bottom-center"
      offset={{ bottom: 24 }}
      mobileOffset={{ bottom: 100 }}
      gap={10}
      visibleToasts={3}
    />
  );
}

const ICON = { good: Check, gone: Minus } as const;

/** The plate at the front of a toast. It rolls in once. */
function Mark({ kind }: { kind: Kind }) {
  const Icon = kind === "good" || kind === "gone" ? ICON[kind] : null;
  return (
    <motion.span className="shrink-0" initial={{ rotate: -120, x: -14 }} animate={{ rotate: 0, x: 0 }} transition={{ duration: 0.45, ease: [0.2, 0.9, 0.25, 1] }}>
      <PlateDisc className="size-12" hole={74}>
        {kind === "busy" ? <PlateLoader size="sm" /> : Icon ? <Icon className="size-5" strokeWidth={3.25} /> : <span className="font-display text-2xl leading-none font-bold">!</span>}
      </PlateDisc>
    </motion.span>
  );
}

const CARD = "relative flex w-[min(92vw,380px)] items-center gap-3 overflow-hidden rounded-2xl border border-outline bg-surface-high p-3 pr-11 font-sans text-ink";
const RISE = { initial: { opacity: 0, y: 24, scale: 0.94 }, animate: { opacity: 1, y: 0, scale: 1 }, transition: { type: "spring", stiffness: 420, damping: 30 } } as const;

function PlateToast({ title, detail, kind = "good", toastId, duration }: FitToast & { toastId: string | number; duration: number }) {
  return (
    <MotionConfig reducedMotion="user">
      <motion.div role="status" aria-live="polite" className={CARD} {...RISE}>
        <Mark key={kind} kind={kind} />
        <span className="flex min-w-0 flex-col">
          <span className="text-sm leading-snug font-bold">{title}</span>
          {detail && <span className={`text-xs text-ink-variant ${kind === "bad" ? "" : "truncate"}`}>{detail}</span>}
        </span>
        <button
          type="button"
          onClick={() => toast.dismiss(toastId)}
          aria-label="Dismiss"
          className="absolute top-0 right-0 grid size-11 place-items-center rounded-full text-ink-subtle hover:text-ink"
        >
          <X className="size-4" aria-hidden />
        </button>
        {Number.isFinite(duration) && (
          <motion.span
            key={`${title}-${detail}`}
            className="absolute bottom-0 left-0 h-[3px] w-full origin-left bg-ink"
            initial={{ scaleX: 1 }}
            animate={{ scaleX: 0 }}
            transition={{ duration: duration / 1000, ease: "linear" }}
            aria-hidden
          />
        )}
      </motion.div>
    </MotionConfig>
  );
}

/** The loader toast: three plates keep loading onto the sleeve. */
function LoaderToast({ label }: { label: string }) {
  return (
    <MotionConfig reducedMotion="user">
      <motion.div role="status" aria-live="polite" aria-busy className={CARD} {...RISE}>
        <Mark kind="busy" />
        <span className="text-sm leading-snug font-bold">{label}</span>
      </motion.div>
    </MotionConfig>
  );
}
