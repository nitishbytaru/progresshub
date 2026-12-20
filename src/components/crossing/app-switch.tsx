import type { ReactNode } from "react";
import { ArrowLeftRight } from "lucide-react";
import { BrandMark } from "@/components/shell/brand";
import { cn } from "@/lib/utils";
import { CrossLink } from "./cross-link";
import type { App } from "./scene";

const NAME: Record<App, string> = { x: "X", fit: "FIT" };

type Props = {
  on: App;
  /** On X, the way into Fit. On Fit, the X site: the switch opens its app, not the landing page at its main address. */
  href: string;
  className?: string;
  /** Type for the app's word: each app has its own display face. */
  wordClassName: string;
  /** Sits under the name. */
  children?: ReactNode;
};

/**
 * The logo and name in both headers, and the way to the other app: "progresshub X" and "progresshub FIT" are one link.
 * The arrows say it switches; on hover, focus and the way out the last word changes to the app it opens (crossing.css).
 */
export function AppSwitch({ on, href, className, wordClassName, children }: Props) {
  const to: App = on === "x" ? "fit" : "x";
  const label = `Switch to ${on === "x" ? "Fit" : "X"}`;
  return (
    <CrossLink
      to={to}
      href={on === "fit" ? `${href.replace(/\/$/, "")}/analytics` : href}
      aria-label={`progresshub ${NAME[on]}. ${label}`}
      title={label}
      data-tour="switch"
      className={cn(
        "app-switch flex min-h-11 w-fit shrink-0 items-center gap-2 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:gap-2.5",
        className,
      )}
    >
      <BrandMark className="size-7 shrink-0 sm:size-8" />
      <span className="flex flex-col gap-1">
        <span className="flex items-baseline leading-none font-bold tracking-[-0.02em]">
          progresshub
          <span className={cn("app-words ml-1 leading-[0.8]", wordClassName)}>
            <span className="app-word">{NAME[on]}</span>
            <span className="app-word">{NAME[to]}</span>
          </span>
        </span>
        {children}
      </span>
      <span className="app-swap grid size-7 shrink-0 place-items-center rounded-md border border-current/25">
        <ArrowLeftRight className="size-3.5" strokeWidth={2.25} aria-hidden />
      </span>
    </CrossLink>
  );
}
