/**
 * The log sheet's data and rules: what came before a day, exercises with their sets, what may be saved, and the
 * unsaved draft kept on this device. Client-safe, and shared with the Android app.
 */
import { EXERCISE_BY_KEY, customKey, e1rm, type CustomExerciseRow, type Exercise } from "./fit-exercises";
import { daysBetween } from "./fit-stats";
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
  /** How much each exercise is done: one per day, worth half after two months. Missing on a copy saved by an older app. */
  uses?: Record<string, number>;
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
  const uses: Record<string, number> = {};
  const newest = history.reduce((d, s) => (s.day > d ? s.day : d), "");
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
    byEx.forEach((v, key) => {
      last[key] ??= { day: d, sets: v };
      uses[key] = (uses[key] ?? 0) + 0.5 ** (daysBetween(d, newest) / 60);
    });
    const muscles = MUSCLES.filter((m) => rows.some((r) => r.muscle === m));
    const kind = muscles.join();
    const exercises = [...byEx].filter(([key]) => known.has(key)).map(([key, v]) => ({ key, sets: v }));
    if (exercises.length && !kinds.has(kind)) kinds.set(kind, { day: d, muscles, exercises });
  }
  return { sets, last, bests, uses, sessions: [...kinds.values()].slice(0, 12), custom };
}

/** Sorts exercises: the ones you do most first, the rest in the order they are listed. */
export const mostUsed = (sheet: Pick<DaySheet, "uses" | "last"> | null) => {
  const score = (key: string) => sheet?.uses?.[key] ?? (sheet?.last[key] ? 0.001 : 0);
  return (a: { key: string }, b: { key: string }) => score(b.key) - score(a.key);
};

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
  /** Set rows the server had when the day was opened. One it no longer has was deleted on another device, so it isn't sent back. */
  had?: string[];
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
export type Draft = { at: number; weight: string; weightTouched: boolean; weighed?: boolean; unit: Unit; gym: boolean | null; muscles: Muscle[]; blocks: Block[] | null; removed: string[]; /** Set rows the server had when this was kept. One that it no longer has was deleted on another device. */ sent?: string[] };

/** Numbers set but not logged yet: the next set of an exercise. */
export type Entry = Pick<Row, "weight" | "kg" | "reps" | "drop">;
/** A day as the website keeps it until it is finished. `cur` is the exercise on screen; `queue` came from a repeated workout. */
export type WebDraft = Draft & { queue?: string[]; cur?: string | null; entries?: Record<string, Entry>; kept?: Muscle[] };

/** The muscles a workout trained: those with sets, and picked ones that were kept without any. `empty` are left to ask about. */
export function trainedMuscles(withSets: Muscle[], picked: Muscle[], kept: Muscle[]): { list: Muscle[]; empty: Muscle[] } {
  if (!withSets.length) return { list: MUSCLES.filter((m) => picked.includes(m)), empty: [] };
  const has = (m: Muscle) => withSets.includes(m) || kept.includes(m);
  return { list: MUSCLES.filter((m) => withSets.includes(m) || (picked.includes(m) && has(m))), empty: picked.filter((m) => !has(m)) };
}

/** "20", "22.5": no trailing zero, as lifters write it. */
export const numText = (kg: number, unit: Unit) => {
  const n = fromKg(kg, unit);
  // Sets are stored to 0.1 kg, so 135 lb comes back as 134.9. Plates come in halves: a hair off one of those is that one.
  const half = Math.round(n * 2) / 2;
  return String(unit === "lb" && Math.abs(n - half) < 0.12 ? half : Math.round(n * 10) / 10);
};
/** 45 s, 2:05. */
export const holdText = (sec: number) => (sec < 60 ? `${sec} s` : `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`);
/** 20×12, 0×12, BW×12, 45 s, 10 kg 45 s: weight first, as everywhere in Fit. */
export const setText = (x: { kg: number; reps: number }, unit: Unit, ex?: Pick<Exercise, "timed" | "bodyweight">) =>
  ex?.timed ? `${x.kg ? `${numText(x.kg, unit)} ${unit} ` : ""}${holdText(x.reps)}` : `${x.kg || !ex?.bodyweight ? numText(x.kg, unit) : "BW"}×${x.reps}`;

/** One tap of plus or minus: the smallest pair of plates most gyms have. */
export const stepOf = (unit: Unit) => (unit === "lb" ? 5 : 2.5);
/** Lighter by about a quarter, to a weight that exists: 20 → 15, 5 → 2.5. In the unit on screen. */
export function lighter(now: number, unit: Unit) {
  const step = stepOf(unit);
  const to = Math.floor((now * 0.75) / step + 1e-6) * step;
  return to > 0 ? to : Math.round(now) / 2;
}
const num = (s: string) => (s.trim() === "" ? NaN : Number(s.replace(",", ".")));
export const rowKg = (r: Pick<Row, "weight" | "kg">, unit: Unit) => r.kg ?? Math.round((num(r.weight) || 0) * (unit === "lb" ? KG_PER_LB : 1) * 10) / 10;

/** What is missing from a set, or null when it can be ticked. A typed 0 is a weight (an empty bar, a machine with no plates); an empty field isn't. */
export function rowGap(r: Pick<Row, "weight" | "kg" | "reps">, unit: Unit, bodyweight = false, timed = false): "weight" | "reps" | null {
  const kg = rowKg(r, unit);
  if (!(kg <= 600) || kg < 0 || (r.kg === undefined && Number.isNaN(num(r.weight)) && (!bodyweight || r.weight.trim() !== ""))) return "weight";
  const reps = num(r.reps);
  return Number.isInteger(reps) && reps >= 1 && reps <= maxReps(timed) ? null : "reps";
}

