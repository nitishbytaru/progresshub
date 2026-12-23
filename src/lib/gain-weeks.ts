/** Daily gains grouped into Monday-first weeks, for the website and the Android app. Pure. */
import { fmtDateShort } from "./format";
import { addDays, toUTC, type DayRow } from "./progress";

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
  const sum = (start: string, days = 7) =>
    Array.from({ length: days }, (_, i) => Math.max(0, byDate.get(addDays(start, i))?.delta ?? 0)).reduce((a, b) => a + b, 0);
  const first = monday(rows[0]?.date ?? today);
  const last = monday(rows.at(-1)?.date ?? today);
  return Array.from({ length: weeks }, (_, i) => addDays(last, -7 * i))
    .filter((start) => start >= first)
    .map((start) => {
      const days = Array.from({ length: 7 }, (_, i) => addDays(start, i));
      const total = sum(start);
      // A week still running is compared with the same days of the week before.
      const before = sum(addDays(start, -7), days.filter((d) => d < today || (d === today && (!finishedDays || byDate.has(d)))).length);
      const timed = days.filter((d) => byDate.get(d)?.delta != null).length;
      return { start, days, total, perDay: timed ? total / timed : 0, change: before > 0 ? Math.round(((total - before) / before) * 100) : null };
    });
}
