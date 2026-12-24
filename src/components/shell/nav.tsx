"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";
import { ChartSpline, Share2, Trophy, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

type NavItem = { href: string; label: string; short: string; icon: LucideIcon };

export const NAV: NavItem[] = [
  { href: "/analytics", label: "Analytics", short: "Analytics", icon: ChartSpline },
  { href: "/leaderboard", label: "Leaderboard", short: "Ranks", icon: Trophy },
  { href: "/share", label: "Share", short: "Share", icon: Share2 },
];

function useActive() {
  const pathname = usePathname();
  return (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));
}

const TOP_TABS = ["/analytics", "/leaderboard", "/share"];

/** Computers: the same capsule of tabs as Fit (components/fit/fit-nav.tsx), in this app's colours. The open one is a white pill. */
export function TopNav() {
  const isActive = useActive();
  return (
    <nav aria-label="Main" className="hidden rounded-full border border-border p-1 lg:flex">
      {TOP_TABS.map((tab) => NAV.find((n) => n.href === tab)!).map(({ href, label, icon: Icon }) => {
        const active = isActive(href);
        return (
          <Link
            key={href}
            href={href}
            data-tour={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
              active ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground",
            )}
          >
            <Icon className="size-4" aria-hidden />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

const PHONE_TABS = ["/analytics", "/share", "/leaderboard"];

/** Phone tabs: three equal ones, the open one in white with a blue icon. Logging is the button above them (LogLauncher). */
export function BottomNav() {
  const isActive = useActive();
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-hairline bg-surface-lowest/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden"
    >
      <ul className="mx-auto grid max-w-md grid-cols-3 max-sm:[body:has([data-logged])_&]:pr-18">
        {PHONE_TABS.map((tab) => NAV.find((n) => n.href === tab)!).map(({ href, short, icon: Icon }) => {
          const active = isActive(href);
          return (
            <li key={href}>
              <Link
                href={href}
                data-tour={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-14 flex-col items-center justify-center gap-1 text-[11px] leading-none font-medium transition-colors",
                  active ? "text-primary" : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Icon className={cn("size-[22px]", active && "text-distance")} strokeWidth={active ? 2.25 : 1.75} />
                {short}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** A `<details>` menu that closes on Escape, on a press outside it, and once one of its links has changed the page. */
export function ClosingDetails({ className, children }: { className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDetailsElement>(null);
  const pathname = usePathname();
  const from = useRef(pathname);
  useEffect(() => {
    // Not on the first run: a tap can open the menu before React has started.
    if (from.current === pathname) return;
    from.current = pathname;
    ref.current?.removeAttribute("open");
  }, [pathname]);
  useEffect(() => {
    const menu = ref.current;
    const outside = (e: PointerEvent) => {
      if (menu?.open && !menu.contains(e.target as Node)) menu.removeAttribute("open");
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || !menu?.open) return;
      menu.removeAttribute("open");
      menu.querySelector("summary")?.focus();
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, []);
  return (
    <details ref={ref} className={className}>
      {children}
    </details>
  );
}

export function MobileTitle() {
  const isActive = useActive();
  const current = NAV.find((n) => isActive(n.href));
  const pathname = usePathname();
  return <span className="text-xs text-subtle">{current?.label ?? (pathname.startsWith("/profile") ? "Profile" : "")}</span>;
}