/** No added weight reads as BW on a bodyweight exercise, and as 0 on any other. */
export const newRow = (s: DoneSet | null, unit: Unit, done = false, id: string = crypto.randomUUID(), bodyweight = false): Row =>
  s ? { id, reps: String(s.reps), weight: s.kg || !bodyweight ? numText(s.kg, unit) : "", kg: s.kg, done, ...(s.drop && { drop: true }) } : { id, reps: "", weight: "", done };

/** A block's unticked rows: last time's sets, or one empty row. */
export const planRows = (sets: DoneSet[] | undefined, unit: Unit, bodyweight = false) => (sets?.length ? sets.map((s) => newRow(s, unit, false, undefined, bodyweight)) : [newRow(null, unit)]);

export const inUnit = (blocks: Block[], from: Unit, to: Unit): Block[] =>
  blocks.map((b) => ({ ...b, rows: b.rows.map((r) => (r.weight.trim() ? { ...r, kg: rowKg(r, from), weight: numText(rowKg(r, from), to) } : r)) }));

/** Takes off the sets another device deleted. A drop whose first piece is gone begins the set instead. */
export function withoutGone<T extends { id: string; ids?: string[]; drop?: boolean }>(sets: T[], gone: ReadonlySet<string>): T[] {
  let lead = false;
  return sets.flatMap((s) => {
    if ((s.ids?.length ? s.ids : [s.id]).every((id) => gone.has(id))) {
      lead ||= !s.drop;
      return [];
    }
    const out = lead && s.drop ? { ...s, drop: undefined } : s;
    lead = false;
    return [out];
  });
}

/** The saved day as blocks, under the draft if there is one. Sets saved elsewhere since then are added, and ones deleted elsewhere stay deleted. */
export function buildBlocks(sheet: DaySheet, draft: Pick<Draft, "blocks" | "removed" | "sent"> | null, unit: Unit): Block[] {
  const there = new Set(sheet.sets.map((s) => s.id));
  const gone = new Set((draft?.sent ?? []).filter((id) => !there.has(id)));
  const blocks: Block[] = (draft?.blocks ?? []).map((b) => ({ ...b, rows: withoutGone(b.rows, gone) })).filter((b) => b.rows.length);
  const seen = new Set([...blocks.flatMap((b) => b.rows.map((r) => r.id)), ...(draft?.removed ?? [])]);
  for (const key of new Set(sheet.sets.map((s) => s.exercise_key))) {
    const bodyweight = EXERCISE_BY_KEY.get(key)?.bodyweight ?? sheet.custom.find((c) => customKey(c.id) === key)?.bodyweight;
    for (const s of pieces(sheet.sets.filter((x) => x.exercise_key === key))) {
      if (s.ids.some((id) => seen.has(id))) continue;
      const row = { ...newRow(s, unit, true, s.ids[0], bodyweight), ...(s.ids.length > 1 && { ids: s.ids }) };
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
export function readDraft(uid: string, day: string): WebDraft | null {
  try {
    const d = JSON.parse(localStorage.getItem(draftKey(uid, day)) ?? "null") as WebDraft | null;
    if (!d || !Array.isArray(d.muscles) || !Array.isArray(d.removed) || Date.now() - d.at > DRAFT_DAYS * 86_400_000) return null;
    return d;
  } catch {
    return null;
  }
}
export function writeDraft(uid: string, day: string, d: Omit<WebDraft, "at"> | null) {
  try {
    if (d) localStorage.setItem(draftKey(uid, day), JSON.stringify({ ...d, at: Date.now() }));
    else localStorage.removeItem(draftKey(uid, day));
  } catch {
    // Private browsing or full storage: the sheet still works, it just isn't kept.
  }
}

/**
 * Whether a set beats the same set last time: above 0 better, 0 the same, below 0 not as good. The first, heaviest piece
 * decides, then all the work in the set, then all its reps. A hold counts its weight times its seconds.
 */
export function versus(now: DoneSet[], last: DoneSet[], timed = false): number {
  const work = (s: DoneSet[]) => s.reduce((n, p) => n + p.kg * p.reps, 0);
  const reps = (s: DoneSet[]) => s.reduce((n, p) => n + p.reps, 0);
  const first = (s: DoneSet[]) => (timed ? 0 : e1rm(s[0].kg, s[0].reps));
  const gaps = [first(now) - first(last), work(now) - work(last), reps(now) - reps(last)];
  return gaps.find((g) => Math.abs(g) > 0.05) ?? 0;
}

/**
 * What the next set starts from: the same set last time. Once you have changed the weight today, the one you just used
 * is the better guess, and so it is for a set you didn't do last time. Null when there is nothing to go by.
 */
export function nextFrom(today: DoneSet[][], last: DoneSet[][]): { kg: number; reps: number | null } | null {
  const i = today.length;
  const before = today[i - 1]?.[0];
  const same = last[i]?.[0];
  if (same && (!before || before.kg === last[i - 1]?.[0].kg)) return { kg: same.kg, reps: same.reps };
  return before ? { kg: before.kg, reps: null } : null;
}
