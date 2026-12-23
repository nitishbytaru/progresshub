/**
 * The log sheet's data and rules: what came before a day, exercises with their sets, what may be saved, and the
 * unsaved draft kept on this device. Client-safe, and shared with the Android app.
 */
import { EXERCISE_BY_KEY, customKey, e1rm, type CustomExerciseRow } from "./fit-exercises";
import { KG_PER_LB, MUSCLES, fromKg, isMuscle, type Muscle, type Unit } from "./fit-units";

export type WorkoutSet = { id: string; day: string; exercise_key: string; muscle: Muscle; set_no: number; reps: number; weight_kg: number };
/** `drop`: the same set carried on with less weight, so it has no number of its own. */
export type DoneSet = { reps: number; kg: number; drop?: boolean };

/**
 * The pieces of one set share a `set_no`, heaviest first: 10 × 5 kg then 2 × 2.5 kg is one set of 12. A hold stores its
 * seconds in `reps`, which stops at 100, so a longer hold is several rows of one set at one weight, joined here.
 */
const PART = 100;
/** The longest hold, in seconds. */
export const MAX_HOLD = 3600;
const isTimed = (key: string) => Boolean(EXERCISE_BY_KEY.get(key)?.timed);
export const maxReps = (timed?: boolean) => (timed ? MAX_HOLD : 100);
type Piece = DoneSet & { ids: string[] };
function pieces(rows: WorkoutSet[]): Piece[] {
  const out: Piece[] = [];
  let no = 0;
  for (const s of [...rows].sort((a, b) => a.set_no - b.set_no || b.weight_kg - a.weight_kg || b.reps - a.reps)) {
    const p = out.at(-1);
    const same = p !== undefined && s.set_no === no;
    if (same && isTimed(s.exercise_key) && p.kg === s.weight_kg) {
      p.reps += s.reps;
      p.ids.push(s.id);
    } else out.push({ reps: s.reps, kg: s.weight_kg, ids: [s.id], ...(same && { drop: true }) });
    no = s.set_no;
  }
  return out;
}
/** The database rows of one piece. Ids after the first are made from it, so saving twice can't add a row twice. */
export function setRows(s: { id: string; ids?: string[]; reps: number }, timed: boolean): { id: string; reps: number }[] {
  const ids = s.ids?.length ? [...s.ids] : [s.id];
  const n = timed ? Math.max(1, Math.ceil(s.reps / PART)) : 1;
  for (let i = 1; ids.length < n; i++) {
    const id = s.id.slice(0, -2) + (parseInt(s.id.slice(-2), 16) ^ i).toString(16).padStart(2, "0");
    if (!ids.includes(id)) ids.push(id);
  }
  return ids.slice(0, n).map((id, i) => ({ id, reps: n === 1 ? s.reps : Math.min(PART, s.reps - i * PART) }));
}
/** An earlier workout that can be repeated: its exercises in the order they were done. */
export type Session = { day: string; muscles: Muscle[]; exercises: { key: string; sets: DoneSet[] }[] };
export type DaySheet = {
  sets: WorkoutSet[];
  /** Each exercise's sets the last time it was done before that day. */
  last: Record<string, { day: string; sets: DoneSet[] }>;
  /** Best estimated one-rep max per exercise in the year before that day; for a hold, its longest time. */
  bests: Record<string, number>;
  /** The latest workout of each kind (same muscles = same kind), newest first. */
  sessions: Session[];
  custom: CustomExerciseRow[];
};

/** What a record is measured by: the estimated one-rep max, or the seconds of a hold. */
export const scoreOf = (kg: number, reps: number, timed?: boolean) => (timed ? reps : e1rm(kg, reps));

/** `history` is the year before the day, oldest set first inside each day. */
export function buildSheet(sets: WorkoutSet[], history: WorkoutSet[], custom: CustomExerciseRow[]): DaySheet {
  const last: DaySheet["last"] = {};
  const bests: DaySheet["bests"] = {};
  const days = new Map<string, WorkoutSet[]>();
  for (const s of history) {
    days.set(s.day, [...(days.get(s.day) ?? []), s]);
  }
  const known = new Set([...EXERCISE_BY_KEY.keys(), ...custom.map((c) => customKey(c.id))]);
  const kinds = new Map<string, Session>();
  // Newest day first; inside a day, oldest set first.
  for (const [d, rows] of [...days].sort((a, b) => b[0].localeCompare(a[0]))) {
    const raw = new Map<string, WorkoutSet[]>();
    for (const s of rows) raw.set(s.exercise_key, [...(raw.get(s.exercise_key) ?? []), s]);
    const byEx = new Map<string, DoneSet[]>();
    raw.forEach((v, key) => {
      const done = pieces(v).map(({ reps, kg, drop }) => ({ reps, kg, ...(drop && { drop }) }));
      byEx.set(key, done);
      for (const s of done) bests[key] = Math.max(bests[key] ?? 0, scoreOf(s.kg, s.reps, isTimed(key)));
    });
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
  sets: { id: string; ids?: string[]; exercise: string; reps: number; kg: number; drop?: boolean }[];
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
    const timed = isTimed(s.exercise);
    const before = count.get(s.exercise) ?? 0;
    const set_no = s.drop && before ? before : before + 1;
    if (![s.id, ...(s.ids ?? [])].every((id) => UUID.test(id)) || !muscle) return { error: "One of those exercises no longer exists. Remove it and save again." } as const;
    if (!(reps >= 1 && reps <= maxReps(timed))) return { error: timed ? "A hold must be 1 second to 1 hour." : "Reps must be 1–100." } as const;
    if (!(weight_kg >= 0 && weight_kg <= 600)) return { error: "Weight on a set must be 0–600 kg." } as const;
    if (set_no > 30) return { error: "That's more than 30 sets of one exercise in a day." } as const;
    count.set(s.exercise, set_no);
    for (const row of setRows({ ...s, reps }, timed)) sets.push({ ...row, day: input.day, exercise_key: s.exercise, muscle, set_no, weight_kg });
  }
  const gym = sets.length > 0 || input.gym === true;
  const picked = new Set<Muscle>([...input.muscles.filter(isMuscle), ...sets.map((r) => r.muscle)]);
  return { sets, gym, muscles: gym ? MUSCLES.filter((m) => picked.has(m)) : [] };
}

