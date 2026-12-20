import { ArrowRight } from "lucide-react";
import { CarIcon } from "@/components/progress/race-icons";

/** A takeaway cup with a chequered sleeve. The steam moves on hover (.coffee-card in globals.css). */
function Cup() {
  return (
    <svg viewBox="0 0 200 270" className="coffee-cup h-full w-auto" aria-hidden>
      <defs>
        <pattern id="coffee-chequer" width="24" height="24" patternUnits="userSpaceOnUse">
          <path d="M0 0h24v24H0z" fill="#fff" />
          <path d="M0 0h12v12H0zM12 12h12v12H12z" fill="#000" />
        </pattern>
        <clipPath id="coffee-sleeve">
          <path d="M31 134h138l-7 72H38z" />
        </clipPath>
      </defs>
      <g fill="none" stroke="#000" strokeWidth="9" strokeLinecap="round">
        {[64, 100, 136].map((x) => (
          <path key={x} className="coffee-steam" d={`M${x} 56c-12-11 12-21 0-32s0-13 0-18`} />
        ))}
      </g>
      <path d="M40 72h120l8 20H32z" fill="#000" />
      <path d="M22 90h156v17H22z" fill="#000" />
      <path d="M28 107h144l-15 163H43z" fill="#fff" />
      <path d="M28 107h144l-15 163H43z" fill="none" stroke="#000" strokeWidth="5" />
      <path clipPath="url(#coffee-sleeve)" d="M0 134h200v72H0z" fill="url(#coffee-chequer)" />
    </svg>
  );
}

/**
 * The one full-colour panel on Profile: support the app (user request, 2026-12-20: give it a big space).
 * Website only: Google Play doesn't let the Android app link to outside payments.
 */
export function CoffeeCard() {
  return (
    <section aria-label="Support progresshub" className="card-in">
      <a
        href="https://buymeacoffee.com/thenitishjourney"
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Buy me a coffee (opens in a new tab)"
        className="coffee-card relative flex min-h-80 overflow-hidden rounded-2xl bg-coffee p-5 text-black focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-foreground sm:items-center sm:p-10"
      >
        <span className="relative z-10 flex flex-col items-start justify-between gap-6 sm:gap-9">
          <span className="font-race text-[3.5rem] leading-[0.82] font-extrabold uppercase min-[380px]:text-[4rem] sm:text-[6rem]">
            Buy me
            <br />a coffee
          </span>
          <span className="ml-1.5 flex h-12 -skew-x-12 items-center bg-black px-4 text-white min-[380px]:px-5 sm:h-14 sm:px-7">
            <span className="flex skew-x-12 items-center gap-2.5 text-sm font-bold sm:text-base">
              <CarIcon className="hidden size-5 sm:block" />
              Fuel progresshub
              <ArrowRight className="coffee-go hidden size-4 min-[380px]:block" strokeWidth={2.5} aria-hidden />
            </span>
          </span>
        </span>
        <span className="pointer-events-none absolute right-1 -bottom-5 h-34 min-[380px]:right-4 min-[380px]:-bottom-7 min-[380px]:h-48 sm:right-12 sm:-bottom-8 sm:h-[19.5rem] lg:right-24">
          <Cup />
        </span>
      </a>
    </section>
  );
}
