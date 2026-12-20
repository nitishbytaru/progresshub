import { ArrowRight } from "lucide-react";

/** One takeaway cup on its side, lid out, a bean on the sleeve. */
function Cup() {
  return (
    <g stroke="#000" strokeWidth="6" strokeLinejoin="round">
      <path d="M196 72 56 48v164l140-24z" fill="#fff" />
      <path d="M160 66 94 55v150l66-11z" fill="#000" />
      <path d="M36 36h22v188H36zM16 54h20v152H16z" fill="#000" />
      <g stroke="none" transform="rotate(24 127 130)">
        <ellipse cx="127" cy="130" rx="18" ry="27" fill="var(--coffee)" />
        <path d="M127 103c-13 18 13 34 0 54" fill="none" stroke="#000" strokeWidth="5" />
      </g>
    </g>
  );
}

/**
 * Buy the developer a coffee, the one full-colour panel in Fit (user request, 2026-12-20): a dumbbell made of two
 * takeaway cups; pointing at it does a rep. Website only: Google Play doesn't let the Android app link
 * to outside payments.
 */
export function CoffeeCard() {
  return (
    <section aria-label="Support progresshub" className="card-in" style={{ "--card-i": 1 } as React.CSSProperties}>
      <a
        href="https://buymeacoffee.com/thenitishjourney"
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Buy the developer a coffee (opens in a new tab)"
        className="coffee-card grid items-center gap-5 overflow-hidden rounded-3xl bg-coffee p-6 text-black focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring sm:p-10 md:grid-cols-2 md:gap-8 lg:px-14"
      >
        <span className="font-display text-[3.25rem] leading-[0.84] font-extrabold tracking-[-0.01em] uppercase min-[380px]:text-[4.25rem] sm:text-[4.75rem] lg:text-[5.5rem]">
          Buy the
          <br />developer
          <br />a coffee
        </span>
        <svg viewBox="0 0 540 320" className="w-full overflow-visible md:row-span-2" aria-hidden>
          <g className="coffee-bell">
            <g transform="rotate(-12 270 160) translate(0 30)">
              <path d="M190 108h160v44H190z" fill="#fff" stroke="#000" strokeWidth="6" />
              <path d="m216 148 20-36m4 36 20-36m4 36 20-36m4 36 20-36m4 36 20-36" stroke="#000" strokeWidth="4" />
              <Cup />
              <g transform="translate(540 0) scale(-1 1)">
                <Cup />
              </g>
            </g>
          </g>
        </svg>
        <span className="inline-flex h-14 w-fit items-center gap-2.5 rounded-full bg-black px-7 text-base font-bold text-white md:self-start">
          Fuel progresshub <ArrowRight className="coffee-go size-5" strokeWidth={2.5} aria-hidden />
        </span>
      </a>
    </section>
  );
}