/** One set. `kg` is the exact stored weight while its text is untouched, so units never drift. */
export type Row = { id: string; /** Every database row behind it (a long hold has several). */ ids?: string[]; reps: string; weight: string; kg?: number; done: boolean; drop?: boolean };
export type Block = { key: string; rows: Row[] };
export type Draft = { at: number; weight: string; weightTouched: boolean; weighed?: boolean; unit: Unit; gym: boolean | null; muscles: Muscle[]; blocks: Block[] | null; removed: string[] };

/** "20", "22.5": no trailing zero, as lifters write it. */
export const numText = (kg: number, unit: Unit) => String(Math.round(fromKg(kg, unit) * 10) / 10);
const num = (s: string) => (s.trim() === "" ? NaN : Number(s.replace(",", ".")));
export const rowKg = (r: Pick<Row, "weight" | "kg">, unit: Unit) => r.kg ?? Math.round((num(r.weight) || 0) * (unit === "lb" ? KG_PER_LB : 1) * 10) / 10;

/** What is missing from a set, or null when it can be ticked. */
export function rowGap(r: Pick<Row, "weight" | "kg" | "reps">, unit: Unit, bodyweight = false, timed = false): "weight" | "reps" | null {
  const kg = rowKg(r, unit);
  if (!(kg <= 600) || kg < 0 || (!bodyweight && !(kg > 0))) return "weight";
  const reps = num(r.reps);
  return reps >= 1 && reps <= maxReps(timed) ? null : "reps";
}

export const newRow = (s: DoneSet | null, unit: Unit, done = false, id: string = crypto.randomUUID()): Row =>
  s ? { id, reps: String(s.reps), weight: s.kg ? numText(s.kg, unit) : "", kg: s.kg, done, ...(s.drop && { drop: true }) } : { id, reps: "", weight: "", done };

/** A block's unticked rows: last time's sets, or one empty row. */
export const planRows = (sets: DoneSet[] | undefined, unit: Unit) => (sets?.length ? sets.map((s) => newRow(s, unit)) : [newRow(null, unit)]);

export const inUnit = (blocks: Block[], from: Unit, to: Unit): Block[] =>
  blocks.map((b) => ({ ...b, rows: b.rows.map((r) => (r.weight.trim() ? { ...r, kg: rowKg(r, from), weight: numText(rowKg(r, from), to) } : r)) }));

/** The saved day as blocks, under the draft if there is one. Sets saved elsewhere since then are added, not lost. */
export function buildBlocks(sheet: DaySheet, draft: Pick<Draft, "blocks" | "removed"> | null, unit: Unit): Block[] {
  const blocks: Block[] = (draft?.blocks ?? []).map((b) => ({ ...b, rows: [...b.rows] }));
  const seen = new Set([...blocks.flatMap((b) => b.rows.map((r) => r.id)), ...(draft?.removed ?? [])]);
  for (const key of new Set(sheet.sets.map((s) => s.exercise_key))) {
    for (const s of pieces(sheet.sets.filter((x) => x.exercise_key === key))) {
      if (s.ids.some((id) => seen.has(id))) continue;
      const row = { ...newRow(s, unit, true, s.ids[0]), ...(s.ids.length > 1 && { ids: s.ids }) };
      const b = blocks.find((x) => x.key === key);
      if (b) b.rows.push(row);
      else blocks.push({ key, rows: [row] });
    }
  }
  return blocks;
}

/** Rows as sets: each starts with its first piece and holds the drops after it. */
export const bySet = <T extends { drop?: boolean }>(rows: T[]): T[][] =>
  rows.reduce<T[][]>((sets, r) => (r.drop && sets.length ? [...sets.slice(0, -1), [...sets[sets.length - 1], r]] : [...sets, [r]]), []);

/** Takes one row off. If it began a set, the next piece begins it instead, so it never joins the set before. */
export const withoutRow = (rows: Row[], id: string): Row[] => {
  const i = rows.findIndex((r) => r.id === id);
  return rows.filter((_, j) => j !== i).map((r, j) => (j === i && r.drop && !rows[i].drop ? { ...r, drop: undefined } : r));
};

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
