"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { useReduced } from "@/components/landing/motion-bits";
import { Button } from "@/components/ui/button";
import { BrandMark } from "@/components/shell/brand";
import { cn } from "@/lib/utils";
import { finishTutorial } from "./tour-actions";
import { ConnectDemo, DeadlineDemo, LeaderboardDemo, LogDemo, RoadDemo, ShareDemo, SwitchDemo } from "./tour-demos";

export const TOUR_EVENT = "progresshub:tour";

const SEEN_KEY = "progresshub-tutorial-done";
const EASE = [0.16, 1, 0.3, 1] as const;
/** How long a new creator uses the app before the tour is offered. */
const OFFER_AFTER_MS = 10_000;

type Step = { href: string; /** What to point at, when it isn't the page's own tab. */ spot?: string; title: string; tags: string[]; meaning: string; Demo: () => React.ReactNode };
const STEPS: Step[] = [
  { href: "/analytics", spot: "log", title: "Log daily", tags: ["once a day"], meaning: "This button saves your X analytics total, once a day. It shows a tick when today is logged.", Demo: LogDemo },
  { href: "/analytics", title: "Watch your road", tags: ["to 500K"], meaning: "Analytics shows how far you are on the road to 500K, and your gain each day.", Demo: RoadDemo },
  { href: "/analytics", title: "Beat a deadline", tags: ["in Analytics"], meaning: "Pick a day at the end of Analytics, and your pace races the pace that day needs.", Demo: DeadlineDemo },
  { href: "/leaderboard", title: "Climb ranks", tags: [], meaning: "Every creator racing to 500K.", Demo: LeaderboardDemo },
  { href: "/share", title: "Post on X", tags: [], meaning: "Pick a card and post it to X.", Demo: ShareDemo },
  { href: "/share", spot: "switch", title: "Switch to Fit", tags: ["one login"], meaning: "Press the logo to go to the Fit app for your training and food. Press it there to come back.", Demo: SwitchDemo },
  { href: "/profile", title: "Log by chat", tags: ["in Profile"], meaning: "Link Telegram in your profile for reminders and logging.", Demo: ConnectDemo },
];

type Mode = "first" | "replay";
type Box = { left: number; top: number; width: number; height: number };

const subscribeNothing = () => () => {};
const readSeen = (key: string) => {
  try {
    return localStorage.getItem(key) === "1";
  } catch {
    return false;
  }
};

/** The visible element a step points at: a nav tab (the top bar and the phone tab bar each have one), the account menu, the log button or the logo that switches apps. */
function findSpot(spot: string): Box | null {
  for (const el of document.querySelectorAll<HTMLElement>(`[data-tour="${spot}"]`)) {
    const r = el.getBoundingClientRect();
    if (r.width === 0) continue;
    // Pad around the tab, but keep the whole ring on screen for tabs at the viewport's edge.
    const left = Math.max(2, r.left - 4);
    const top = Math.max(2, r.top - 4);
    return { left, top, width: Math.min(innerWidth - 2, r.right + 4) - left, height: Math.min(innerHeight - 2, r.bottom + 4) - top };
  }
  return null;
}

/**
 * The guided tour. New creators aren't dropped into it: after 10 seconds in the app they get a
 * small "Want a quick tour?" prompt. Yes plays it; Skip (or finishing it) records it on the account.
 * Profile → Replay tutorial plays it any time.
 */
