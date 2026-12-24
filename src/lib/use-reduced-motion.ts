"use client";

import { useSyncExternalStore } from "react";

const query = "(prefers-reduced-motion: reduce)";
const subscribe = (changed: () => void) => {
  const m = window.matchMedia(query);
  m.addEventListener("change", changed);
  return () => m.removeEventListener("change", changed);
};

/**
 * Whether the visitor asked for less motion. Unlike Motion's own hook it says "no" on the server and on the first
 * browser render, so both draw the same page (React error #418 otherwise), and answers right after.
 */
export const useReducedMotion = () => useSyncExternalStore(subscribe, () => window.matchMedia(query).matches, () => false);
