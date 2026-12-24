import "server-only";
import { createClient } from "@supabase/supabase-js";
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
