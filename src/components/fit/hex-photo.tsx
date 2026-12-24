/** A hexagon lying on a flat side, as a hex dumbbell does, in a 100 by 88 box. */
const hex = (r: number) => `${[0, 60, 120, 180, 240, 300].map((a, i) => `${i ? "L" : "M"}${(50 + r * Math.cos((a * Math.PI) / 180)).toFixed(2)} ${(44 + r * Math.sin((a * Math.PI) / 180)).toFixed(2)}`).join("")}Z`;

/** Your photo in the end of a hex dumbbell: a thick rubber rim with a steel edge. */
export function HexPhoto({ src, name, className = "" }: { src: string | null; name: string; className?: string }) {
  return (
    <span aria-hidden className={`relative block aspect-[100/88] shrink-0 ${className}`}>
      {/* Cut off inside the rim, so no sliver of the photo shows beside the frame. */}
      <span className="absolute inset-[5%] grid place-items-center overflow-hidden bg-secondary [clip-path:polygon(100%_50%,75%_100%,25%_100%,0_50%,25%_0,75%_0)]">
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element -- remote avatar from the auth provider
          <img src={src} alt="" referrerPolicy="no-referrer" className="size-full object-cover" />
        ) : (
          <span className="font-display text-6xl leading-none font-bold uppercase">{name.trim().charAt(0) || "?"}</span>
        )}
      </span>
      <svg viewBox="0 0 100 88" className="absolute inset-0 size-full" fill="none" strokeLinejoin="round">
        <path d={hex(45.6)} stroke="var(--steel)" strokeWidth={7.6} />
        <path d={hex(45.6)} stroke="var(--panel-high)" strokeWidth={6.2} />
        <path d={hex(42.4)} stroke="var(--steel)" strokeWidth={1.6} />
      </svg>
    </span>
  );
}
