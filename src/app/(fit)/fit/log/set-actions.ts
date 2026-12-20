"use server";

import { revalidatePath } from "next/cache";
import { isMuscle, type Muscle } from "@/lib/fit-units";
import { createClient } from "@/lib/supabase/server";

const missing = (code?: string) => code === "42P01" || code === "PGRST205";

export type ExerciseResult = { error?: string; exercise?: { id: string; name: string; muscle: Muscle; bodyweight: boolean } };

/** Save your own exercise (anything missing from the built-in list). */
export async function addCustomExercise(input: { name: string; muscle: string; bodyweight: boolean }): Promise<ExerciseResult> {
  const name = String(input.name ?? "").trim().replace(/\s+/g, " ").slice(0, 60);
  if (name.length < 2) return { error: "Give the exercise a name." };
  if (!isMuscle(input.muscle)) return { error: "Pick a muscle group." };
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Your session expired. Sign in again." };
  const { data, error } = await supabase
    .from("custom_exercises")
    .insert({ user_id: user.id, name, muscle: input.muscle, bodyweight: Boolean(input.bodyweight) })
    .select("id, name, muscle, bodyweight")
    .single();
  if (error) {
    if (error.code === "23505") return { error: `You already have “${name}”.` };
    if (missing(error.code)) return { error: "Custom exercises aren't set up on the server yet." };
    return { error: "Couldn't save that exercise. Try again." };
  }
  revalidatePath("/fit", "layout");
  return { exercise: { id: data.id, name: data.name, muscle: data.muscle as Muscle, bodyweight: Boolean(data.bodyweight) } };
}
