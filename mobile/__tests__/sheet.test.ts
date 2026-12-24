import { buildBlocks, buildSheet, bySet, dayRows, rowGap, setRows, withoutGone, withoutRow, type Row, type WorkoutSet, nextFrom, versus } from '../../src/lib/fit-sheet';

const uuid = (n: number) => `00000000-0000-4000-8000-0000000000${n.toString(16).padStart(2, '0')}`;
const day = '2026-12-23';
const save = (sets: Parameters<typeof dayRows>[0]['sets']) => {
  const r = dayRows({ day, kg: 70, gym: true, muscles: ['chest'], sets, removed: [] }, []);
  if ('error' in r) throw new Error(r.error);
  return r.sets;
};
/** Saved, read back in any order, and shown again. */
const again = (rows: WorkoutSet[]) => buildBlocks(buildSheet([...rows].reverse(), [], []), null, 'kg')[0].rows;
const text = (rows: { reps: string; weight: string; drop?: boolean }[]) => bySet(rows).map(x => x.map(r => `${r.reps}x${r.weight || 'BW'}`).join('+'));

test('a set split over two weights stays one set', () => {
  const rows = save([
    { id: uuid(1), exercise: 'bench-press', reps: 12, kg: 5 },
    { id: uuid(2), exercise: 'bench-press', reps: 10, kg: 5 },
    { id: uuid(3), exercise: 'bench-press', reps: 2, kg: 2.5, drop: true },
    { id: uuid(4), exercise: 'bench-press', reps: 12, kg: 2.5 },
  ]);
  expect(rows.map(r => r.set_no)).toEqual([1, 2, 2, 3]);
  expect(text(again(rows))).toEqual(['12x5', '10x5+2x2.5', '12x2.5']);
});

test('last time is offered again with its split sets', () => {
  const rows = save([{ id: uuid(1), exercise: 'bench-press', reps: 7, kg: 20 }, { id: uuid(2), exercise: 'bench-press', reps: 5, kg: 15, drop: true }]);
  const sheet = buildSheet([], rows, []);
  expect(sheet.last['bench-press'].sets).toEqual([{ reps: 7, kg: 20 }, { reps: 5, kg: 15, drop: true }]);
});

test('a long plank is several rows but one hold, and saving twice changes nothing', () => {
  const hold = { id: uuid(1), exercise: 'plank', reps: 250, kg: 0 };
  const rows = save([hold]);
  expect(rows.map(r => [r.set_no, r.reps])).toEqual([[1, 100], [1, 100], [1, 50]]);
  expect(save([hold])).toEqual(rows);
  const [row] = again(rows);
  expect(row).toMatchObject({ reps: '250', weight: '' });
  // Read back and saved again: the same three ids, whichever came first.
  expect(setRows({ id: row.id, ids: row.ids, reps: 250 }, true).map(r => r.id).sort()).toEqual(rows.map(r => r.id).sort());
  expect(buildSheet([], rows, []).bests.plank).toBe(250);
  expect(new Set(setRows({ id: uuid(7), reps: 3600 }, true).map(r => r.id)).size).toBe(36);
});

test('taking off the start of a set never joins its rest to the set before', () => {
  const rows = again(save([{ id: uuid(1), exercise: 'bench-press', reps: 12, kg: 20 }, { id: uuid(2), exercise: 'bench-press', reps: 7, kg: 20 }, { id: uuid(3), exercise: 'bench-press', reps: 5, kg: 15, drop: true }]));
  expect(text(withoutRow(rows, uuid(2)))).toEqual(['12x20', '5x15']);
  expect(text(withoutRow(rows, uuid(1)))).toEqual(['7x20+5x15']);
});

test('reps stay within what the server accepts', () => {
  expect(dayRows({ day, kg: 70, gym: true, muscles: [], sets: [{ id: uuid(1), exercise: 'bench-press', reps: 101, kg: 5 }], removed: [] }, [])).toHaveProperty('error');
  expect(dayRows({ day, kg: 70, gym: true, muscles: [], sets: [{ id: uuid(1), exercise: 'plank', reps: 3601, kg: 0 }], removed: [] }, [])).toHaveProperty('error');
});

