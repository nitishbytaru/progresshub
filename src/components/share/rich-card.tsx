/**
 * The 1200×630 share card: one bright number, everything else quiet. Plain flexbox + inline styles so the exact same markup renders
 * as the static PNG X shows (next/og) and as the animated card in the app. With `animated`, the
 * pieces get `rc-*` classes (keyframes in globals.css) that build the card up and loop, like a GIF.
 * Race Day: black canvas, a chequered finish line at the end of the bar. Each card has its own colour on the hero and visual (lib/rich-card.ts).
 */
import type { CSSProperties, ReactNode } from "react";
import { CHEQUER, CIRCUIT, CIRCUIT_BOX, START, circuitDash } from "@/lib/circuit";
import type { RichCardProps } from "@/lib/rich-card";

const C = {
  black: "#000000",
  text: "#ffffffbf",
  subtle: "#ffffff8c",
  line: "#ffffff1f",
  fill: "#ffffffb3",
  track: "#2b2b2b",
} as const;

export type RichFonts = { sans: string; mono: string; race: string };
export const OG_FONTS: RichFonts = { sans: "Saira", mono: "Saira Semi Condensed", race: "Saira Condensed" };

/** The finish line: three columns of chequered flag closing the bar. */
function Finish() {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", width: 18, height: 24 }}>
      {Array.from({ length: 12 }, (_, i) => (
        <div key={i} style={{ display: "flex", width: 6, height: 6, background: i % 2 ? C.black : C.fill }} />
      ))}
    </div>
  );
}

function Box({ children, style }: { children: ReactNode; style?: CSSProperties }) {
  return <div style={{ display: "flex", ...style }}>{children}</div>;
}

const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

function Avatar({ src, name, size }: { src: string | null; name: string; size: number }) {
  const border = `2px solid ${C.line}`;
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element -- rendered by next/og and in-app alike
    return <img src={src} alt="" width={size} height={size} style={{ width: size, height: size, borderRadius: 999, border, objectFit: "cover" }} />;
  }
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        width: size,
        height: size,
        borderRadius: 999,
        border,
        background: C.track,
        color: C.text,
        fontSize: size * 0.42,
        fontWeight: 700,
      }}
    >
      {name.slice(0, 1).toUpperCase()}
    </div>
  );
}

function Visual({ v, f, animated, accent }: { v: RichCardProps["visual"]; f: RichFonts; animated: boolean; accent: string }) {
  if (!v) return null;
  const label = { fontFamily: f.mono, fontSize: 25, color: C.subtle };

  if (v.type === "days") {
    return (
      <div style={{ display: "flex", gap: 10 }}>
        {v.days.map((d, i) => (
          <div
            key={d.date}
            className={animated && d.logged ? "rc-day" : undefined}
            style={{
              display: "flex",
              flex: 1,
              height: 26,
              borderRadius: 6,
              background: d.logged ? accent : C.track,
              ...(animated && d.logged ? { animationDelay: `${700 + i * 70}ms` } : {}),
            }}
          />
        ))}
      </div>
    );
  }

  const bar = (pct: number, color: string, delay: number) => (
    <div style={{ display: "flex", flex: 1, height: 12, borderRadius: 999, background: C.track, overflow: "hidden" }}>
      <div
        className={animated ? "rc-bar" : undefined}
        style={{
          display: "flex",
          width: `${Math.max(Math.min(pct, 100), 1.5)}%`,
          background: color,
          borderRadius: 999,
          ...(animated ? { animationDelay: `${delay}ms` } : {}),
        }}
      />
    </div>
  );

  if (v.type === "bar") {
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          {bar(v.pct, accent, 650)}
          <Finish />
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", ...label }}>
          <span>{v.left}</span>
          <span>{v.right}</span>
        </div>
      </div>
    );
  }

  const max = Math.max(v.a.value, v.b.value, 1);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      {[
        { ...v.a, color: accent },
        { ...v.b, color: "#ffffff66" },
      ].map((row, i) => (
        <div key={row.label} style={{ display: "flex", alignItems: "center", gap: 18, ...label }}>
          <span style={{ display: "flex", width: 80 }}>{row.label}</span>
          {bar((row.value / max) * 100, row.color, 650 + i * 150)}
          <span style={{ display: "flex", width: 110, justifyContent: "flex-end", color: C.text }}>
            {row.value >= 0 ? "+" : "−"}{Math.abs(row.value).toLocaleString("en-US")}
          </span>
        </div>
      ))}
    </div>
  );
}

