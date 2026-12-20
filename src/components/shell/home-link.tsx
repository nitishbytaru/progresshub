"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useSignedIn } from "@/lib/use-signed-in";

/** "Go home" on the error pages: the app when signed in, the landing page when not. */
export function HomeLink({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <Link href={useSignedIn() ? "/analytics" : "/"} className={className}>
      {children}
    </Link>
  );
}

/** The way in on the public creator pages: "Track your own" to sign up, "My race" for someone who already has one. */
export function StartLink({ className, children }: { className?: string; children?: ReactNode }) {
  const signedIn = useSignedIn();
  return (
    <Link href={signedIn ? "/analytics" : "/login"} className={className}>
      {signedIn ? "My race" : "Track your own"}
      {children}
    </Link>
  );
}