export function Tour({ offerFor }: { offerFor: string | null }) {
  const router = useRouter();
  const pathname = usePathname();
  const reduced = useReduced();
  const seenKey = `${SEEN_KEY}:${offerFor}`;
  const seen = useSyncExternalStore(subscribeNothing, () => readSeen(seenKey), () => false);
  const [mode, setMode] = useState<Mode | null>(null);
  const [offering, setOffering] = useState(false);
  // Where the creator was when they said yes; the tour returns them there.
  const returnTo = useRef("/analytics");
  const [step, setStep] = useState(0);
  const [box, setBox] = useState<Box | null>(null);
  const [viewport, setViewport] = useState({ width: 0, height: 0 });
  const [cardHeight, setCardHeight] = useState(0);
  const cardRef = useRef<HTMLDivElement>(null);

  const active = mode !== null && !(mode === "first" && seen);
  const current: Step = STEPS[step];
  const spot = current.spot ?? current.href;

  useEffect(() => {
    const replay = () => {
      setStep(0);
      setMode("replay");
    };
    window.addEventListener(TOUR_EVENT, replay);
    return () => window.removeEventListener(TOUR_EVENT, replay);
  }, []);

  /** Remembers the tour as taken or declined, so it's never offered again. */
  const markDone = useCallback(() => {
    try {
      localStorage.setItem(seenKey, "1");
    } catch {
      // Storage blocked: the account flag below still records it.
    }
    void finishTutorial();
  }, [seenKey]);

  // Offer the tour once the creator has spent 10 seconds in the app (the timer survives page changes).
  useEffect(() => {
    if (!offerFor || seen) return;
    const timer = setTimeout(() => setOffering(true), OFFER_AFTER_MS);
    return () => clearTimeout(timer);
  }, [offerFor, seen]);

  const acceptOffer = () => {
    returnTo.current = pathname;
    setOffering(false);
    setStep(0);
    setMode("first");
  };
  const declineOffer = () => {
    setOffering(false);
    markDone();
  };

  const close = useCallback(() => {
    router.replace(mode === "replay" ? "/profile" : returnTo.current);
    if (mode === "first") markDone();
    setMode(null);
    setBox(null);
  }, [markDone, mode, router]);

  // Show each step's real page behind the spotlight.
  useEffect(() => {
    if (active) router.replace(current.href);
  }, [active, current.href, router]);

  // Polled rather than event-driven: nav tabs stream in and move as the page loads.
  useEffect(() => {
    if (!active) return;
    const measure = () => {
      setViewport((v) => (v.width === innerWidth && v.height === innerHeight ? v : { width: innerWidth, height: innerHeight }));
      setCardHeight(cardRef.current?.offsetHeight ?? 0);
      const next = findSpot(spot);
      if (next) setBox((b) => (b && b.left === next.left && b.top === next.top && b.width === next.width && b.height === next.height ? b : next));
    };
    const first = setTimeout(measure, 0);
    const timer = setInterval(measure, 250);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, [active, spot]);

  useEffect(() => {
    if (!active) return;
    // The header scrolls away with the page, and some steps point at it.
    window.scrollTo({ top: 0, behavior: "instant" });
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [active]);

  const next = useCallback(() => {
    if (step === STEPS.length - 1) close();
    else setStep(step + 1);
  }, [close, step]);
  const back = useCallback(() => setStep((s) => Math.max(0, s - 1)), []);

  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      else if (e.key === "ArrowRight") next();
      else if (e.key === "ArrowLeft") back();
      else if (e.key === "Tab") {
        const buttons = [...(cardRef.current?.querySelectorAll<HTMLElement>("button:not(:disabled)") ?? [])];
        const at = buttons.indexOf(document.activeElement as HTMLElement);
        e.preventDefault();
        buttons[(at + (e.shiftKey ? -1 : 1) + buttons.length) % buttons.length]?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active, back, close, next]);

  const ready = active && box !== null;
  // Back disables itself on the first step, so focus has to move off it.
  const atStart = step === 0;
  useEffect(() => {
    if (ready) cardRef.current?.querySelector<HTMLElement>("[data-tour-next]")?.focus();
  }, [ready, atStart]);

  if (offering && !active && !seen) return <TourOffer onYes={acceptOffer} onSkip={declineOffer} reduced={reduced} />;
  if (!ready || !box) return null;

  const spring = reduced ? { duration: 0 } : { type: "spring" as const, stiffness: 260, damping: 30 };
  const desktop = viewport.width >= 1024;
  // Something in the top bar gets the card under it; the rest get it beside (computers) or above (phones).
  const below = box.top < 120 ? { top: box.top + box.height + 14 } : null;
  const card = below
    ? { ...below, left: desktop ? Math.min(Math.max(16, box.left + box.width / 2 - 170), viewport.width - 356) : 16 }
    : desktop
    ? { left: box.left > viewport.width / 2 ? box.left - 360 : box.left + box.width + 20, top: Math.min(Math.max(16, box.top + box.height / 2 - cardHeight / 2), viewport.height - cardHeight - 16) }
    : { left: 16, top: box.top - cardHeight - 14 };
  // Short screens (a phone on its side): keep the whole card, with its buttons, inside the window.
  card.top = Math.max(12, Math.min(card.top, viewport.height - cardHeight - 12));

  return (
    <div className="fixed inset-0 z-[60]">
      {/* Absorbs clicks so the page behind can't be used mid-tutorial. */}
      <div className="absolute inset-0" aria-hidden />

      <motion.div
        aria-hidden
        className="pointer-events-none absolute rounded-xl border-2 border-tour"
        style={{ boxShadow: "0 0 0 200vmax rgb(0 0 0 / 0.82)" }}
        initial={false}
        animate={box}
        transition={spring}
      >
        {!reduced && (
          <motion.span
            className="absolute -inset-0.5 rounded-xl border-2 border-tour"
            animate={{ scale: [1, 1.14], opacity: [0.9, 0] }}
            transition={{ duration: 1.3, repeat: Infinity, ease: "easeOut" }}
          />
        )}
      </motion.div>

      <motion.div
        ref={cardRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="tour-title"
        aria-describedby="tour-meaning"
        className={cn("absolute rounded-2xl border border-border bg-background p-4", desktop ? "w-[340px]" : "w-[calc(100vw-2rem)] max-w-md")}
        initial={false}
        animate={{ ...card, opacity: cardHeight ? 1 : 0 }}
        transition={spring}
      >
        <div className="flex items-center justify-between gap-3">
          <span className="flex items-center gap-1.5" role="img" aria-label={`Step ${step + 1} of ${STEPS.length}`}>
            <BrandMark className="mr-1.5 size-5" />
            {STEPS.map((s, i) => (
              <span key={s.title} className={cn("h-1.5 rounded-full transition-all", i === step ? "w-5 bg-tour" : i < step ? "w-1.5 bg-foreground" : "w-1.5 bg-surface-highest")} />
            ))}
          </span>
          <button type="button" onClick={close} className="-my-2 -mr-2 h-11 rounded-md px-3 text-sm font-semibold text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-primary">
            Skip
          </button>
        </div>

        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={current.title} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: reduced ? 0 : 0.18, ease: EASE }}>
            <div aria-hidden className="mt-3 h-[150px] overflow-hidden rounded-xl border border-hairline">
              <current.Demo />
            </div>
            <div className="mt-3 flex items-center justify-between gap-3">
              <h2 id="tour-title" className="text-lg font-bold tracking-[-0.015em]">
                {current.title}
              </h2>
              {current.tags.length > 0 && (
                <span className="flex gap-1.5" aria-hidden>
                  {current.tags.map((tag) => (
                    <span key={tag} className="rounded-md border border-hairline px-2 py-0.5 font-mono text-xs text-muted-foreground">
                      {tag}
                    </span>
                  ))}
                </span>
              )}
            </div>
          </motion.div>
        </AnimatePresence>
        <p id="tour-meaning" aria-live="polite" className="sr-only">
          {current.meaning}
        </p>

        <div className="mt-4 flex gap-2">
          <Button
            variant="outline"
            onClick={back}
            disabled={step === 0}
            className="h-11 flex-1 border-border bg-transparent text-sm font-semibold text-foreground hover:bg-hover dark:border-border dark:bg-transparent dark:hover:bg-hover"
          >
            Back
          </Button>
          <Button data-tour-next onClick={next} className="h-11 flex-1 border-primary bg-primary bg-clip-border text-sm font-semibold text-primary-foreground hover:bg-primary-hover active:bg-primary-pressed">
            {step === STEPS.length - 1 ? "Done" : "Next"}
          </Button>
        </div>
      </motion.div>
    </div>
  );
}

