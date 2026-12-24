/** Core progress math. Pure functions only, so it works the same once data comes from Supabase. */

export const GOAL = 500_000;
/** A milestone every 25K: 25K, 50K, 75K … 500K. */
export const MILESTONE_STEP = 25_000;
export const MILESTONES: readonly number[] = Array.from({ length: 500_000 / MILESTONE_STEP }, (_, i) => (i + 1) * MILESTONE_STEP);

/** The highest milestone passed when a total goes from `before` to `after`, or null if none was crossed. */
export function milestoneCrossed(before: number, after: number): number | null {
  const hit = Math.floor(Math.min(after, GOAL) / MILESTONE_STEP) * MILESTONE_STEP;
  return hit > 0 && hit > before ? hit : null;
}

/** One manual log: the creator's cumulative X impressions at the end of `date` (YYYY-MM-DD). */
export type Entry = { date: string; total: number };

export type DayRow = Entry & {
  delta: number | null;
  growthPct: number | null;
  progressPct: number;
};

const DAY_MS = 86_400_000;

export function toUTC(date: string): number {
  const [y, m, d] = date.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
}

export function isoDate(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

export function addDays(date: string, days: number): string {
  return isoDate(toUTC(date) + days * DAY_MS);
}

export function daysBetween(a: string, b: string): number {
  return Math.round((toUTC(b) - toUTC(a)) / DAY_MS);
}

/** A creator with no log in more than this many days is inactive: off the race table and the ranking. */
export const ACTIVE_DAYS = 3;

/** True when the last log is at most ACTIVE_DAYS before `today` (today, yesterday … 3 days ago). */
export function isActive(lastLoggedOn: string | null | undefined, today: string): boolean {
  return !!lastLoggedOn && daysBetween(lastLoggedOn, today) <= ACTIVE_DAYS;
}

/** The oldest last-log date that still counts as active, for `.gte("last_logged_on", …)` filters. */
export function activeCutoff(today: string = isoDate(Date.now())): string {
  return addDays(today, -ACTIVE_DAYS);
}

/** Sorts ascending and derives the day-over-day change for each log. */
export function withDeltas(entries: Entry[]): DayRow[] {
  const sorted = [...entries].sort((a, b) => toUTC(a.date) - toUTC(b.date));
  return sorted.map((entry, i) => {
    const prev = sorted[i - 1];
    // A gap of several days is spread evenly so the "daily" figure stays honest.
    const gap = prev ? Math.max(1, daysBetween(prev.date, entry.date)) : 1;
    const delta = prev ? Math.round((entry.total - prev.total) / gap) : null;
    const growthPct = prev && prev.total > 0 ? ((entry.total - prev.total) / prev.total) * 100 : null;
    return { ...entry, delta, growthPct, progressPct: (entry.total / GOAL) * 100 };
  });
}

/** How a day compares, in racing's timing colours: best ever (purple), up on the log before or at least your average day (green), or neither (yellow). */
export type Lap = "best" | "faster" | "slower";

/** Lap by date. Logs with nothing to compare against are left out. */
export function laps(rows: DayRow[]): Map<string, Lap> {
  const timed = rows.filter((r): r is DayRow & { delta: number } => r.delta !== null);
  const best = Math.max(0, ...timed.map((r) => r.delta));
  const average = timed.reduce((n, r) => n + r.delta, 0) / Math.max(1, timed.length);
  return new Map(
    timed.map((r, i) => {
      // One timed day has no rival yet, so it counts as a gain rather than a record.
      if (timed.length > 1 && best > 0 && r.delta === best) return [r.date, "best"];
      const before = i ? timed[i - 1].delta : 0;
      return [r.date, r.delta > before || (r.delta > 0 && r.delta >= average) ? "faster" : "slower"];
    }),
  );
}

/** Average daily gain across the last `days` calendar days of logs. */
export function paceOver(rows: DayRow[], days: number): number {
  if (rows.length < 2) return 0;
  const last = rows[rows.length - 1];
  const cutoff = addDays(last.date, -days);
  const base = [...rows].reverse().find((r) => toUTC(r.date) <= toUTC(cutoff)) ?? rows[0];
  const span = daysBetween(base.date, last.date);
  return span > 0 ? (last.total - base.total) / span : 0;
}

export type Forecast = { daysLeft: number; etaDate: string } | null;

/** Projects when `total` reaches `target` at a constant daily `pace`. Null when pace can't get there. */
export function forecast(total: number, pace: number, fromDate: string, target = GOAL): Forecast {
  if (total >= target) return { daysLeft: 0, etaDate: fromDate };
  if (pace <= 0) return null;
  const daysLeft = Math.ceil((target - total) / pace);
  // Over a century is no forecast, and a date that far off can't be written.
  if (daysLeft > 36_500) return null;
  return { daysLeft, etaDate: addDays(fromDate, daysLeft) };
}

export type MilestoneStatus = {
  target: number;
  reachedOn: string | null;
  estimatedOn: string | null;
};

export function milestones(rows: DayRow[], pace: number): MilestoneStatus[] {
  const last = rows[rows.length - 1];
  return MILESTONES.map((target) => {
    const hit = rows.find((r) => r.total >= target);
    if (hit) return { target, reachedOn: hit.date, estimatedOn: null };
    const f = last ? forecast(last.total, pace, last.date, target) : null;
    return { target, reachedOn: null, estimatedOn: f?.etaDate ?? null };
  });
}

/** Consecutive days with a log, ending today or yesterday (a streak survives until a day is missed). */
export function streak(rows: DayRow[], today: string): number {
  if (!rows.length) return 0;
  const last = rows[rows.length - 1];
  if (daysBetween(last.date, today) > 1) return 0;
  let count = 1;
  for (let i = rows.length - 1; i > 0; i--) {
    if (daysBetween(rows[i - 1].date, rows[i].date) === 1) count++;
    else break;
  }
  return count;
}

/** Furthest deadline a creator can pick or share (years). */
export const MAX_TARGET_YEARS = 5;

/** A deadline is a real calendar day after `from` and at most MAX_TARGET_YEARS ahead. */
export function isValidTarget(target: string, from: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(target) || Number.isNaN(toUTC(target)) || isoDate(toUTC(target)) !== target) return false;
  const days = daysBetween(from, target);
  return days >= 1 && days <= MAX_TARGET_YEARS * 366;
}

