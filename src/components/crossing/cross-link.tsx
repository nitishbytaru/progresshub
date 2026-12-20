"use client";

import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Scene, type App } from "./scene";

/** When the last plate has landed and nothing of the old page shows, so the browser can leave it. */
const COVERED_MS = 500;
/** If the other app can't be reached, uncover the page again. */
const GIVE_UP_MS = 12_000;

type Props = { to: App; href: string; children: ReactNode; className?: string; "aria-label"?: string; title?: string };

/** A link to the other app that covers the screen on the way out, with its sound. Plain link when motion is reduced. */
export function CrossLink({ to, href, children, ...rest }: Props) {
  const [leaving, setLeaving] = useState(false);
  const sound = useRef<HTMLAudioElement | null>(null);

  // Coming back with the Back button can restore this page exactly as it was left: covered.
  useEffect(() => {
    if (!leaving) return;
    const uncover = () => setLeaving(false);
    // `pageshow` also fires when a page first finishes loading, which must not cancel a trip already started.
    const restored = (e: PageTransitionEvent) => {
      if (e.persisted) uncover();
    };
    // A full page load on purpose: the other app is another site.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    const go = setTimeout(() => window.location.assign(`${href}#crossing`), COVERED_MS);
    const giveUp = setTimeout(uncover, GIVE_UP_MS);
    window.addEventListener("pageshow", restored);
    return () => {
      clearTimeout(go);
      clearTimeout(giveUp);
      window.removeEventListener("pageshow", restored);
    };
  }, [leaving, href]);

  const load = () => {
    if (sound.current) return;
    sound.current = new Audio(`/sounds/to-${to}.wav`);
    sound.current.volume = 0.6;
  };

  const leave = (e: MouseEvent) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    e.preventDefault();
    if (leaving) return;
    load();
    // The browser may refuse to play; the trip goes on without sound.
    sound.current?.play().catch(() => undefined);
    setLeaving(true);
  };

  return (
    <>
      <a href={href} data-leaving={leaving || undefined} onClick={leave} onPointerEnter={load} onFocus={load} {...rest}>
        {children}
      </a>
      {leaving && createPortal(<Scene to={to} className="cross-in" />, document.body)}
    </>
  );
}
