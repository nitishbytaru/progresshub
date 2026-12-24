import { EXERCISES } from '../../src/lib/fit-exercises';
import { cleanSaid, matchExercise, saidBlock, saidText } from '../../src/lib/fit-say';
import { nextSession, rankMuscles, homeStats } from '../../src/lib/fit-next';

const find = (name: string, muscle: 'chest' | 'legs' | 'biceps' | 'back' | null = null) => matchExercise({ name, muscle }, EXERCISES).ex?.name ?? null;

test('a clear name finds its exercise, in the words lifters use', () => {
  expect(find('Bench press', 'chest')).toBe('Bench press');
  expect(find('bench', 'chest')).toBe('Bench press');
  expect(find('db curls')).toBe('Dumbbell curl');
  expect(find('RDL', 'legs')).toBe('Romanian deadlift');
  expect(find('pull ups', 'back')).toBe('Pull-up');
  expect(find('OHP')).toBe('Overhead press');
});
test('an unclear name is asked about, never guessed', () => {
  for (const name of ['bicep curl', 'curls', 'incline dumbbell', 'zercher thingy', 'zorbing']) expect(find(name)).toBeNull();
  const { near } = matchExercise({ name: 'bicep curl', muscle: 'biceps' }, EXERCISES);
  expect(near.map(e => e.name)).toEqual(expect.arrayContaining(['Barbell curl', 'Dumbbell curl']));
});
test('impossible sets are left out, and a missing weight stays missing', () => {
  const [said] = cleanSaid([{ name: 'Bench press', muscle: 'chest', sets: [{ reps: 10, weight: 135, unit: 'lb' }, { reps: 8, weight: null }, { reps: 0, weight: 20 }, { reps: 5, weight: 9999 }, { reps: 5, weight: 0 }] }, { name: '' }, null], 'kg');
  const bench = EXERCISES[0];
  expect(said.sets.map(s => saidText(s, 'lb', bench))).toEqual(['135 lb × 10', '? × 8', '0 lb × 5']);
  expect(saidBlock(said.sets, bench, 'lb').rows.map(r => r.done)).toEqual([true, false, true]);
  expect(cleanSaid('nonsense', 'kg')).toEqual([]);
});
test('train next: the longest rest, or the plan when there is one', () => {
  const day = (d: string, muscles: 'chest'[] | 'back'[]) => ({ day: d, kg: 80, gym: true, muscles });
  const logs = [day('2026-12-22', ['chest']), day('2026-12-10', ['back'])];
  expect(rankMuscles(homeStats(logs, '2026-12-24').muscles).next).not.toBe('chest');
  expect(nextSession(null, logs, '2026-12-24', 4)).toBeNull();
});
