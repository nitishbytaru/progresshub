import AsyncStorage from '@react-native-async-storage/async-storage';
import type { CustomExerciseRow } from '../../src/lib/fit-exercises';
import { EXERCISE_BY_KEY, customKey } from '../../src/lib/fit-exercises';
import { rowKg, setRows, type Block, type Row } from '../../src/lib/fit-sheet';
import { MUSCLES, overlaps, type Muscle, type Unit } from '../../src/lib/fit-units';
import { OFFLINE } from './data';
import { saveDay } from './fit-data';

/** The numbers on screen for the next set, before it is logged. */
export type Entry = Pick<Row, 'weight' | 'kg' | 'reps' | 'drop'>;

/**
 * A day's training while it is being filled in. The phone's copy is written at every tap, and the server's after each
 * exercise, so a closed app or a gym with no signal never costs a set.
 */
export type Workout = {
  day: string;
  /** Last change, in ms. */
  at: number;
  /** New with every change, so a save knows whether something changed while it ran. */
  rev: string;
  unit: Unit;
  gym: boolean | null;
  muscles: Muscle[];
  /** Muscles that count without a set: saved on this day before, or confirmed at the end. */
  kept: Muscle[];
  /** Logged sets only. */
  blocks: Block[];
  removed: string[];
  /** Exercises lined up by "Repeat". */
  queue: string[];
  /** Weighed in here; null leaves the day's weight alone. */
  kg: number | null;
  /** The last weight known, for a day without one. */
  carry: number | null;
  own: CustomExerciseRow[];
  /** The exercise on the screen. */
  cur: string | null;
  /** Numbers changed by hand and not logged yet, per exercise. */
  entries: Record<string, Entry>;
  /** The set just logged fell short: how many reps are left for a lighter weight. */
  short: { key: string; left: number } | null;
  /** Filled in on the day itself. */
  live: boolean;
  open: boolean;
  /** The server doesn't have the latest yet. */
  pending: boolean;
};

/** This long after the last tap, a workout counts as over. */
const OVER_MS = 4 * 3_600_000;
export const isLive = (w: Workout) => w.live && w.open && w.gym === true && Date.now() - w.at < OVER_MS;

const prefix = (uid: string) => `cache:${uid}:workout:`;
const parse = (json: string | null): Workout | null => {
  try {
    const w = JSON.parse(json ?? 'null') as Workout | null;
    return w && Array.isArray(w.blocks) && Array.isArray(w.removed) ? w : null;
  } catch {
    return null;
  }
};

// Writes go to the phone one after another. A slow server never holds them up: saves have a line of their own.
let writes: Promise<unknown> = Promise.resolve();
const write = <T>(fn: () => Promise<T>) => {
  const run = writes.then(fn, fn);
  writes = run.catch(() => undefined);
  return run;
};
let saves: Promise<unknown> = Promise.resolve();

export const putWorkout = (uid: string, w: Workout) => void write(() => AsyncStorage.setItem(prefix(uid) + w.day, JSON.stringify(w))).catch(() => undefined);
export const readWorkout = (uid: string, day: string) => write(async () => parse(await AsyncStorage.getItem(prefix(uid) + day))).catch(() => null);
export async function listWorkouts(uid: string): Promise<Workout[]> {
  return write(async () => {
    const keys = (await AsyncStorage.getAllKeys()).filter(k => k.startsWith(prefix(uid)));
    return (await Promise.all(keys.map(k => AsyncStorage.getItem(k)))).map(parse).filter(w => w !== null);
  }).catch(() => []);
}

/** Days saved with the weight before them, because nobody weighed in: their "Weigh in" badge stays. */
const carriedKey = (uid: string) => `cache:${uid}:carried`;
export const readCarried = async (uid: string): Promise<string[]> => {
  try {
    return JSON.parse((await AsyncStorage.getItem(carriedKey(uid))) ?? '[]');
  } catch {
    return [];
  }
};

