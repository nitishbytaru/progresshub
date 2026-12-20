import { gainWeeks, weekLabel } from '../../src/lib/gain-weeks';
import { nearestRacers, pickTarget, withDeltas, addDays } from '../../src/lib/progress';

const MON = '2026-12-21';
const log = (...days: [number, number][]) => withDeltas(days.map(([ago, total]) => ({ date: addDays(MON, -ago), total })));

test('weeks: a running week is compared with the same days of the week before', () => {
  const [now, before] = gainWeeks(log([8, 1000], [7, 2000], [6, 9000], [1, 20000], [0, 21500]), MON);
  expect(now).toMatchObject({ start: MON, total: 1500, change: 50 });
  // The 11,000 gained over five days counts as its daily average, 2,200.
  expect(before.total).toBe(10200);
});
test('weeks: never before the first log, and an empty account still gets one', () => {
  expect(gainWeeks(log([1, 500], [0, 900]), MON)).toHaveLength(2);
  expect(gainWeeks([], MON)).toMatchObject([{ total: 0, change: null }]);
  expect([weekLabel('2026-12-14'), weekLabel('2026-11-30')]).toEqual(['Dec 14 – 20', 'Nov 30 – Dec 6']);
});
test('target: keeps the picked date until it passes', () => {
  expect(pickTarget('2027-01-20', '2026-12-20', '2026-12-20')).toBe('2027-01-20');
  expect(pickTarget('2026-12-19', '2026-12-20', '2026-12-20')).toBe('2026-12-31');
  expect(pickTarget(undefined, '2026-12-31', '2026-12-31')).toBe('2027-12-31');
});
test('racers: the closest places, shown top-down, without yourself', () => {
  const board = ['a', 'b', 'c', 'd', 'e'].map(user_id => ({ user_id }));
  expect(nearestRacers(board, 'd', 2).map(r => r.user_id)).toEqual(['c', 'e']);
  expect(nearestRacers(board, 'x', 2).map(r => r.user_id)).toEqual(['a', 'b']);
});
