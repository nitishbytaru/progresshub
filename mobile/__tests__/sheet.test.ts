import { buildBlocks, buildSheet, bySet, dayRows, setRows, withoutRow, type WorkoutSet } from '../../src/lib/fit-sheet';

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
