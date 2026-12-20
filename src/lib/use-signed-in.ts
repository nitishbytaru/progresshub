"use client";

import { useSyncExternalStore } from "react";

/**
 * Whether this browser holds a login cookie right now. Only a hint for static pages: the proxy still decides who gets in.
 * Supabase splits long sessions into `.0`, `.1`…; the sign-in helper cookie (`…-code-verifier`) doesn't count.
 */
export const hasLoginCookie = () => /(?:^|;\s*)sb-[^=;]+-auth-token(?:\.\d+)?=/.test(document.cookie);

const subscribeNothing = () => () => {};

/** Signed out on the server and while hydrating, then what the cookie says. */
export const useSignedIn = () => useSyncExternalStore(subscribeNothing, hasLoginCookie, () => false);
