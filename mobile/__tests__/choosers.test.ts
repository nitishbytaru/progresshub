import { nudge } from '../src/fit-choosers';
import { EXERCISE_PHOTOS } from '../src/exercise-photos';
import { EXERCISES } from '../../src/lib/fit-exercises';

const o = { step: 0.1, start: 72.4, min: 0, max: 400 };
test('plus and minus step from the typed number, without rounding drift', () => {
  expect(nudge('', 1, o)).toBe('72.5');
  expect(nudge('', 1, { step: 2.5, start: 0, min: 0, max: 600 })).toBe('2.5');
  expect(nudge('76.2', 1, o)).toBe('76.3');
  expect(nudge('76,2', -1, o)).toBe('76.1');
  expect(nudge('0', -1, o)).toBe('0');
  expect(nudge('400', 1, o)).toBe('400');
  expect(nudge('abc', 1, o)).toBe('72.5');
});

test('every built-in exercise has photos', () => {
  expect(EXERCISES.filter(e => !EXERCISE_PHOTOS[e.key]).map(e => e.key)).toEqual([]);
});