/** The lap's size on the card, in the proportions of CIRCUIT_BOX. */
const LAP_W = 540;
const LAP_H = Math.round((LAP_W * 156) / 372);

/** A slanted plate, as on Analytics. Solid for how far you are, outlined for the number beside it. */
function Plate({ value, unit, solid, accent, f }: { value: string; unit: string; solid: boolean; accent: string; f: RichFonts }) {
  const ink = solid ? C.black : "#ffffff";
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", flex: 1, height: 96, transform: "skewX(-12deg)", border: `4px solid ${accent}`, background: solid ? accent : C.black }}>
      <div style={{ display: "flex", alignItems: "baseline", gap: 12, transform: "skewX(12deg)", color: ink }}>
        <span style={{ fontFamily: f.race, fontSize: 60, fontWeight: 800, lineHeight: 1, whiteSpace: "nowrap" }}>{value}</span>
        <span style={{ fontSize: 26, fontWeight: 700, whiteSpace: "nowrap" }}>{unit}</span>
      </div>
    </div>
  );
}

/** The progress card: the lap to 500K with today on it, beside the total. */
function Lap({ p, lap, f, animated }: { p: RichCardProps; lap: NonNullable<RichCardProps["lap"]>; f: RichFonts; animated: boolean }) {
  const { road, done, car, carOffset } = circuitDash(lap.pct);
  const cls = (name: string) => (animated ? name : undefined);
  const delay = (ms: number): CSSProperties => (animated ? { animationDelay: `${ms}ms` } : {});
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 34 }}>
      <Box style={{ alignItems: "center", justifyContent: "space-between" }}>
      <svg viewBox={CIRCUIT_BOX} width={LAP_W} height={LAP_H} fill="none">
        <path d={CIRCUIT} stroke={C.track} strokeWidth={19} />
        {lap.pct > 0 && (
          <path d={CIRCUIT} stroke={p.accent} strokeWidth={19} strokeDasharray={road.join(" ")} {...(animated ? { className: "rc-lap", style: { "--from": done } as CSSProperties } : {})} />
        )}
        <path d={CIRCUIT} stroke={C.black} strokeWidth={1.5} strokeDasharray="7 8" />
        <g transform={`translate(${START.x - 7.5} ${START.y - 12.5})`}>
          <path d="M0 0h15v25H0z" fill="#ffffff" />
          <path d={CHEQUER} fill={C.black} />
        </g>
        {[C.black, "#ffffff"].map((stroke, i) => (
          <path key={stroke} d={CIRCUIT} stroke={stroke} strokeWidth={i ? 17 : 28} strokeLinecap="round" strokeDasharray={car.join(" ")} strokeDashoffset={carOffset} className={cls("rc-fade")} />
        ))}
      </svg>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 22 }}>
        <span className={cls("rc-hero")} style={{ fontFamily: f.race, fontSize: 196, fontWeight: 800, lineHeight: 0.8, color: p.accent, ...delay(150) }}>
          {p.hero}
        </span>
        <span style={{ fontSize: 32, fontWeight: 500, lineHeight: 1 }}>{p.heroUnit}</span>
      </div>
      </Box>
      <Box style={{ gap: 24, padding: "0 10px" }}>
        {lap.plates.map((s, i) => (
          <div key={s.unit} className={cls("rc-rise")} style={{ display: "flex", flex: 1, ...delay(300 + i * 90) }}>
            <Plate {...s} solid={i === 0} accent={p.accent} f={f} />
          </div>
        ))}
      </Box>
    </div>
  );
}

