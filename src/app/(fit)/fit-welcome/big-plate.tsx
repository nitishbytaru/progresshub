import type { ReactNode } from "react";
import { HUB_R, PLATES } from "@/lib/hub-wheel";

/**
 * A bumper plate seen face on, with its number printed either side of the hole, as on a real one. The rim lettering turns
 * as the page scrolls. `children` are the chips lying on it.
 */
export function BigPlate({ id, side, fill, ink, rim, left, right, say, children }: { id: string; side: "left" | "right"; fill: string; ink: string; /** Lettering along the top and the bottom of the rim. */ rim: [string, string]; left: string; right: string; /** What the picture shows, for screen readers. */ say: string; children: ReactNode }) {
  const groove = "rgb(0 0 0 / 0.3)";
  return (
    <div role="img" aria-label={say} className="big-plate mx-auto" data-side={side}>
      <svg viewBox="-300 -300 600 600" className="block size-full" aria-hidden>
        <circle r={299} fill={fill} />
        <circle r={295} fill="none" stroke={groove} strokeWidth={8} />
        <circle r={214} fill="none" stroke={groove} strokeWidth={5} />
        <g className="plate-turn font-display font-bold" fill={ink} fontSize={44} letterSpacing={5}>
          <path id={`${id}-top`} d="M-237 0A237 237 0 0 1 237 0" fill="none" />
          <path id={`${id}-foot`} d="M-269 0A269 269 0 0 0 269 0" fill="none" />
          <text textAnchor="middle">
            <textPath href={`#${id}-top`} startOffset="50%">{rim[0]}</textPath>
          </text>
          <text textAnchor="middle">
            <textPath href={`#${id}-foot`} startOffset="50%">{rim[1]}</textPath>
          </text>
        </g>
        <g className="font-display font-bold" fill={ink} fontSize={80} textAnchor="middle">
          <text x={-134} y={28}>{left}</text>
          <text x={134} y={28}>{right}</text>
        </g>
        <circle r={56} fill="var(--steel)" />
        <circle r={53} fill="none" stroke={groove} strokeWidth={6} />
        <circle r={33} fill="var(--rubber)" />
        <circle r={27} fill="var(--chalk)" />
        <circle r={13} fill="none" stroke="var(--steel)" strokeWidth={3} />
      </svg>
      <div aria-hidden className="absolute inset-0 grid grid-rows-2 place-items-center font-bold">{children}</div>
    </div>
  );
}

/** What you typed, or what came back: a black chip on the plate. */
export const Chip = ({ children, low }: { children: ReactNode; low?: boolean }) => (
  <span className={`flex items-center gap-2 rounded-full bg-background px-3 py-1.5 text-sm whitespace-nowrap text-ink min-[380px]:px-4 min-[380px]:py-2 min-[380px]:text-base lg:px-5 lg:py-2.5 lg:text-xl ${low ? "self-start mt-[17%]" : "self-end mb-[17%]"}`}>{children}</span>
);

/** The plates of the start page's wheel, whole, going on one at a time. */
export function PlateStack({ className }: { className: string }) {
  const layers = [PLATES.slice(0, 2), PLATES.slice(2, 4), PLATES.slice(4, 6), PLATES.slice(6, 9), PLATES.slice(9)];
  return (
    <svg viewBox={`${-HUB_R} ${-HUB_R} ${HUB_R * 2} ${HUB_R * 2}`} className={className} overflow="visible" aria-hidden>
      {layers.map((layer, i) => (
        <g key={i} className="stack-on" style={{ "--i": i } as React.CSSProperties}>
          {layer.map((s) => (
            <path key={s.d + s.w} d={s.d} fill={s.fill ?? "none"} stroke={s.stroke} strokeWidth={s.w} />
          ))}
        </g>
      ))}
    </svg>
  );
}
