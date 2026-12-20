import type { DayRow } from "@/lib/progress";
import { addDays, GOAL, nearestRacers, paceOver, forecast, streak, withDeltas } from "@/lib/progress";
import { buildRichCard } from "@/lib/rich-card";
import { buildShareCard, SHARE_KINDS, type ShareData } from "@/lib/share-cards";

/**
 * The landing page's colour idea: the road to 500K in three timed sectors, in the timing colours.
 * The circuit, the scroll line, its stops and the rank check all take their colour from here.
 */
export const SECTORS = [
  { to: GOAL * 0.5, color: "#ffd23c" },
  { to: GOAL * 0.75, color: "#2fd06b" },
  { to: GOAL, color: "#bd72ff" },
];
export const sectorColor = (total: number) => (SECTORS.find((s) => total < s.to) ?? SECTORS[SECTORS.length - 1]).color;

/* Made-up numbers for the live examples on the page, run through the same code as a real account's. */
export const SAMPLE_TODAY = "2026-12-20";
const GAINS = [
  4200, 5100, 3900, 6100, 5400, 5200, 4800, 4400, 5600, 4100, 6300, 5900, 5000, 5300, 4700, 6000, 5500, 6600, 5800, 4900, 6200,
  5200, 6400, 7100, 5700, 6800, 6100, 5300, 5800, 7200, 6500, 6900, 9400, 7600, 8100,
];
let total = 100_000;
export const SAMPLE_ROWS: DayRow[] = withDeltas(
  [0, ...GAINS].map((gain, i) => ({ date: addDays(SAMPLE_TODAY, i - GAINS.length), total: (total += gain) })),
);

const board = [418_200, 356_900, total, 288_400, 196_100, 120_300].map((sum, i) => ({ user_id: String(i), handle: "ABCDEF"[i], total: sum })).sort((a, b) => b.total - a.total);
const latest = SAMPLE_ROWS[SAMPLE_ROWS.length - 1];
const sample: ShareData = {
  handle: "your_handle",
  rows: SAMPLE_ROWS,
  latest,
  streak: streak(SAMPLE_ROWS, SAMPLE_TODAY),
  rank: { rank: board.findIndex((r) => r.user_id === "2") + 1, of: board.length },
  eta: forecast(latest.total, paceOver(SAMPLE_ROWS, 7), latest.date),
  today: SAMPLE_TODAY,
  racers: nearestRacers(board, "2").map((r) => ({ handle: r.handle, avatarUrl: null })),
  racing: board.length,
};
/** Every share card, drawn from the sample account. */
export const SAMPLE_CARDS = SHARE_KINDS.flatMap((kind) => {
  const card = buildShareCard(kind, sample, { target: "2027-01-15" });
  const rich = buildRichCard(card, sample, "x.progresshub.space");
  return rich ? [{ kind, name: card.name, rich }] : [];
});
