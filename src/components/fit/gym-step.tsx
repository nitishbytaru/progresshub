"use client";

import { Fragment, type CSSProperties, type ReactNode } from "react";
import { PLATE, type Muscle } from "@/lib/fit-units";

/** Each half of the rack is drawn in its own box of this width; the uprights stand a quarter in from each side. */
const W = 360;
const [LEFT, RIGHT] = [90, 270];
const GYM_H = 250;
const REST_H = 210;
/** Phones: one rack, the two halves on top of each other. Wide or short windows: two racks side by side on one floor. */
const ROW_ONLY = "hidden sm:block [@media(max-height:600px)]:block";

const bandsOf = (muscles: Muscle[]) => (muscles.length ? muscles.map((m) => PLATE[m].fill) : ["var(--steel)"]);

/** The rack's steel: two drilled uprights with the hooks the bar rests in, a beam on top and a floor below. */
function Rack({ h, hooks, beam, floor }: { h: number; hooks: number; beam?: string; floor?: string }) {
  const count = Math.round(h / 21);
  return (
    <>
      <rect x={LEFT - 8} y={0} width={RIGHT - LEFT + 16} height={12} rx={2} fill="var(--track)" className={beam} />
      {[LEFT, RIGHT].map((x) => (
        <Fragment key={x}>
          <rect x={x - 8} y={0} width={16} height={h} fill="var(--track)" />
          {Array.from({ length: count }, (_, i) => ((i + 0.5) * h) / count)
            .filter((y) => y > 16 && y < h - 14)
            .map((y) => (
              <circle key={y} cx={x} cy={y} r={2.8} fill="var(--rubber)" />
            ))}
          <path d={`M${x - 12} ${hooks - 12}v17h24v-17`} fill="none" stroke="var(--steel)" strokeWidth={4} strokeLinejoin="round" strokeLinecap="round" />
        </Fragment>
      ))}
      <rect x={0} y={h - 3} width={W} height={3} fill="var(--steel)" className={floor} />
    </>
  );
}

function Half({ on, dim, label, word, sub, h, bar, align, rack, onPick, children }: { on: boolean; dim: boolean; label: string; word: string; sub: string; h: number; /** How far down the bar hangs. */ bar: number; align: string; rack: ReactNode; onPick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={on}
      aria-label={label}
      onClick={onPick}
      style={{ "--h": h } as CSSProperties}
      className="group min-h-0 w-full flex-[var(--h)_1_0%] rounded-xl focus-visible:outline-offset-[-2px] sm:flex-1 [@media(max-height:600px)]:flex-1"
    >
      <svg viewBox={`0 0 ${W} ${h}`} preserveAspectRatio={align} className="block size-full sm:h-auto [@media(max-height:600px)]:h-auto" aria-hidden>
        {rack}
        <g className={`transition-opacity ${dim ? "opacity-40" : ""}`}>
          {/* The bar jumps in its hooks under the finger. */}
          <g className="transition-transform duration-200 group-hover:-translate-y-1 group-active:-translate-y-2.5 motion-reduce:transition-none motion-reduce:group-hover:translate-y-0 motion-reduce:group-active:translate-y-0">{children}</g>
          <text x={W / 2} y={bar + 82} textAnchor="middle" fill="var(--chalk)" fontSize={78} className="font-display font-bold uppercase">
            {word}
          </text>
          <text x={W / 2} y={bar + 106} textAnchor="middle" fill="var(--chalk-variant)" fontSize={15} fontWeight={700}>
            {sub}
          </text>
        </g>
      </svg>
    </button>
  );
}

/**
 * Gym or rest: a power rack that fills the step. Gym is the bar loaded with this week's sessions, bending under them, with
 * the day's own chalk plate sliding on. Rest is the same bar bare in the lower hooks, its plates laid on the floor.
 * Picking one moves on by itself. Same drawing as `mobile/src/gym-step.tsx`.
 */
