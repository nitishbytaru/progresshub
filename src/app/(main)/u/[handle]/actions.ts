"use server";

import { createClient } from "@/lib/supabase/server";

/** Sends a creator's name and photo to us for review, as the app does. */
export async function reportCreator(id: string): Promise<{ error?: string }> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return { error: "Your session expired. Sign in again." };
  const failed = { error: "Couldn't send the report. Try again in a moment." };
  // What is reported is read here, never taken from the page.
  const { data: p } = await supabase.from("profiles").select("id, handle, display_name").eq("id", String(id)).eq("is_public", true).maybeSingle();
  if (!p) return failed;
  const { error } = await supabase.from("content_reports").insert({ kind: "creator", subject_id: p.id, content: `@${p.handle} · ${p.display_name ?? ""}`.slice(0, 1000) });
  return error ? failed : {};
}