export function RichCard({ p, fonts = OG_FONTS, animated = false }: { p: RichCardProps; fonts?: RichFonts; animated?: boolean }) {
  const f = fonts;
  const cls = (name: string) => (animated ? name : undefined);
  const delay = (ms: number): CSSProperties => (animated ? { animationDelay: `${ms}ms` } : {});

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        width: 1200,
        height: 630,
        padding: "48px 60px 44px",
        background: C.black,
        color: C.text,
        fontFamily: f.sans,
      }}
    >
      {/* Headline + who and when */}
      <Box style={{ alignItems: "center", justifyContent: "space-between", gap: 20 }}>
        <span className={cls("rc-rise")} style={{ fontSize: 32, fontWeight: 700, lineHeight: 1 }}>
          {p.headline}
        </span>
        <Box style={{ alignItems: "center", gap: 14 }}>
          <span style={{ fontSize: 26, fontWeight: 500 }}>@{clip(p.handle, 16)}</span>
          <span style={{ fontFamily: f.mono, fontSize: 25, color: C.subtle }}>{p.dateLabel}</span>
          <Avatar src={p.avatarUrl} name={p.handle} size={52} />
        </Box>
      </Box>

      {/* No fragments in here: next/og would lay their children out in a row. */}
      {p.lap && <Lap p={p} lap={p.lap} f={f} animated={animated} />}

      {/* The one bright thing on the card */}
      {!p.lap && <Box style={{ alignItems: "flex-end", gap: 24, marginBottom: 14 }}>
        <span
          className={cls("rc-hero")}
          style={{ fontFamily: f.race, fontSize: 180, fontWeight: 800, lineHeight: 0.8, color: p.accent, ...delay(150) }}
        >
          {p.hero}
        </span>
        <span style={{ fontSize: 30, fontWeight: 500, lineHeight: 1.2, maxWidth: 420 }}>{p.heroUnit}</span>
      </Box>}

      {!p.lap && <Visual v={p.visual} f={f} animated={animated} accent={p.accent} />}

      {/* One quiet row of numbers */}
      {!p.lap && <Box style={{ justifyContent: "space-between" }}>
        {p.stats.map((s, i) => (
          <div key={s.label} className={cls("rc-rise")} style={{ display: "flex", flexDirection: "column", gap: 2, ...delay(300 + i * 90) }}>
            <span style={{ fontFamily: f.mono, fontSize: 38, fontWeight: 600, lineHeight: 1.1 }}>{s.value}</span>
            <span style={{ fontSize: 23, fontWeight: 500, color: C.subtle }}>{s.label}</span>
          </div>
        ))}
      </Box>}

      {/* Who they're racing + where to join */}
      <Box style={{ alignItems: "center", justifyContent: "space-between", paddingTop: 24, borderTop: `2px solid ${C.line}` }}>
        <Box style={{ alignItems: "center", gap: 10 }}>
          {p.racers.slice(0, 6).map((r, i) => (
            <div key={r.handle} className={cls("rc-pop")} style={{ display: "flex", ...delay(600 + i * 80) }}>
              <Avatar src={r.avatarUrl} name={r.handle} size={44} />
            </div>
          ))}
          <span style={{ fontSize: 25, fontWeight: 500, color: C.subtle, marginLeft: p.racers.length ? 8 : 0 }}>{p.grid}</span>
        </Box>
        <Box style={{ alignItems: "center", gap: 10, fontSize: 25, fontWeight: 500 }}>
          <span style={{ color: C.subtle }}>Race me at</span>
          <span style={{ fontWeight: 700 }}>{p.site}</span>
        </Box>
      </Box>
    </div>
  );
}