/** First and last day that can be picked as the deadline. */
export function targetRange(from: string, today: string) {
  return { min: addDays(today > from ? today : from, 1), max: addDays(from, MAX_TARGET_YEARS * 365) };
}

/** The deadline to show: the creator's saved pick while it is still ahead, else the end of the year. */
export function pickTarget(saved: string | undefined, from: string, today: string): string {
  const start = today > from ? today : from;
  if (saved && saved > start && isValidTarget(saved, from)) return saved;
  const year = Number(start.slice(0, 4));
  return start < `${year}-12-31` ? `${year}-12-31` : `${year + 1}-12-31`;
}

/**
 * What it takes to reach 500K by `target`, counting the days still left: from the latest log on `from`,
 * or from yesterday when that is older, because today can still be earned but the unlogged days are gone.
 */
export function targetPlan(total: number, from: string, target: string, today: string) {
  const remaining = Math.max(0, GOAL - total);
  const yesterday = addDays(today, -1);
  const days = Math.max(1, daysBetween(from > yesterday ? from : yesterday, target));
  return { remaining, days, perDay: remaining / days };
}

/** The creators racing nearest someone on a board sorted by total: closest places first, then shown top-down. */
export function nearestRacers<T extends { user_id: string }>(board: T[], userId: string, limit = 8): T[] {
  const me = board.findIndex((r) => r.user_id === userId);
  return board
    .map((r, i) => ({ r, i, gap: me < 0 ? i : Math.abs(i - me) }))
    .filter(({ r }) => r.user_id !== userId)
    .sort((x, y) => x.gap - y.gap)
    .slice(0, limit)
    .sort((x, y) => x.i - y.i)
    .map(({ r }) => r);
}