export function GymStep({ gym, gymDay, week, onPick }: { gym: boolean | null; gymDay: number; /** Muscles of each gym day earlier that week, oldest first. */ week: Muscle[][]; onPick: (g: boolean) => void }) {
  const load: (Muscle[] | null)[] = [...week, null];
  const y = 90;
  // More plates, more bend.
  const sag = Math.min(15, 4 + load.length * 2.5);
  const width = Math.min(26, 70 / load.length - 3);
  const tall = 156;
  const low = 42;
  const long = LEFT - 22;
  return (
    <div role="radiogroup" aria-label="Gym or rest day" className="mx-auto flex max-h-[34rem] min-h-80 w-full max-w-[420px] flex-1 flex-col sm:my-auto sm:max-h-none sm:min-h-0 sm:max-w-none sm:flex-none sm:flex-row sm:items-end sm:gap-8 [@media(max-height:600px)]:my-auto [@media(max-height:600px)]:max-h-none [@media(max-height:600px)]:min-h-0 [@media(max-height:600px)]:max-w-none [@media(max-height:600px)]:flex-none [@media(max-height:600px)]:flex-row [@media(max-height:600px)]:items-end [@media(max-height:600px)]:gap-8">
      <Half on={gym === true} dim={gym === false} label={`Gym. Gym day ${gymDay}`} word="Gym" sub={`Gym day ${gymDay}`} h={GYM_H} bar={y} align="xMidYMax meet" onPick={() => onPick(true)} rack={<Rack h={GYM_H} hooks={y} floor={ROW_ONLY} />}>
        <path d={`M4 ${y + sag}Q54 ${y + sag * 0.35} ${LEFT} ${y}Q${W / 2} ${y - sag * 0.9} ${RIGHT} ${y}Q${W - 54} ${y + sag * 0.35} ${W - 4} ${y + sag}`} fill="none" stroke="var(--steel)" strokeWidth={9} strokeLinecap="round" />
        <path d={`M${LEFT + 22} ${y - sag * 0.2}Q${W / 2} ${y - sag * 0.72} ${RIGHT - 22} ${y - sag * 0.2}`} fill="none" stroke="var(--track)" strokeWidth={9} strokeDasharray="1.5 3" />
        {load.map((muscles, i) => {
          const out = 14 + (width + 3) * (i + 0.5);
          const drop = sag * (out / LEFT) ** 1.4;
          const bands = muscles ? bandsOf(muscles) : ["var(--chalk)"];
          return ([-1, 1] as const).map((dir) => {
            const x = dir < 0 ? LEFT - out : RIGHT + out;
            return (
              <g key={`${i}${dir}`} transform={`rotate(${dir * sag * 0.28} ${x} ${y + drop})`}>
                <g className="plate-load [transform-box:fill-box]" style={{ "--from": dir, "--i": muscles ? i / 2 : i / 2 + 1.5 } as CSSProperties}>
                  {bands.map((fill, n) => (
                    <rect key={n} x={x - width / 2} y={y + drop - tall / 2 + (tall / bands.length) * n} width={width} height={tall / bands.length} rx={bands.length > 1 ? 0 : 5} fill={fill} />
                  ))}
                  <rect x={x - width / 2 + 1} y={y + drop - tall / 2 + 1} width={width - 2} height={tall - 2} rx={4} fill="none" stroke="#000" strokeOpacity={0.25} strokeWidth={2} />
                </g>
              </g>
            );
          });
        })}
      </Half>
      <Half
        on={gym === false}
        dim={gym === true}
        label="Rest. No gym"
        word="Rest"
        sub="No gym"
        h={REST_H}
        bar={low}
        align="xMidYMin meet"
        onPick={() => onPick(false)}
        rack={
          <>
            <Rack h={REST_H} hooks={low} beam={ROW_ONLY} />
            {load.map((muscles, i) =>
              [2, W - 2 - long].map((x) => {
                const fills = muscles ? bandsOf(muscles) : ["var(--chalk)"];
                return fills.map((fill, n) => <rect key={`${i}${x}${n}`} x={x + (long / fills.length) * n} y={REST_H - 4 - (i + 1) * 13} width={long / fills.length} height={11} rx={fills.length > 1 ? 0 : 3} fill={fill} opacity={0.55} />);
              }),
            )}
          </>
        }
      >
        <path d={`M4 ${low}H${W - 4}`} stroke="var(--steel)" strokeWidth={9} strokeLinecap="round" />
        <path d={`M${LEFT + 22} ${low}H${RIGHT - 22}`} stroke="var(--track)" strokeWidth={9} strokeDasharray="1.5 3" />
        {/* The bare sleeves, thicker than the bar. */}
        <path d={`M4 ${low}H${LEFT - 14}M${RIGHT + 14} ${low}H${W - 4}`} stroke="var(--steel)" strokeWidth={13} />
      </Half>
    </div>
  );
}
