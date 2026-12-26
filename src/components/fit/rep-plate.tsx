"use client";

import { useId, useRef, type ReactNode, type Ref } from "react";
import { Minus, Plus } from "lucide-react";

/**
 * A set as a bumper plate, with one groove in its rim per rep. A full set is a whole plate; one that fell short has a bite out
 * of it, and reps done with less weight fill that bite with shorter slices. Same drawing as `mobile/src/rep-plate.tsx`.
 */
export type Part = { reps: number; kg: number };

const HUB = 22;
const RIM = 49;
const point = (r: number, turn: number) => `${(50 + r * Math.sin(turn * 2 * Math.PI)).toFixed(2)} ${(50 - r * Math.cos(turn * 2 * Math.PI)).toFixed(2)}`;
/** A piece of the plate between two turns (0 is the top, 1 all the way round). */
function wedge(from: number, to: number, r: number) {
  const end = Math.min(to, from + 0.9999);
  const wide = end - from > 0.5 ? 1 : 0;
  return `M${point(HUB, from)}L${point(r, from)}A${r} ${r} 0 ${wide} 1 ${point(r, end)}L${point(HUB, end)}A${HUB} ${HUB} 0 ${wide} 0 ${point(HUB, from)}Z`;
}

/** The plate itself: solid rubber, a groove in the rim for each rep, steel hub. */
export function RepPlate({ parts, of, cuts, color, dim = 0, print, small, className = "", children }: {
  parts: Part[];
  /** Reps of a full set. */
  of: number;
  /** Grooves when they aren't one per rep (a hold). */
  cuts?: number;
  color: string;
  /** The first so many parts are done already. */
  dim?: number;
  /** Moulded on its face. */
  print?: string;
  /** Under 60 px: no grooves. */
  small?: boolean;
  className?: string;
  children?: ReactNode;
}) {
  const id = useId().replace(/:/g, "");
  const total = Math.max(of, parts.reduce((n, p) => n + p.reps, 0), 1);
  const grooves = cuts ?? total;
  const heavy = Math.max(...parts.map((p) => p.kg), 0);
  const lit = parts.reduce<{ from: number; to: number; r: number; faint: boolean }[]>((all, p, i) => {
    if (!(p.reps > 0)) return all;
    const from = all.at(-1)?.to ?? 0;
    // As far out as it was heavy, next to the heaviest part of this set; the curve makes a small drop visible.
    return [...all, { from, to: from + p.reps / total, r: HUB + 7 + (RIM - HUB - 7) * (heavy > 0 ? Math.max(0.15, (p.kg / heavy) ** 1.8) : 1), faint: i < dim }];
  }, []);
  const at = lit.at(-1)?.to ?? 0;
  /** Printed where the rubber is all there: on the right, and on the left of a whole plate, as on a real one. */
  const sides = print ? ([[0.08, 0.42], [0.58, 0.92]] as const).filter(([a, b]) => lit.some((x) => !x.faint && x.r > RIM - 1 && x.from <= a && x.to >= b)) : [];
  return (
    <span className={`relative grid shrink-0 place-items-center ${className}`}>
      <svg viewBox="0 0 100 100" className="pointer-events-none absolute inset-0 size-full" aria-hidden>
        {/* The bare core: what is still to do. */}
        <circle cx={50} cy={50} r={RIM} fill="var(--panel-high)" />
        {lit.map((x, i) => (
          <path key={i} d={wedge(x.from, x.to, x.r)} fill={color} opacity={x.faint ? 0.45 : 1} />
        ))}
        {!small && (
          <>
            {/* The moulded step between the face and the rim. */}
            <circle cx={50} cy={50} r={40} fill="none" stroke="rgb(0 0 0 / 0.3)" strokeWidth={1.6} />
            <path d={Array.from({ length: grooves }, (_, i) => `M${point(41.5, i / grooves)}L${point(RIM + 1, i / grooves)}`).join("")} stroke="var(--rubber)" strokeWidth={grooves > 40 ? 0.7 : grooves > 20 ? 1.2 : 2} />
          </>
        )}
        {/* Where parts meet, a clean cut. */}
        {(lit.length > 1 || (lit.length > 0 && at < 0.999)) && <path d={[0, ...lit.map((x) => x.to)].map((x) => `M${point(HUB, x)}L${point(RIM + 1, x)}`).join("")} stroke="var(--rubber)" strokeWidth={small ? 5 : 2} />}
        {sides.map(([a, b]) => (
          <g key={a}>
            <path id={`${id}${a * 100}`} d={`M${point(31.5, a)}A31.5 31.5 0 0 1 ${point(31.5, b)}`} fill="none" />
            <text fill="rgb(0 0 0 / 0.82)" fontSize={9} letterSpacing={0.6} textAnchor="middle" className="font-display font-bold">
              <textPath href={`#${id}${a * 100}`} startOffset="50%">{print}</textPath>
            </text>
          </g>
        ))}
        <circle cx={50} cy={50} r={HUB - 1.5} fill="var(--rubber)" stroke="var(--steel)" strokeWidth={small ? 6 : 4} />
        {!small &&
          [0, 1, 2, 3, 4].map((i) => {
            const [x, y] = point(HUB - 1.5, i / 5).split(" ");
            return <circle key={i} cx={x} cy={y} r={1.1} fill="var(--rubber)" />;
          })}
      </svg>
      {children}
    </span>
  );
}

