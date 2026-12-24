import "server-only";
import { createClient } from "@supabase/supabase-js";
import { daysBetween } from "./fit-stats";
import { SUPABASE_KEY, SUPABASE_URL } from "./supabase/env";

/** Who is calling an /api/mobile route: the Android app sends its Supabase token as a bearer header. */
export async function mobileCaller(req: Request) {
  const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  if (!token) return { error: "Sign in again.", status: 401 } as const;
  const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await supabase.auth.getUser(token);
  // The login service being down says nothing about this login.
  if (error && (!error.status || error.status >= 500)) return { error: "Couldn't reach progresshub. Try again in a moment.", status: 503 } as const;
  if (error || !data.user) return { error: "Your session expired. Sign in again.", status: 401 } as const;
  return { supabase, user: data.user };
}

/** The phone's calendar day. Only a day next to the server's is believed, so the daily cap can't be dodged. */
export function callerDay(day: unknown) {
  const utc = new Date().toISOString().slice(0, 10);
  return typeof day === "string" && /^\d{4}-\d{2}-\d{2}$/.test(day) && Math.abs(daysBetween(utc, day)) <= 1 ? day : utc;
}
