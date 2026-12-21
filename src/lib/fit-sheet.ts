/**
 * The log sheet's data and rules: what came before a day, exercises with their sets, what may be saved, and the
 * unsaved draft kept on this device. Client-safe, and shared with the Android app.
 */
import { EXERCISE_BY_KEY, customKey, e1rm, type CustomExerciseRow } from "./fit-exercises";
import { KG_PER_LB, MUSCLES, fromKg, isMuscle, type Muscle, type Unit } from "./fit-units";

export type WorkoutSet = { id: string; day: string; exercise_key: string; muscle: Muscle; set_no: number; reps: number; weight_kg: number };
export type DoneSet = { reps: number; kg: number };
/** An earlier workout that can be repeated: its exercises in the order they were done. */
export type Session = { day: string; muscles: Muscle[]; exercises: { key: string; sets: DoneSet[] }[] };
export type DaySheet = {
  sets: WorkoutSet[];
  /** Each exercise's sets the last time it was done before that day. */
  last: Record<string, { day: string; sets: DoneSet[] }>;
  /** Best estimated one-rep max per exercise in the year before that day. */
  bests: Record<string, number>;
  /** The latest workout of each kind (same muscles = same kind), newest first. */
  sessions: Session[];
  custom: CustomExerciseRow[];
};

/** `history` is the year before the day, oldest set first inside each day. */
export function buildSheet(sets: WorkoutSet[], history: WorkoutSet[], custom: CustomExerciseRow[]): DaySheet {
  const last: DaySheet["last"] = {};
  const bests: DaySheet["bests"] = {};
  const days = new Map<string, WorkoutSet[]>();
  for (const s of history) {
    bests[s.exercise_key] = Math.max(bests[s.exercise_key] ?? 0, e1rm(s.weight_kg, s.reps));
    days.set(s.day, [...(days.get(s.day) ?? []), s]);
  }
  const known = new Set([...EXERCISE_BY_KEY.keys(), ...custom.map((c) => customKey(c.id))]);
  const kinds = new Map<string, Session>();
  // Newest day first; inside a day, oldest set first.
  for (const [d, rows] of [...days].sort((a, b) => b[0].localeCompare(a[0]))) {
    const byEx = new Map<string, DoneSet[]>();
    for (const s of rows) byEx.set(s.exercise_key, [...(byEx.get(s.exercise_key) ?? []), { reps: s.reps, kg: s.weight_kg }]);
    byEx.forEach((v, key) => (last[key] ??= { day: d, sets: v }));
    const muscles = MUSCLES.filter((m) => rows.some((r) => r.muscle === m));
    const kind = muscles.join();
    const exercises = [...byEx].filter(([key]) => known.has(key)).map(([key, v]) => ({ key, sets: v }));
    if (exercises.length && !kinds.has(kind)) kinds.set(kind, { day: d, muscles, exercises });
  }
  return { sets, last, bests, sessions: [...kinds.values()].slice(0, 12), custom };
}

export type DayInput = {
  day: string;
  /** Body weight. Null keeps the one already saved for that day. */
  kg: number | null;
  gym: boolean;
  muscles: string[];
  /** Every ticked set, in order. Ids are made on the device, so saving again after a lost reply can't add a set twice. */
  sets: { id: string; exercise: string; reps: number; kg: number }[];
  /** Saved sets that were taken off the day. */
  removed: string[];
};

export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** What a day's save writes, or what is wrong with it. Muscles come from the library or your own exercises, never from the sheet. */
export function dayRows(input: DayInput, custom: CustomExerciseRow[]) {
  const muscleOf = new Map<string, Muscle>([...[...EXERCISE_BY_KEY].map(([k, e]) => [k, e.muscle] as const), ...custom.map((c) => [customKey(c.id), c.muscle] as const)]);
  const count = new Map<string, number>();
  const sets: WorkoutSet[] = [];
  for (const s of input.sets) {
    const muscle = muscleOf.get(s.exercise);
    const reps = Math.round(Number(s.reps));
    const weight_kg = Math.round(Number(s.kg) * 10) / 10;
    const set_no = (count.get(s.exercise) ?? 0) + 1;
    if (!UUID.test(s.id) || !muscle) return { error: "One of those exercises no longer exists. Remove it and save again." } as const;
    if (!(reps >= 1 && reps <= 100)) return { error: "Reps must be 1–100." } as const;
    if (!(weight_kg >= 0 && weight_kg <= 600)) return { error: "Weight on a set must be 0–600 kg." } as const;
    if (set_no > 30) return { error: "That's more than 30 sets of one exercise in a day." } as const;
    count.set(s.exercise, set_no);
    sets.push({ id: s.id, day: input.day, exercise_key: s.exercise, muscle, set_no, reps, weight_kg });
  }
  const gym = sets.length > 0 || input.gym === true;
  const picked = new Set<Muscle>([...input.muscles.filter(isMuscle), ...sets.map((r) => r.muscle)]);
  return { sets, gym, muscles: gym ? MUSCLES.filter((m) => picked.has(m)) : [] };
}

