import { EXERCISE_PHOTOS } from '../src/exercise-photos';
import { hexOf } from '../src/fit-kit';
import { EXERCISES } from '../../src/lib/fit-exercises';

test('exercise colours turn into the hex a browser shows', () => {
  expect(hexOf('oklch(1 0 0)')).toBe('#ffffff');
  expect(hexOf('oklch(0.628 0.2577 29.23)')).toBe('#ff0000');
  EXERCISES.forEach(e => expect(hexOf(e.color)).toMatch(/^#[0-9a-f]{6}$/));
});

test('every built-in exercise has photos', () => {
  expect(EXERCISES.filter(e => !EXERCISE_PHOTOS[e.key]).map(e => e.key)).toEqual([]);
});
