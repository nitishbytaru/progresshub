"use client";

import { useLayoutEffect } from "react";
import { hasLoginCookie } from "@/lib/use-signed-in";

/**
 * For pages that are drawn differently signed in and signed out. The proxy picks the right one, but it is never asked
 * when the browser shows a copy it already has: the Back button, another tab, a link loaded ahead of time. So the page
 * compares itself with the login cookie whenever it is shown, and loads again if the server agrees it is out of date.
 */
export function SessionGuard({ signedIn = false }: { signedIn?: boolean }) {
  useLayoutEffect(() => {
    let asking = false;
    const root = document.documentElement;

    const check = async () => {
      if (asking || document.visibilityState === "hidden" || hasLoginCookie() === signedIn) return;
      asking = true;
      root.style.visibility = "hidden"; // Never show the old buttons or the form while asking.
      // The proxy sends signed-in visitors away from /login, so a redirect means signed in.
      const answer = await fetch("/login", { method: "HEAD", redirect: "manual", cache: "no-store" }).catch(() => null);
      if (answer && (answer.type === "opaqueredirect") !== signedIn) return window.location.reload();
      root.style.visibility = "";
      asking = false;
    };

    void check();
    window.addEventListener("pageshow", check);
    window.addEventListener("focus", check);
    document.addEventListener("visibilitychange", check);
    return () => {
      root.style.visibility = "";
      window.removeEventListener("pageshow", check);
      window.removeEventListener("focus", check);
      document.removeEventListener("visibilitychange", check);
    };
  }, [signedIn]);

  return null;
}