test('a typed 0 is a weight, an empty field is not, and a bodyweight set needs neither', () => {
  expect(rowGap({ weight: '0', reps: '12' }, 'kg')).toBeNull();
  expect(rowGap({ weight: '0', reps: '12' }, 'lb')).toBeNull();
  expect(rowGap({ weight: '', reps: '12' }, 'kg')).toBe('weight');
  expect(rowGap({ weight: ',', reps: '12' }, 'kg')).toBe('weight');
  expect(rowGap({ weight: '601', reps: '12' }, 'kg')).toBe('weight');
  expect(rowGap({ weight: '', reps: '12' }, 'kg', true)).toBeNull();
  const [row] = again(save([{ id: uuid(1), exercise: 'bench-press', reps: 12, kg: 0 }]));
  expect(row).toMatchObject({ weight: '0', kg: 0 });
  expect(rowGap(row, 'kg')).toBeNull();
});

test('a set against the same set last time', () => {
  const s = (...x: [number, number][]) => x.map(([kg, reps]) => ({ kg, reps }));
  expect(versus(s([7, 12]), s([7, 10], [5, 2]))).toBeGreaterThan(0);
  expect(versus(s([7, 10], [5, 1]), s([7, 10], [5, 2]))).toBeLessThan(0);
  expect(versus(s([7, 12]), s([7, 12]))).toBe(0);
  // Bodyweight: only the reps count. A hold: weight times seconds.
  expect(versus(s([0, 11]), s([0, 10]))).toBeGreaterThan(0);
  expect(versus(s([24, 40]), s([24, 45]), true)).toBeLessThan(0);
  const last = [s([5, 12]), s([7, 12])];
  expect(nextFrom([], last)).toEqual({ kg: 5, reps: 12 });
  expect(nextFrom([s([5, 9])], last)).toEqual({ kg: 7, reps: 12 });
  // A new weight today beats last time's plan, and so does the last weight once last time had no more sets.
  expect(nextFrom([s([10, 12])], last)).toEqual({ kg: 10, reps: null });
  expect(nextFrom([...last, s([7, 8])], last)).toEqual({ kg: 7, reps: null });
  expect(nextFrom([], [])).toBeNull();
});

describe('sets deleted on another device', () => {
  const row = (id: string, drop?: boolean): Row => ({ id, reps: '10', weight: '20', kg: 20, done: true, ...(drop && { drop }) });
  const dbRow = (id: string, set_no: number) => ({ id, day: '2026-12-24', exercise_key: 'bench-press', muscle: 'chest' as const, set_no, reps: 10, weight_kg: 20 });
  const ids = (blocks: { rows: Row[] }[]) => blocks.flatMap(b => b.rows.map(r => r.id));

  test('stay deleted, while sets never sent stay in the draft', () => {
    const draft = { blocks: [{ key: 'bench-press', rows: [row('a'), row('b'), row('new')] }], removed: [], sent: ['a', 'b'] };
    expect(ids(buildBlocks(buildSheet([dbRow('a', 1)], [], []), draft, 'kg'))).toEqual(['a', 'new']);
    expect(ids(buildBlocks(buildSheet([], [], []), { ...draft, blocks: [{ key: 'bench-press', rows: [row('a')] }] }, 'kg'))).toEqual([]);
  });
  test('an old draft that never kept what was sent loses nothing', () => {
    expect(ids(buildBlocks(buildSheet([], [], []), { blocks: [{ key: 'bench-press', rows: [row('a')] }], removed: [] }, 'kg'))).toEqual(['a']);
  });
  test('a drop whose first piece is gone begins the set', () => {
    expect(withoutGone([row('a'), row('b'), row('c', true)], new Set(['b'])).map(r => Boolean(r.drop))).toEqual([false, false]);
    expect(withoutGone([row('a'), row('b', true), row('c', true)], new Set(['b'])).map(r => Boolean(r.drop))).toEqual([false, true]);
  });
});
