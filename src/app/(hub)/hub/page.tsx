"use client";

import { useSyncExternalStore, type CSSProperties } from "react";
import { ArrowRight, Moon } from "lucide-react";
import { CarIcon } from "@/components/progress/race-icons";
import { BrandMark } from "@/components/shell/brand";
import { fmtCompact } from "@/lib/format";
import { PLATE } from "@/lib/fit-units";
import { HUB_BEST, HUB_GAIN, HUB_GYM, HUB_WEEK } from "@/lib/hub-week";
import { useSignedIn } from "@/lib/use-signed-in";

const LAP = { best: "bg-lap-best", faster: "bg-lap-faster", slower: "bg-lap-slower" };

const noChange = () => () => {};
/** The port when running on this computer, or null on the live site. */
const localPort = () => {
  const { hostname, port } = window.location;
  return hostname === "localhost" || hostname === "127.0.0.1" || hostname.endsWith(".localhost") ? port || "3000" : null;
};

const row = "hub-row flex items-center";
const at = (i: number) => ({ "--i": i }) as CSSProperties;

/**
 * Chooser at progresshub.space: one sample week, read from both sides. The days run down the middle; each grows an
 * impressions bar towards X and hangs its gym plates towards Fit. Each side is one link to its product.
 */
export default function HubPage() {
  const port = useSyncExternalStore(noChange, localPort, () => null);
  const host = (name: string) => (port ? `http://${name}.localhost:${port}` : `https://${name}.progresshub.space`);
  // Signed in, the X door opens the app; its main address is the landing page.
  const x = `${host("x")}${useSignedIn() ? "/analytics" : "/"}`;

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[1200px] flex-col px-4 py-5 text-white sm:px-8 lg:py-8">
      <p className="flex items-center gap-2.5 text-lg font-bold tracking-[-0.02em]">
        <BrandMark className="size-8" /> progresshub
      </p>

      <div className="my-auto py-5 lg:py-8">
        <h1 className="leading-[0.9] uppercase lg:grid lg:grid-cols-2 lg:gap-x-24">
          <span className="block font-race text-[clamp(3.75rem,19vw,6rem)] font-extrabold lg:text-[6.5rem]">Grow on X.</span>{" "}
          <span className="block font-display text-[clamp(3.75rem,19vw,6rem)] font-bold text-chalk lg:text-[6.5rem]">Get fit.</span>
        </h1>
        <p className="mt-3 text-base text-white/70 lg:mt-4">Two daily logs, one account. A sample week:</p>

        <div className="hub-board relative mt-5 grid grid-cols-2 lg:mt-8">
          <a href={x} className="hub-door group flex flex-col rounded-lg pr-7 lg:pr-12">
            <Total value={`+${fmtCompact(HUB_GAIN)}`} label="impressions" className="font-race font-extrabold" />
            <span role="img" aria-label={`Impressions gained each day: ${HUB_WEEK.map((d) => `${d.day} ${fmtCompact(d.gain)}`).join(", ")}`} className="block">
              {HUB_WEEK.map((d, i) => (
                <span key={d.day} className={`${row} justify-end gap-2.5 lg:gap-4`} style={at(i)}>
                  <span className="hub-label font-race text-lg font-extrabold tabular-nums lg:text-2xl">{fmtCompact(d.gain)}</span>
                  <span className="flex h-[68%] -skew-x-12" style={{ width: `${(d.gain / HUB_BEST) * 68}%` }}>
                    <span className={`hub-bar flex size-full items-center ${LAP[d.lap]}`}>
                      {i === HUB_WEEK.length - 1 && <CarIcon className="ml-1 size-6 -scale-x-100 -skew-x-12 text-night lg:ml-2 lg:size-8" />}
                    </span>
                  </span>
                </span>
              ))}
            </span>
            <Door button="Open X" note="Daily gains, 500K date and leaderboard." className="rounded-md bg-white" />
          </a>

          <a href={host("fit")} className="hub-door hub-fit group flex flex-col rounded-lg pl-7 text-chalk lg:pl-12">
            <Total value={String(HUB_GYM)} label="gym days" className="font-display font-bold" />
            <span role="img" aria-label={`Trained each day: ${HUB_WEEK.map((d) => `${d.day} ${d.muscles.join(" and ") || "rest"}`).join(", ")}`} className="block">
              {HUB_WEEK.map((d, i) => (
                <span key={d.day} className={`${row} gap-2.5 lg:gap-4`} style={at(i)}>
                  {d.muscles.length ? (
                    <>
                      <span className="flex h-full items-center">
                        <span className="h-1/2 w-1.5 rounded-sm bg-steel lg:h-[64%] lg:w-2.5" />
                        {d.muscles.map((m) => (
                          <span key={m} className="hub-plate ml-0.5 h-[84%] w-4 rounded-[5px] sm:w-7 lg:h-[88%] lg:w-11 lg:rounded-lg" style={{ background: PLATE[m].fill }} />
                        ))}
                        <span className="h-1.5 w-3 rounded-r-sm bg-steel sm:w-8 lg:w-16" />
                      </span>
                      <span className="hub-label flex flex-col text-[13px] leading-[1.15] font-semibold capitalize lg:flex-row lg:gap-x-1.5 lg:text-lg">
                        {d.muscles.map((m, k) => (
                          <span key={m}>
                            {m}
                            {k < d.muscles.length - 1 && <span className="max-lg:hidden">,</span>}
                          </span>
                        ))}
                      </span>
                    </>
                  ) : (
                    <span className="hub-label flex items-center gap-2 text-[13px] text-chalk-dim lg:text-base">
                      <Moon className="size-4 lg:size-5" aria-hidden /> Rest
                    </span>
                  )}
                </span>
              ))}
            </span>
            <Door button="Open Fit" note="Weight, sets, food and Dumbo, your AI coach." className="rounded-full bg-chalk" />
          </a>

          <span aria-hidden className="hub-days pointer-events-none absolute left-1/2 w-12 -translate-x-1/2">
            {HUB_WEEK.map((d) => (
              <span key={d.day} className="hub-row grid place-items-center text-sm font-bold text-white/70 lg:text-base">{d.day}</span>
            ))}
          </span>
        </div>
      </div>
    </main>
  );
}

const Total = ({ value, label, className }: { value: string; label: string; className: string }) => (
  <span className="hub-total flex flex-col gap-1 lg:flex-row lg:items-baseline lg:gap-2.5">
    <span className={`text-[2.75rem] leading-none tabular-nums lg:text-6xl ${className}`}>{value}</span>
    <span className="text-sm text-white/70 lg:text-base">{label}</span>
  </span>
);

const Door = ({ button, note, className }: { button: string; note: string; className: string }) => (
  <>
    <span className="mt-3 mb-4 text-sm lg:mt-4 lg:mb-5 leading-snug text-white/70 lg:text-base">{note}</span>
    <span className={`mt-auto flex h-13 w-full items-center justify-center gap-2 text-base font-bold text-night lg:h-14 lg:text-lg ${className}`}>
      {button} <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
    </span>
  </>
);
