/**
 * What the dense share card prints, built once from a creator's numbers. The same props render
 * the static PNG X shows under a link (lib/og-rich.tsx) and the animated card in the app
 * (components/share/animated-rich-card.tsx), so the two never drift apart. Pure.
 */
import { fmt, fmtCompact, fmtDateShort, fmtPct, fmtSigned } from "./format";
import { GOAL, paceOver, type DayRow, type Lap } from "./progress";
import type { CardFace, ShareCard, ShareData } from "./share-cards";

export type Racer = { handle: string; avatarUrl: string | null };

export type RichCardProps = {
  /** Short caps headline, e.g. "MY RACE TO 500K". */
  headline: string;
  handle: string;
  avatarUrl: string | null;
  /** "Nov 11": the day the numbers are from. */
  dateLabel: string;
  /** The one bright number, and what it counts. */
  hero: string;
  heroUnit: string;
  /** Colour of the hero and its visual. */
  accent: string;
  /** One quiet row of supporting numbers. Never repeats the hero or the visual. */
  stats: { value: string; label: string }[];
  visual?: CardFace["visual"];
  /** The progress card's own look: the lap to 500K and two slanted plates, in place of `visual` and `stats`. */
  lap?: { pct: number; plates: { value: string; unit: string }[] };
  /** Creators nearest on the leaderboard. */
  racers: Racer[];
  /** "#12 of 340 racing", or just how many creators are. */
  grid: string;
  site: string;
};

/** The timing colours (DESIGN.md), spelled out because next/og can't read CSS variables. */
const LAP: Record<Lap, string> = { best: "#bd72ff", faster: "#2fd06b", slower: "#ffd23c" };

/** Each card's own colour, also the subject colours in src/app/globals.css. Gain takes its timing colour instead. */
const ACCENTS: Record<ShareCard["kind"], string> = {
  progress: "#4aa3ff",
  target: "#ff6f61",
  streak: "#ff9f1c",
  rank: "#2ed3c6",
  gain: LAP.best,
  milestone: "#ffc83d",
};

const HEADLINES: Record<ShareCard["kind"], string> = {
  progress: "My race to 500K",
  target: "My 500K target",
  streak: "Logging streak",
  rank: "Leaderboard rank",
  gain: "My best day",
  milestone: "Milestone unlocked",
};

function bestDay(rows: DayRow[]) {
  return rows.reduce<DayRow | null>((b, r) => (r.delta != null && (!b || r.delta > (b.delta ?? 0)) ? r : b), null);
}

/** How far round the lap, and the next most telling number: the finish at this pace, or the streak without one. */
function lapFace(total: number, d: ShareData): NonNullable<RichCardProps["lap"]> {
  const pct = Math.min((total / GOAL) * 100, 100);
  const eta = total < GOAL ? d.eta?.etaDate : undefined;
  // Another year: the month says enough, and the day alone would read as this year's.
  const finish = eta && (eta.slice(0, 4) === d.today.slice(0, 4) ? fmtDateShort(eta) : MONTH_YEAR.format(new Date(`${eta}T00:00:00Z`)));
  return {
    pct,
    plates: [
      { value: pct === 100 ? "100%" : fmtPct(pct), unit: "of 500K" },
      finish ? { value: finish, unit: "est. finish" } : { value: `${d.streak}`, unit: "day streak" },
    ],
  };
}
const MONTH_YEAR = new Intl.DateTimeFormat("en-US", { month: "short", year: "numeric", timeZone: "UTC" });

/** `null` when the card is locked or has no face to draw. */
export function buildRichCard(card: ShareCard, d: ShareData, site: string): RichCardProps | null {
  const face = card.face;
  if (!card.available || !face || !d.latest) return null;

  const total = d.latest.total;
  const finished = total >= GOAL;
  const best = bestDay(d.rows);
  const gain = d.latest.delta;
  const { kind } = card;
  const racing = d.racing ?? d.rank?.of ?? 0;

  const stats = [
    (kind === "streak" || kind === "gain") && { value: fmtCompact(total), label: `${fmtPct(Math.min((total / GOAL) * 100, 100))} of 500K` },
    kind !== "streak" && { value: `${d.streak}`, label: "day streak" },
    kind !== "gain" && { value: gain != null ? fmtSigned(gain) : "—", label: "latest day" },
    { value: fmtSigned(paceOver(d.rows, 7)), label: "a day, 7d" },
    kind !== "gain" && { value: best?.delta != null ? fmtSigned(best.delta) : "—", label: "best day" },
    { value: finished ? "Done" : d.eta ? fmtDateShort(d.eta.etaDate) : "—", label: finished ? "500K reached" : "500K at this pace" },
  ].filter((s) => s !== false);

  return {
    headline: (kind === "rank" && finished ? "Race finished" : kind === "gain" ? face.label : HEADLINES[kind]).toUpperCase(),
    handle: d.handle,
    avatarUrl: d.avatarUrl ?? null,
    dateLabel: fmtDateShort(d.latest.date),
    hero: face.hero,
    heroUnit: face.unit ?? face.sub,
    accent: face.tone ? LAP[face.tone] : ACCENTS[kind],
    stats,
    visual: face.visual,
    lap: kind === "progress" ? lapFace(total, d) : undefined,
    racers: d.racers ?? [],
    // The rank card's hero already says the place.
    grid: d.rank && !finished && kind !== "rank" ? `#${d.rank.rank} of ${fmt(d.rank.of)} racing` : `${fmt(racing)} ${racing === 1 ? "creator" : "creators"} racing`,
    site,
  };
}
