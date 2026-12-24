/** Daily gains grouped into Monday-first weeks, for the website and the Android app. Pure. */
import { fmtDateShort } from "./format";
import { addDays, daysBetween, toUTC, type DayRow } from "./progress";

export const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const monday = (d: string) => addDays(d, -((new Date(toUTC(d)).getUTCDay() + 6) % 7));

/** "Dec 14 – 20", or "Nov 30 – Dec 6" across two months. */
export function weekLabel(start: string) {
  const end = addDays(start, 6);
  return `${fmtDateShort(start)} – ${start.slice(0, 7) === end.slice(0, 7) ? Number(end.slice(8)) : fmtDateShort(end)}`;
}

export type GainWeek = { start: string; days: string[]; total: number; perDay: number; /** Percent on the week before. */ change: number | null };

/**
 * Newest first, ending with the week of the last log and never starting before the first one.
 * `finishedDays`: today only joins the comparison once it is logged, so an open day doesn't look like a crash.
 */
export function gainWeeks(rows: DayRow[], today: string, weeks = 5, finishedDays = false): GainWeek[] {
  const byDate = new Map(rows.map((r) => [r.date, r]));
  /** The total at the end of a day. Between two logs it climbs evenly, so a missed day is part of the week and nothing is lost. */
  const at = (day: string) => {
    const i = rows.findIndex((r) => r.date >= day);
    const next = rows[i];
    const prev = rows[i - 1];
    if (!next) return rows.at(-1)?.total ?? 0;
    if (next.date === day || !prev) return next.total;
    return prev.total + ((next.total - prev.total) * daysBetween(prev.date, day)) / daysBetween(prev.date, next.date);
  };
  const sum = (start: string, days = 7) => Math.max(0, Math.round(at(addDays(start, days - 1)) - at(addDays(start, -1))));
  const first = monday(rows[0]?.date ?? today);
  const last = monday(rows.at(-1)?.date ?? today);
  return Array.from({ length: weeks }, (_, i) => addDays(last, -7 * i))
    .filter((start) => start >= first)
    .map((start) => {
      const days = Array.from({ length: 7 }, (_, i) => addDays(start, i));
      const total = sum(start);
      // A week still running is compared with the same days of the week before.
      const before = sum(addDays(start, -7), days.filter((d) => d < today || (d === today && (!finishedDays || byDate.has(d)))).length);
      const timed = days.filter((d) => d > rows[0]?.date && d <= rows[rows.length - 1].date).length;
      return { start, days, total, perDay: timed ? total / timed : 0, change: before > 0 ? Math.round(((total - before) / before) * 100) : null };
    });
}
