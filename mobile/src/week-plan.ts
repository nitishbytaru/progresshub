import { fallbackPlan, mergeWeek, type WeekPlanRow } from '../../src/lib/fit-coach-plan';
import type { FitLog } from '../../src/lib/fit-stats';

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