/** One set. `kg` is the exact stored weight while its text is untouched, so units never drift. */
export type Row = { id: string; reps: string; weight: string; kg?: number; done: boolean };
export type Block = { key: string; rows: Row[] };
export type Draft = { at: number; weight: string; weightTouched: boolean; weighed?: boolean; unit: Unit; gym: boolean | null; muscles: Muscle[]; blocks: Block[] | null; removed: string[] };

/** "20", "22.5": no trailing zero, as lifters write it. */
export const numText = (kg: number, unit: Unit) => String(Math.round(fromKg(kg, unit) * 10) / 10);
const num = (s: string) => (s.trim() === "" ? NaN : Number(s.replace(",", ".")));
export const rowKg = (r: Row, unit: Unit) => r.kg ?? Math.round((num(r.weight) || 0) * (unit === "lb" ? KG_PER_LB : 1) * 10) / 10;

/** What is missing from a set, or null when it can be ticked. */
export function rowGap(r: Row, unit: Unit, bodyweight = false): "weight" | "reps" | null {
  const kg = rowKg(r, unit);
  if (!(kg <= 600) || kg < 0 || (!bodyweight && !(kg > 0))) return "weight";
  const reps = num(r.reps);
  return reps >= 1 && reps <= 100 ? null : "reps";
}

export const newRow = (s: DoneSet | null, unit: Unit, done = false, id: string = crypto.randomUUID()): Row =>
  s ? { id, reps: String(s.reps), weight: s.kg ? numText(s.kg, unit) : "", kg: s.kg, done } : { id, reps: "", weight: "", done };

/** A block's unticked rows: last time's sets, or one empty row. */
export const planRows = (sets: DoneSet[] | undefined, unit: Unit) => (sets?.length ? sets.map((s) => newRow(s, unit)) : [newRow(null, unit)]);

export const inUnit = (blocks: Block[], from: Unit, to: Unit): Block[] =>
  blocks.map((b) => ({ ...b, rows: b.rows.map((r) => (r.weight.trim() ? { ...r, kg: rowKg(r, from), weight: numText(rowKg(r, from), to) } : r)) }));

/** The saved day as blocks, under the draft if there is one. Sets saved elsewhere since then are added, not lost. */
export function buildBlocks(sheet: DaySheet, draft: Draft | null, unit: Unit): Block[] {
  const blocks: Block[] = (draft?.blocks ?? []).map((b) => ({ ...b, rows: [...b.rows] }));
  const seen = new Set([...blocks.flatMap((b) => b.rows.map((r) => r.id)), ...(draft?.removed ?? [])]);
  for (const s of sheet.sets) {
    if (seen.has(s.id)) continue;
    const row = newRow({ reps: s.reps, kg: s.weight_kg }, unit, true, s.id);
    const b = blocks.find((x) => x.key === s.exercise_key);
    if (b) b.rows.push(row);
    else blocks.push({ key: s.exercise_key, rows: [row] });
  }
  return blocks;
}

/** Workouts worth repeating for the picked muscles: the same day first, then ones that share a muscle. Newest first. */
export function repeatable(sessions: Session[], muscles: Muscle[], n = 2): Session[] {
  if (!muscles.length) return sessions.slice(0, n);
  const score = (s: Session) => {
    const shared = muscles.filter((m) => s.muscles.includes(m)).length;
    return shared * 10 - (s.muscles.length - shared) * 3 - (muscles.length - shared) * 3 - (shared ? 0 : 1000);
  };
  return sessions.map((s, i) => ({ s, i, p: score(s) })).filter((x) => x.p > -500).sort((a, b) => b.p - a.p || a.i - b.i).slice(0, n).map((x) => x.s);
}

const DRAFT_DAYS = 14;
const draftKey = (uid: string, day: string) => `fit-log:${uid}:${day}`;
export function readDraft(uid: string, day: string): Draft | null {
  try {
    const d = JSON.parse(localStorage.getItem(draftKey(uid, day)) ?? "null") as Draft | null;
    if (!d || !Array.isArray(d.muscles) || !Array.isArray(d.removed) || Date.now() - d.at > DRAFT_DAYS * 86_400_000) return null;
    return d;
  } catch {
    return null;
  }
}
export function writeDraft(uid: string, day: string, d: Omit<Draft, "at"> | null) {
  try {
    if (d) localStorage.setItem(draftKey(uid, day), JSON.stringify({ ...d, at: Date.now() }));
    else localStorage.removeItem(draftKey(uid, day));
  } catch {
    // Private browsing or full storage: the sheet still works, it just isn't kept.
  }
}
