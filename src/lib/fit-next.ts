/** What to train next. One answer for the website and the app, on Home and on Coach. */
import { fallbackPlan, mergeWeek, type WeekPlanRow } from "./fit-coach-plan";
import { addDays, analyze, type FitLog, type FitStats } from "./fit-stats";
import type { Muscle } from "./fit-units";

export type Split = FitStats["muscles"];

/** The stats Home shows. */
export const homeStats = analyze;

const wait = (m: Split[number]) => m.daysAgo ?? 9999;
/**
 * What to train next first, then the longest wait. A tie goes to fewer days in 30.
 * A muscle in `skipped` is never next.
 */
export function rankMuscles(muscles: Split, skipped: Muscle[] = []): { next: Muscle | null; ranked: Split } {
  const byWait = [...muscles].sort((a, b) => wait(b) - wait(a) || a.count30 - b.count30);
  if (!muscles.some((m) => m.lastDay)) return { next: null, ranked: byWait };
  const first = byWait.find((m) => !skipped.includes(m.muscle));
  if (!first) return { next: null, ranked: byWait };
  return { next: first.muscle, ranked: [first, ...byWait.filter((m) => m !== first)] };
}

/** Sessions a week to plan for: the profile's target, else four. Sunday is always off. */
export const gymTarget = (target: number | null | undefined) => Math.max(0, Math.min(6, target ?? 4));

/**
 * The saved week plan, fitted again around what really happened (a swap, a skipped session), so Home and Coach never
 * name a session that was just done. `changed`: the days differ from the saved ones.
 */
export function livePlan(plan: WeekPlanRow | null, logs: FitLog[], today: string, gymDays: number): { plan: WeekPlanRow | null; changed: boolean } {
  if (!plan) return { plan, changed: false };
  const week = mergeWeek(plan, logs, today);
  if (!week.needsUpdate) return { plan, changed: false };
  return { plan: { ...plan, days: fallbackPlan({ today, merged: week.days, logs, gymLeft: Math.max(0, gymDays - week.completedGym) }) }, changed: true };
}

/** The next session in Coach's week that isn't done yet. */
export type Session = { muscles: Muscle[]; when: string };
const weekday = new Intl.DateTimeFormat("en", { weekday: "long", timeZone: "UTC" });
export function nextSession(plan: WeekPlanRow | null, logs: FitLog[], today: string, target: number | null): Session | null {
  if (!plan) return null;
  const week = mergeWeek(livePlan(plan, logs, today, gymTarget(target)).plan, logs, today).days;
  const due = week.find((d) => (d.status === "today" || d.status === "planned") && !d.rest && d.muscles.length);
  if (!due) return null;
  const when = due.day === today ? "Today" : due.day === addDays(today, 1) ? "Tomorrow" : weekday.format(new Date(`${due.day}T00:00:00Z`));
  return { muscles: due.muscles, when: week.some((d) => d.day === today && d.rest) ? `${when}. Today is rest` : when };
}
