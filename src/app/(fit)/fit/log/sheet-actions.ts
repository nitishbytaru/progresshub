"use server";

import { revalidatePath } from "next/cache";
import { getToday } from "@/lib/data";
import { getCustomExercises, getSetHistory, getSets, validateDay, type WorkoutSet } from "@/lib/fit";
import { EXERCISE_BY_KEY, customKey, e1rm, isCustomKey, type CustomExerciseRow } from "@/lib/fit-exercises";
import { addDays } from "@/lib/fit-stats";
import { KG_MAX, KG_MIN, MUSCLES, isMuscle, type Muscle } from "@/lib/fit-units";
import { createClient } from "@/lib/supabase/server";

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

/** Everything the log sheet needs for one day beyond the weigh-in: its sets, and what came before. */
export async function loadDaySheet(day: string): Promise<DaySheet> {
  const today = await getToday();
  const bad = validateDay(day, today);
  if (bad) throw new Error(bad);
  const [sets, history, custom] = await Promise.all([getSets(day, day), getSetHistory(addDays(day, -365), addDays(day, -1)), getCustomExercises()]);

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
  /** Every ticked set, in order. Ids are made in the browser, so saving again after a lost reply can't add a set twice. */
  sets: { id: string; exercise: string; reps: number; kg: number }[];
  /** Saved sets that were taken off the day. */
  removed: string[];
};
export type DayResult = { error?: string; ok?: true };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const missing = (code?: string) => code === "42P01" || code === "PGRST205";

/** Saves one day in one go: weight, gym or rest, muscles and sets. */
export async function saveDay(input: DayInput): Promise<DayResult> {
  if (!Array.isArray(input?.sets) || !Array.isArray(input.removed) || !Array.isArray(input.muscles)) return { error: "Couldn't read that. Try again." };
  if (input.sets.length > 300 || input.removed.length > 1000) return { error: "That's more sets than one day can hold." };
  const removed = input.removed.filter((id) => UUID.test(id));

  const [supabase, today] = await Promise.all([createClient(), getToday()]);
  const bad = validateDay(String(input.day), today);
  if (bad) return { error: bad };
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Your session expired. Sign in again." };

  // The muscle comes from the library or from your own saved exercise, never from the browser.
  const muscleOf = new Map<string, Muscle>([...EXERCISE_BY_KEY].map(([k, e]) => [k, e.muscle]));
  if (input.sets.some((s) => isCustomKey(String(s.exercise)))) (await getCustomExercises()).forEach((c) => muscleOf.set(customKey(c.id), c.muscle));
  const count = new Map<string, number>();
  const rows = [];
  for (const s of input.sets) {
    const muscle = muscleOf.get(s.exercise);
    const reps = Math.round(Number(s.reps));
    const weight_kg = Math.round(Number(s.kg) * 10) / 10;
    const set_no = (count.get(s.exercise) ?? 0) + 1;
    if (!UUID.test(s.id) || !muscle) return { error: "One of those exercises no longer exists. Remove it and save again." };
    if (!(reps >= 1 && reps <= 100)) return { error: "Reps must be 1–100." };
    if (!(weight_kg >= 0 && weight_kg <= 600)) return { error: "Weight on a set must be 0–600 kg." };
    if (set_no > 30) return { error: "That's more than 30 sets of one exercise in a day." };
    count.set(s.exercise, set_no);
    rows.push({ id: s.id, user_id: user.id, day: input.day, exercise_key: s.exercise, muscle, set_no, reps, weight_kg });
  }

  const gym = rows.length > 0 || input.gym === true;
  const picked = new Set<Muscle>([...input.muscles.filter(isMuscle), ...rows.map((r) => r.muscle)]);
  const entry = { gym, muscles: gym ? MUSCLES.filter((m) => picked.has(m)) : [], updated_at: new Date().toISOString() };

  const explain = (code: string | undefined, text: string): DayResult => {
    if (missing(code)) return { error: "Logging isn't set up on the server yet." };
    if (code === "23514" && picked.has("arms")) return { error: "Arms can't be saved yet: the server still needs its update. Untick arms to save the rest." };
    return { error: text };
  };

  if (input.kg === null) {
    const { data, error } = await supabase.from("weight_logs").update(entry).eq("user_id", user.id).eq("day", input.day).select("kg").maybeSingle();
    if (error) return explain(error.code, "Couldn't save. Try again in a moment.");
    if (!data) return { error: "Enter your weight first." };
  } else {
    const kg = Math.round(Number(input.kg) * 100) / 100;
    if (!(kg >= KG_MIN && kg <= KG_MAX)) return { error: `Your weight must be ${KG_MIN}–${KG_MAX} kg.` };
    const { error } = await supabase.from("weight_logs").upsert({ user_id: user.id, day: input.day, kg, ...entry }, { onConflict: "user_id,day" });
    if (error) return explain(error.code, "Couldn't save. Try again in a moment.");
  }

  const half = "Your weight is saved, but your sets aren't yet. Press save again.";
  if (rows.length) {
    const { error } = await supabase.from("workout_sets").upsert(rows, { onConflict: "id" });
    if (error) return explain(error.code, half);
  }
  if (removed.length) {
    const { error } = await supabase.from("workout_sets").delete().eq("user_id", user.id).eq("day", input.day).in("id", removed);
    if (error) return explain(error.code, half);
  }
  revalidatePath("/fit", "layout");
  return { ok: true };
}
