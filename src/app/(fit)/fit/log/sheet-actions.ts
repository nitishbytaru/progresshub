"use server";

import { revalidatePath } from "next/cache";
import { getToday } from "@/lib/data";
import { getCustomExercises, getSetHistory, getSets, validateDay } from "@/lib/fit";
import { isCustomKey } from "@/lib/fit-exercises";
import { UUID, buildSheet, dayRows, withoutGone, type DayInput, type DaySheet } from "@/lib/fit-sheet";
import { addDays } from "@/lib/fit-stats";
import { KG_MAX, KG_MIN } from "@/lib/fit-units";
import { createClient } from "@/lib/supabase/server";

/** Everything the log sheet needs for one day beyond the weigh-in: its sets, and what came before. */
export async function loadDaySheet(day: string): Promise<DaySheet> {
  const today = await getToday();
  const bad = validateDay(day, today);
  if (bad) throw new Error(bad);
  const [sets, history, custom] = await Promise.all([getSets(day, day), getSetHistory(addDays(day, -365), addDays(day, -1)), getCustomExercises()]);
  return buildSheet(sets, history, custom);
}

export type DayResult = { error?: string; ok?: true; /** Sets left out because another device deleted them. */ gone?: number };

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

  // Sets deleted on another device while this day was open must not come back.
  const had = new Set(Array.isArray(input.had) ? input.had : []);
  let sets = input.sets;
  if (sets.some((s) => had.has(s.id))) {
    const { data, error } = await supabase.from("workout_sets").select("id").eq("user_id", user.id).eq("day", input.day);
    if (error) return { error: "Couldn't save. Try again in a moment." };
    data.forEach((s) => had.delete(s.id));
    sets = withoutGone(sets, had);
  }
  const checked = dayRows({ ...input, sets }, sets.some((s) => isCustomKey(String(s.exercise))) ? await getCustomExercises() : []);
  if ("error" in checked) return checked;
  const rows = checked.sets.map((r) => ({ ...r, user_id: user.id }));
  const entry = { gym: checked.gym, muscles: checked.muscles, updated_at: new Date().toISOString() };

  const explain = (code: string | undefined, text: string): DayResult => {
    if (missing(code)) return { error: "Logging isn't set up on the server yet." };
    if (code === "23514" && checked.muscles.includes("arms")) return { error: "Arms can't be saved yet: the server still needs its update. Untick arms to save the rest." };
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
  return { ok: true, gone: input.sets.length - sets.length };
}
