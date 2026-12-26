import { EXERCISE_PHOTOS } from '../src/exercise-photos';
import { hexOf } from '../src/fit-kit';
import { EXERCISES, borrowed } from '../../src/lib/fit-exercises';
import { MUSCLES } from '../../src/lib/fit-units';
import { buildSheet, mostUsed, type WorkoutSet } from '../../src/lib/fit-sheet';

test('exercise colours turn into the hex a browser shows', () => {
  expect(hexOf('oklch(1 0 0)')).toBe('#ffffff');
  expect(hexOf('oklch(0.628 0.2577 29.23)')).toBe('#ff0000');
  EXERCISES.forEach(e => expect(hexOf(e.color)).toMatch(/^#[0-9a-f]{6}$/));
});

test('every built-in exercise has photos', () => {
  expect(EXERCISES.filter(e => !EXERCISE_PHOTOS[e.image!.split('/').pop()!]).map(e => e.key)).toEqual([]);
});

test('every exercise has its own key and name', () => {
  expect(new Set(EXERCISES.map(e => e.key)).size).toBe(EXERCISES.length);
  expect(new Set(EXERCISES.map(e => e.name.toLowerCase())).size).toBe(EXERCISES.length);
});

test('your own exercise borrows the photos of the one with the same name', () => {
  expect(borrowed('Hammer curls', 'biceps')).toEqual({ image: '/fit/exercises/hammer-curl' });
  expect(borrowed('Curl, hammer', 'arms')).toEqual({ image: '/fit/exercises/hammer-curl' });
  // No such name: the closest movement, and it says which one it is.
  expect(borrowed('Band shoulder press', 'shoulders').like).toBe('Overhead press');
  expect(borrowed('Curl and pushdown superset', 'arms').like).toMatch(/curl|pushdown/i);
  for (const m of MUSCLES) expect(EXERCISE_PHOTOS[borrowed('My strange lift', m).image!.split('/').pop()!]).toBeDefined();
});

test('the exercises you do most come first, old habits fade, the rest keep their order', () => {
  const did = (exercise_key: string, ...days: string[]) => days.map((day, i): WorkoutSet => ({ id: `${exercise_key}${i}`, day, exercise_key, muscle: 'chest', set_no: 1, reps: 10, weight_kg: 20 }));
  const sheet = buildSheet([], [
    // Done once, but last; done often; and done often a year ago.
    ...did('pec-deck', '2026-12-23'), ...did('bench-press', '2026-12-20', '2026-12-16', '2026-12-12'), ...did('pushup', '2026-01-02', '2026-01-04', '2026-01-06', '2026-01-08'),
  ], []);
  const chest = EXERCISES.filter(e => e.muscle === 'chest').sort(mostUsed(sheet)).map(e => e.key);
  expect(chest.slice(0, 5)).toEqual(['bench-press', 'pec-deck', 'pushup', 'incline-bench', 'db-press']);
});
