/** One stroke per set. `full`: how much of the set was done, 0 to 1. */
export type Stroke = { full: number; pr?: boolean };

const STEP = 8;
const H = 34;
const BUNDLE = 4 * STEP + 12;
/** A hand never draws the same line twice, but a stroke must not move once it is drawn: its lean comes from its place. */
const lean = (i: number, k: number) => (((i * 37 + k * 53) % 17) / 17 - 0.5) * 3;

/**
 * Sets as chalk marks on the wall: one stroke each, the fifth struck through the other four. A set that fell short is a
 * shorter stroke; a record is in the exercise's colour. Same marks as `mobile/src/tally.tsx`.
 */
export function Tally({ strokes, color = "var(--chalk)", height = H, most = 25 }: { strokes: Stroke[]; color?: string; height?: number; /** After this many, a number. */ most?: number }) {
  const shown = strokes.slice(0, strokes.length > most ? Math.floor(most / 5) * 5 : most);
  const rest = strokes.length - shown.length;
  const left = shown.length % 5;
  const width = Math.floor(shown.length / 5) * BUNDLE + (left ? left * STEP + 2 : 0) + 4;
  return (
    <span aria-hidden className="flex items-center gap-1.5">
      <svg width={(width * height) / H} height={height} viewBox={`0 0 ${width} ${H}`} fill="none" strokeLinecap="round">
        {shown.map((s, i) => {
          const at = Math.floor(i / 5) * BUNDLE + 5;
          const x = at + (i % 5) * STEP;
          const full = Math.max(0.3, Math.min(1, s.full));
          const top = 3 + (1 - full) * 22;
          const d =
            i % 5 === 4
              ? `M${at - 4} ${25 + lean(i, 1)}Q${at - 4 + 16 * full} ${25 - 9 * full + lean(i, 2)} ${at - 4 + 33 * full} ${25 - 17 * full + lean(i, 3)}`
              : `M${x + lean(i, 1) / 2} ${31 + lean(i, 2) / 2}Q${x + lean(i, 3)} ${(31 + top) / 2} ${x + lean(i, 4) / 2} ${top}`;
          return (
            <g key={i} stroke={s.pr ? color : "var(--chalk)"}>
              <path d={d} strokeWidth={5} opacity={0.22} />
              <path d={d} strokeWidth={2.8} />
            </g>
          );
        })}
      </svg>
      {rest > 0 && <span className="text-sm font-bold text-ink-variant">+{rest}</span>}
    </span>
  );
}
