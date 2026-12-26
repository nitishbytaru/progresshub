"use client";

import { useCallback, useSyncExternalStore } from "react";

const CHANGED = "stored-change";
const subscribe = (changed: () => void) => {
  window.addEventListener("storage", changed);
  window.addEventListener(CHANGED, changed);
  return () => {
    window.removeEventListener("storage", changed);
    window.removeEventListener(CHANGED, changed);
  };
};
const read = (key: string) => {
  try {
    return localStorage.getItem(key);
  } catch {
    // Private browsing: nothing is kept, everything still works.
    return null;
  }
};

/** A small thing kept in this browser. Null on the server and until something is saved. */
export function useStored(key: string) {
  const value = useSyncExternalStore(subscribe, () => read(key), () => null);
  const keep = useCallback(
    (v: string) => {
      try {
        localStorage.setItem(key, v);
      } catch {}
      window.dispatchEvent(new Event(CHANGED));
    },
    [key],
  );
  return [value, keep] as const;
}
