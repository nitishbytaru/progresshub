/**
 * "Say it or paste it": a workout in someone's own words, turned into sets to review. The AI only reads the words
 * (fit-say-ai.ts); everything here is checked in code and nothing is saved from it. Shared with the Android app.
 */
import { EVERYDAY, EXERCISES, type Exercise } from "./fit-exercises";
import { maxReps, newRow, numText, rowGap, type Block } from "./fit-sheet";
import { KG_PER_LB, isMuscle, withArmParts, type Muscle, type Unit } from "./fit-units";

/** The longest text that is read. */
export const SAY_MAX = 1500;
export type SaidSet = { reps: number; /** Null: no weight was said. */ kg: number | null };
export type Said = { name: string; muscle: Muscle | null; sets: SaidSet[] };

const list = (v: unknown) => (Array.isArray(v) ? (v as unknown[]) : []);
const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);

/** The AI's answer, cleaned. Sets with impossible numbers are left out. `unit` is meant when no unit was said. */
export function cleanSaid(raw: unknown, unit: Unit): Said[] {
  return list(raw).slice(0, 20).flatMap((x): Said[] => {
    const e = (x ?? {}) as Record<string, unknown>;
    const name = typeof e.name === "string" ? e.name.trim().replace(/\s+/g, " ").slice(0, 60) : "";
    const sets = list(e.sets).slice(0, 30).flatMap((y): SaidSet[] => {
      const s = (y ?? {}) as Record<string, unknown>;
      const reps = Math.round(num(s.seconds) ?? num(s.reps) ?? 0);
      const weight = num(s.weight);
      const kg = weight === null ? null : Math.round(weight * ((s.unit === "lb" || s.unit === "kg" ? s.unit : unit) === "lb" ? KG_PER_LB : 1) * 10) / 10;
      return reps >= 1 && reps <= maxReps(true) && (kg === null || (kg >= 0 && kg <= 600)) ? [{ reps, kg }] : [];
    });
    return name && sets.length ? [{ name, muscle: isMuscle(e.muscle) ? e.muscle : null, sets }] : [];
  });
}

const SHORT: Record<string, string> = { db: "dumbbell", dbs: "dumbbell", dumbell: "dumbbell", bb: "barbell", ohp: "overhead press", rdl: "romanian deadlift", tri: "triceps", tricep: "triceps", bicep: "biceps", ext: "extension", lat: "lat", incl: "incline", flye: "fly", flies: "fly", military: "overhead" };
const words = (name: string) =>
  new Set(
    name
      .toLowerCase()
      .replace(/\b(pull|push|chin|sit|step)[\s-]?(up|down)s?\b/g, "$1$2")
      .split(/[^a-z0-9]+/)
      .flatMap((w) => (SHORT[w] ?? SHORT[w.replace(/s$/, "")] ?? w).split(" "))
      .map((w) => (w.length > 3 ? w.replace(/s$/, "") : w))
      .filter((w) => w && !["the", "with", "and", "on", "a", "of"].includes(w)),
  );
/** The muscle's own name as `words` writes it. */
const muscleWord = (m: Muscle) => (m === "chest" || m === "back" || m === "abs" ? m : m.replace(/s$/, ""));
const RANK = new Map(EXERCISES.map((e, i) => [e.key, i]));

/**
 * The exercise a name means, or null with the closest few when it isn't clear. Clear is: every word that was said is in the
 * exercise's name (the muscle's own name may be missing: "bicep curl"), and no other everyday exercise fits as well.
 */
export function matchExercise(said: Pick<Said, "name" | "muscle">, all: Exercise[]): { ex: Exercise | null; near: Exercise[] } {
  const mine = [...words(said.name)];
  const fits = (e: Exercise) => !said.muscle || withArmParts([said.muscle]).includes(e.muscle);
  const scored = all
    .map((e) => {
      const theirs = words(e.name);
      const shared = mine.filter((w) => theirs.has(w)).length;
      const missed = mine.filter((w) => !theirs.has(w) && w !== muscleWord(e.muscle)).length;
      const extra = [...theirs].filter((w) => !mine.includes(w)).length;
      const rank = RANK.get(e.key) ?? -1;
      return { e, shared, extra, rank, sure: missed === 0 && fits(e), everyday: rank < EVERYDAY.length, score: shared * 3 - extra + (fits(e) ? 2 : 0) };
    })
    .filter((x) => x.shared)
    // An exact name first, then your own and the everyday exercises, then the closest.
    .sort((a, b) => Number(b.sure) - Number(a.sure) || Number(!b.extra) - Number(!a.extra) || Number(b.everyday) - Number(a.everyday) || b.score - a.score || a.rank - b.rank);
  const [first, second] = scored;
  const tie = first?.sure && second?.sure && first.extra > 0 && first.everyday === second.everyday && first.extra === second.extra;
  return { ex: first?.sure && !tie ? first.e : null, near: scored.slice(0, 4).map((x) => x.e) };
}

/** Said sets as rows of the day. A set that still needs its weight stays unticked. */
export const saidBlock = (sets: SaidSet[], ex: Exercise, unit: Unit): Block => ({
  key: ex.key,
  rows: sets
    .filter((s) => s.reps <= maxReps(ex.timed))
    .map((s) => {
      const row = s.kg === null ? { ...newRow(null, unit), reps: String(s.reps) } : newRow({ reps: s.reps, kg: s.kg }, unit, false, undefined, ex.bodyweight);
      return { ...row, done: !rowGap(row, unit, ex.bodyweight, ex.timed) };
    }),
});

/** "20 kg × 12", "BW × 8", "? × 10", "45 s". */
export const saidText = (s: SaidSet, unit: Unit, ex?: Pick<Exercise, "timed" | "bodyweight"> | null) =>
  ex?.timed ? `${s.kg ? `${numText(s.kg, unit)} ${unit} ` : ""}${s.reps} s` : `${s.kg || (s.kg === 0 && !ex?.bodyweight) ? `${numText(s.kg, unit)} ${unit}` : ex?.bodyweight ? "BW" : "?"} × ${s.reps}`;