const muscleOf = (key: string, own: CustomExerciseRow[]) => EXERCISE_BY_KEY.get(key)?.muscle ?? own.find(c => customKey(c.id) === key)?.muscle;
const timed = (key: string) => Boolean(EXERCISE_BY_KEY.get(key)?.timed);
/** Every database row behind a logged row. */
export const rowIds = (key: string, r: Row) => setRows({ id: r.id, ids: r.ids, reps: Number(r.reps) }, timed(key)).map(x => x.id);

/** The muscles a workout trained: those with sets, and picked ones that have sets as part of them or were kept. */
export function trained(w: Workout): { list: Muscle[]; empty: Muscle[] } {
  const sets = w.blocks.filter(b => b.rows.length).map(b => muscleOf(b.key, w.own)).filter(m => m !== undefined);
  if (!sets.length) return { list: w.muscles, empty: [] };
  const has = (m: Muscle) => overlaps(sets, m) || w.kept.includes(m);
  return { list: MUSCLES.filter(m => sets.includes(m) || (w.muscles.includes(m) && has(m))), empty: w.muscles.filter(m => !has(m)) };
}

/** Sends a day to the server if it has something new. Returns what went wrong, or null. */
export function syncWorkout(uid: string, day: string): Promise<string | null> {
  const run = async () => {
    const w = await readWorkout(uid, day);
    if (!w) return null;
    const sets = w.blocks.flatMap(b => b.rows.map(r => ({ id: r.id, ids: r.ids, drop: r.drop, exercise: b.key, reps: Number(r.reps), kg: rowKg(r, w.unit) })));
    // Only "Gym" was tapped so far: nothing worth a day in the log yet.
    if (w.gym === null || (w.open && !sets.length && !w.removed.length && w.kg === null)) return null;
    let carried: boolean | undefined;
    if (w.pending) {
      const keep = new Set(w.blocks.flatMap(b => b.rows.flatMap(r => rowIds(b.key, r))));
      const r = await saveDay(uid, { day, kg: w.kg, gym: w.gym, muscles: trained(w).list, sets, removed: [...new Set(w.removed)].filter(id => !keep.has(id)) }, w.own, w.carry).catch(() => ({ error: OFFLINE, carried: undefined }));
      if (r.error) return r.error;
      carried = r.carried;
    }
    await write(async () => {
      const now = parse(await AsyncStorage.getItem(prefix(uid) + day));
      if (now?.rev === w.rev) {
        if (w.open) await AsyncStorage.setItem(prefix(uid) + day, JSON.stringify({ ...w, pending: false }));
        else await AsyncStorage.removeItem(prefix(uid) + day);
      }
      if (carried || w.kg !== null) {
        const days = (await readCarried(uid)).filter(d => d !== day);
        await AsyncStorage.setItem(carriedKey(uid), JSON.stringify((carried ? [...days, day] : days).slice(-400)));
      }
    });
    return null;
  };
  const next = saves.then(run, run).catch(() => OFFLINE);
  saves = next;
  return next;
}

/** Sends whatever is still waiting, and forgets workouts that are over and saved. Returns what is left. */
export async function flushWorkouts(uid: string): Promise<Workout[]> {
  for (const w of await listWorkouts(uid)) {
    await syncWorkout(uid, w.day);
    if (!w.open || isLive(w)) continue;
    await write(async () => {
      const now = parse(await AsyncStorage.getItem(prefix(uid) + w.day));
      // Only "Gym" was tapped, hours ago: it would wait to be sent for ever.
      const empty = now && Date.now() - now.at >= OVER_MS && now.kg === null && !now.removed.length && !now.blocks.some(b => b.rows.length);
      if (now && (!now.pending || empty) && !isLive(now)) await AsyncStorage.removeItem(prefix(uid) + w.day);
    }).catch(() => undefined);
  }
  return listWorkouts(uid);
}
