import Link from "next/link";
import { UserRound } from "lucide-react";
import { AppSwitch } from "@/components/crossing/app-switch";
import { FitNav } from "./fit-nav";

/** The X app itself: progresshub.space is the chooser. */
const X_URL = process.env.NEXT_PUBLIC_FIT_URL?.replace("//fit.", "//x.").replace(/\/$/, "") ?? "http://localhost:3000";

/** The logo, which switches to the X app, which page (tabs, md+), and Me alone on the right. The X header has the same order. */
export function FitHeader() {
  return (
    <header className="flex h-16 items-center justify-between gap-3 lg:grid lg:grid-cols-[1fr_auto_1fr]">
      <AppSwitch on="fit" href={`${X_URL}/`} className="text-base text-ink" wordClassName="font-display text-xl tracking-[0.04em]" />
      <FitNav />
      <Link
        href="/me"
        aria-label="Me: profile and settings"
        className="grid size-11 shrink-0 place-items-center rounded-full border border-outline text-ink-variant transition-colors hover:bg-hover hover:text-ink lg:justify-self-end"
      >
        <UserRound className="size-[18px]" aria-hidden />
      </Link>
    </header>
  );
}
