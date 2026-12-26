"use client";

import { useLayoutEffect, useRef, useState } from "react";

/** The width of an element in pixels, 0 until it is on the page. For drawings that must keep their proportions. */
export function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const seen = new ResizeObserver(([e]) => setWidth(e.contentRect.width));
    seen.observe(el);
    return () => seen.disconnect();
  }, []);
  return [ref, width] as const;
}
