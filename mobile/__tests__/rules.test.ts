import { setCounts } from '../../src/lib/fit-coach-chat';
import { fallbackPlan, mergeWeek } from '../../src/lib/fit-coach-plan';
import { targetPlan } from '../../src/lib/progress';
import { gainHooks } from '../../src/lib/hooks';

test('a deadline counts the days that are still left', () => {
  const plan = (from: string) => targetPlan(200_000, from, '2026-12-25', '2026-12-24');
  expect(plan('2026-12-24').days).toBe(1);
  // Yesterday's log: today and tomorrow can still be earned.
  expect(plan('2026-12-23')).toEqual({ remaining: 300_000, days: 2, perDay: 150_000 });
  // Twenty days without a log are gone, not left.
  expect(plan('2026-12-04').days).toBe(2);
});

test('a gain of one is one impression', () => {
  const rows = [{ date: '2026-12-23', total: 10, delta: null }, { date: '2026-12-24', total: 11, delta: 1 }] as Parameters<typeof gainHooks>[0]['rows'];
  expect(gainHooks({ rows, total: 11 }).join(' ')).not.toMatch(/\b1 impressions in one/);
});

test('after a day that trained nearly everything, the plan picks what is left', () => {
  const today = '2026-12-24';
  const logs = [{ day: today, kg: null, gym: true, muscles: ['chest', 'triceps', 'arms', 'legs', 'abs'] }] as unknown as Parameters<typeof fallbackPlan>[0]['logs'];
  const merged = mergeWeek(null, logs, today).days;
  const plan = fallbackPlan({ today, merged, logs, gymLeft: 2 });
  const [fri, sat] = [plan[4], plan[5]];
  // Biceps too: an arms day doesn't train them.
  expect(fri.muscles.length).toBeGreaterThan(0);
  expect(fri.muscles.every(m => ['back', 'biceps', 'shoulders'].includes(m))).toBe(true);
  // Saturday takes a rested muscle too, not the first pairing on the list.
  expect(sat.muscles.some(m => ['back', 'shoulders'].includes(m))).toBe(true);
});

test('the coach is told how many sets were logged', () => {
  const row = (exercise_key: string, set_no: number, muscle = 'chest') => ({ day: '2026-12-24', exercise_key, muscle, set_no });
  // The second set was finished with a lighter piece: still one set.
  expect(setCounts([row('bench', 1), row('bench', 2), row('bench', 2), row('squat', 1, 'legs')])).toEqual([{ day: '2026-12-24', sets: 3, by_muscle: { chest: 2, legs: 1 } }]);
});
