import { laps, withDeltas } from '../../src/lib/progress';
import { CIRCUIT_LENGTH, circuitDash } from '../../src/lib/circuit';

const days = (...totals: number[]) => withDeltas(totals.map((total, i) => ({ date: `2026-12-0${i + 1}`, total })));

test('laps: best ever is purple, up on the log before or average is green, the rest are yellow', () => {
  // gains: -, 10, 30, 20, 25, then 24 (less than the day before, but over the average) and a real slow day
  expect([...laps(days(0, 10, 40, 60, 85, 109, 114)).values()]).toEqual(['faster', 'best', 'faster', 'faster', 'faster', 'slower']);
});
test('laps: one gain is not a record, and no growth is never best', () => {
  expect([...laps(days(0, 10)).values()]).toEqual(['faster']);
  expect([...laps(days(10, 10, 10)).values()]).toEqual(['slower', 'slower']);
  expect(laps([]).size).toBe(0);
});
test('circuit: stays on the road past the finish', () => {
  expect(circuitDash(50).done).toBeCloseTo(CIRCUIT_LENGTH / 2);
  expect(circuitDash(140).done).toBe(CIRCUIT_LENGTH);
  expect(circuitDash(-5).done).toBe(0);
});