const round = "grid size-12 shrink-0 place-items-center rounded-full border border-outline transition-colors hover:border-ink hover:bg-hover";

/** The plate you turn: drag round the rim, or use the arrow keys, to set the reps. The number in the hub can be typed. */
export function RepDial({ color, aim, before, kg, text, print, inputRef, onText, onEnter, className = "" }: {
  color: string;
  aim: number;
  /** Parts of this set done before, at a heavier weight. */
  before: Part[];
  kg: number;
  text: string;
  print?: string;
  inputRef: Ref<HTMLInputElement>;
  onText: (text: string) => void;
  onEnter: () => void;
  className?: string;
}) {
  const reps = Number(text) || 0;
  const done = before.reduce((n, p) => n + p.reps, 0);
  const total = Math.max(aim, done + reps, 1);
  const last = useRef<number | null>(null);
  const set = (n: number) => {
    const to = Math.min(100, Math.max(1, n));
    if (to === reps) return;
    navigator.vibrate?.(8);
    onText(String(to));
  };
  const turn = (e: React.PointerEvent<HTMLElement>, moving: boolean) => {
    const box = e.currentTarget.getBoundingClientRect();
    const a = Math.atan2(e.clientX - box.left - box.width / 2, box.top + box.height / 2 - e.clientY) / (2 * Math.PI);
    let at = Math.min(total, Math.max(1, Math.ceil((a < 0 ? a + 1 : a) * total)));
    // Past the top the plate stops: it doesn't jump from full to one rep, or back.
    if (moving && last.current !== null && Math.abs(at - last.current) > total / 2) at = at < last.current ? total : 1;
    last.current = at;
    set(at - done);
  };
  return (
    <div className="flex items-center justify-center gap-2.5 sm:gap-5">
      <button type="button" aria-label="Reps: 1 less" onClick={() => set(reps - 1)} className={round}>
        <Minus className="size-6" aria-hidden />
      </button>
      <div className={`plate-spin @container relative shrink-0 ${className}`}>
        <div
          role="slider"
          tabIndex={0}
          aria-label="Reps done"
          aria-valuemin={1}
          aria-valuemax={100}
          aria-valuenow={reps}
          aria-valuetext={`${reps} of ${total - done}`}
          onKeyDown={(e) => {
            const by = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
            if (by) {
              e.preventDefault();
              set(reps + by);
            } else if (e.key === "Enter") onEnter();
          }}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            last.current = null;
            turn(e, false);
          }}
          onPointerMove={(e) => e.currentTarget.hasPointerCapture(e.pointerId) && turn(e, true)}
          className="size-full cursor-grab touch-none rounded-full select-none active:cursor-grabbing"
        >
          <RepPlate parts={[...before, { reps, kg }]} dim={before.length} of={aim} color={color} print={print} className="size-full" />
        </div>
        <input
          ref={inputRef}
          aria-label="Reps"
          inputMode="numeric"
          enterKeyHint="done"
          autoComplete="off"
          value={text}
          placeholder="–"
          onFocus={(e) => e.currentTarget.select()}
          onKeyDown={(e) => e.key === "Enter" && onEnter()}
          onChange={(e) => onText(e.target.value.replace(/\D/g, "").slice(0, 3))}
          className={`absolute inset-[31%] rounded-full bg-transparent text-center font-display leading-none font-bold tabular-nums outline-none placeholder:text-ink-subtle ${text.length > 2 ? "text-[20cqw]" : "text-[27cqw]"}`}
        />
      </div>
      <button type="button" aria-label="Reps: 1 more" onClick={() => set(reps + 1)} className={round}>
        <Plus className="size-6" aria-hidden />
      </button>
    </div>
  );
}
