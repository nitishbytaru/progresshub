"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import { Apple, ArrowRight, ChartNoAxesColumn, Dumbbell, Flag, MessageSquare, Trophy, type LucideIcon } from "lucide-react";
import { BrandMark } from "@/components/shell/brand";
import { HUB_R, HUB_SEAM, PLATES, TYRE, type HubShape } from "@/lib/hub-wheel";
import { useSignedIn } from "@/lib/use-signed-in";

const noChange = () => () => {};
/** The port when running on this computer, or null on the live site. */
const localPort = () => {
  const { hostname, port } = window.location;
  return hostname === "localhost" || hostname === "127.0.0.1" || hostname.endsWith(".localhost") ? port || "3000" : null;
};

/**
 * Chooser at progresshub.space: one big wheel cut in two. The left half is a racing tyre and opens X, the right half is a
 * stack of bumper plates and opens Fit. The tyre rolls in, the plates drop on; pointing at a half turns it.
 */
export default function HubPage() {
  const port = useSyncExternalStore(noChange, localPort, () => null);
  const host = (name: string) => (port ? `http://${name}.localhost:${port}` : `https://${name}.progresshub.space`);
  // Signed in, the X door opens the app; its main address is the landing page.
  const x = `${host("x")}${useSignedIn() ? "/analytics" : "/"}`;

  return (
    <main className="hub flex min-h-dvh w-full flex-col overflow-hidden px-4 py-5 text-white sm:px-8">
      <h1 className="flex items-center gap-2.5 text-lg font-bold tracking-[-0.02em]">
        <BrandMark className="size-8" /> progresshub
      </h1>
      <div className="hub-doors m-auto pt-5 [@media(max-height:480px)]:pt-1">
        <a href={x} className="hub-door hub-x">
          <h2 className="hub-title font-race font-extrabold">Grow <br />on X.</h2>
          <Half id="tyre" art={TYRE} side={-1} />
          <Facts say="Daily gains, the road to 500K and the leaderboard." items={[[ChartNoAxesColumn, "Gains"], [Flag, "500K"], [Trophy, "Ranks"]]} />
          <Open className="rounded-md bg-white">Open X</Open>
        </a>
        <a href={host("fit")} className="hub-door hub-fit text-chalk">
          <h2 className="hub-title font-display font-bold">Get <br />fit.</h2>
          <Half id="plates" art={PLATES} side={1} />
          <Facts say="Workouts, food and an AI coach." items={[[Dumbbell, "Gym"], [Apple, "Food"], [MessageSquare, "Coach"]]} />
          <Open className="rounded-full bg-chalk">Open Fit</Open>
        </a>
      </div>
    </main>
  );
}

/** Half a wheel, cut along the leaning seam. The cut stays still while the wheel turns behind it. */
function Half({ id, art, side }: { id: string; art: HubShape[]; side: -1 | 1 }) {
  const far = HUB_R + 10;
  const lean = Math.tan((HUB_SEAM * Math.PI) / 180) * far;
  const gap = side * 5;
  return (
    <svg viewBox={side < 0 ? `${-HUB_R} ${-HUB_R} ${HUB_R} ${HUB_R * 2}` : `0 ${-HUB_R} ${HUB_R} ${HUB_R * 2}`} className="hub-half" aria-hidden>
      <clipPath id={id}>
        <path d={`M${side * far} ${-far}L${lean + gap} ${-far}L${-lean + gap} ${far}L${side * far} ${far}Z`} />
      </clipPath>
      <g clipPath={`url(#${id})`}>
        <g className="hub-turn">
          {art.map((s) => (
            <path key={s.d} d={s.d} fill={s.fill ?? "none"} stroke={s.stroke} strokeWidth={s.w} />
          ))}
        </g>
      </g>
    </svg>
  );
}

/** What is inside, as pictures: one icon and one word each. */
const Facts = ({ say, items }: { say: string; items: [LucideIcon, string][] }) => (
  <span className="hub-facts flex justify-between text-sm text-white/70 lg:text-base">
    <span className="sr-only">{say}</span>
    {items.map(([Icon, label]) => (
      <span key={label} aria-hidden className="flex flex-col items-center gap-1.5">
        <Icon className="size-5 lg:size-6" /> {label}
      </span>
    ))}
  </span>
);

const Open = ({ className, children }: { className: string; children: ReactNode }) => (
  <span className={`hub-open flex h-13 items-center justify-center gap-2 text-base font-bold text-night lg:h-14 lg:text-lg ${className}`}>
    {children} <ArrowRight className="hub-arrow size-4" aria-hidden />
  </span>
);