/** The small corner prompt: take the tour or skip it for good. Sits above the phone tab bar. */
function TourOffer({ onYes, onSkip, reduced }: { onYes: () => void; onSkip: () => void; reduced: boolean }) {
  const yesRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onSkip();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onSkip]);

  return (
    <motion.div
      role="dialog"
      aria-labelledby="tour-offer-title"
      aria-describedby="tour-offer-meaning"
      className="fixed inset-x-4 bottom-36 z-[60] rounded-2xl border border-primary/40 bg-background p-4 shadow-[0_16px_40px_#000000cc] sm:inset-x-auto sm:right-6 lg:right-8 lg:bottom-28 sm:w-[320px]"
      initial={reduced ? false : { opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduced ? 0 : 0.3, ease: EASE }}
      onAnimationComplete={() => yesRef.current?.focus({ preventScroll: true })}
    >
      <div className="flex items-center gap-2.5">
        <BrandMark className="size-6" />
        <h2 id="tour-offer-title" className="text-base font-bold tracking-[-0.015em]">
          Want a quick tour?
        </h2>
        <span className="ml-auto rounded-md border border-hairline px-2 py-0.5 font-mono text-xs text-muted-foreground" aria-hidden>
          {STEPS.length} steps
        </span>
      </div>
      <p id="tour-offer-meaning" className="sr-only">
        A short walkthrough of logging, analytics, deadlines, the leaderboard, sharing, the Fit app and Telegram.
      </p>
      <div className="mt-4 flex gap-2">
        <Button
          variant="outline"
          onClick={onSkip}
          className="h-11 flex-1 border-border bg-transparent text-sm font-semibold text-foreground hover:bg-hover dark:border-border dark:bg-transparent dark:hover:bg-hover"
        >
          Skip
        </Button>
        <Button
          ref={yesRef}
          onClick={onYes}
          className="h-11 flex-1 border-primary bg-primary bg-clip-border text-sm font-semibold text-primary-foreground hover:bg-primary-hover active:bg-primary-pressed"
        >
          Yes, show me
        </Button>
      </div>
    </motion.div>
  );
}
