import { chatCoachAI } from "@/lib/fit-coach-ai";
import { MAX_TURNS, cleanMood, setCounts, type ChatTurn } from "@/lib/fit-coach-chat";
import { WEEKDAYS, mergeWeek, type WeekPlanRow } from "@/lib/fit-coach-plan";
import { addDays, daysBetween, weekStart, type FitLog } from "@/lib/fit-stats";
import { mobileCaller } from "@/lib/mobile-caller";

/** The same daily AI allowance the website's coach uses (fit/coach/actions.ts). */
const COACH_AI_CAP = 30;

/** The phone's calendar day. Only a day next to the server's is believed, so the daily cap can't be dodged. */
function callerDay(day: unknown) {
  const utc = new Date().toISOString().slice(0, 10);
  return typeof day === "string" && /^\d{4}-\d{2}-\d{2}$/.test(day) && Math.abs(daysBetween(utc, day)) <= 1 ? day : utc;
}

/**
 * One Dumbo reply for the Android app, on the website's coach model, cap and chat thread.
 * The app can't apply plan edits, so every day and meal is sent as locked: Dumbo then talks about
 * the plan and never claims to have changed it.
 */
export async function POST(req: Request) {
  const who = await mobileCaller(req);
  if ("error" in who) return Response.json({ error: who.error }, { status: who.status });
  const { supabase, user } = who;
  const body = ((await req.json().catch(() => null)) ?? {}) as { message?: unknown; day?: unknown };
  const text = String(body.message ?? "").trim().slice(0, 300);
  if (!text) return Response.json({ error: "Type a message first." }, { status: 400 });

  const today = callerDay(body.day);
  const { data: allowed, error: capError } = await supabase.rpc("fit_ai_take", { p_kind: "coach", p_day: today, p_cap: COACH_AI_CAP });
  if (capError) return Response.json({ error: "Coach can't be reached right now. Try again in a moment." }, { status: 503 });
  if (!allowed) return Response.json({ error: `You've used today's ${COACH_AI_CAP} coach requests. Try again tomorrow.` }, { status: 429 });

  const [{ data: profile }, { data: chat, error: chatError }, { data: plan }, { data: prep }, { data: logs }, { data: sets }] = await Promise.all([
    supabase.from("fit_profiles").select("goal, diet, gym_days_target").eq("user_id", user.id).maybeSingle(),
    supabase.from("coach_chats").select("turns").eq("user_id", user.id).eq("day", today).maybeSingle(),
    supabase.from("coach_week_plans").select("week_start, days, generated_at").eq("user_id", user.id).eq("week_start", weekStart(today)).maybeSingle(),
    supabase.from("coach_meal_preps").select("ingredients, meals").eq("user_id", user.id).eq("day", today).maybeSingle(),
    supabase.from("weight_logs").select("day, kg, gym, muscles").eq("user_id", user.id).gte("day", addDays(today, -7)),
    supabase.from("workout_sets").select("day, exercise_key, muscle, set_no").eq("user_id", user.id).gte("day", weekStart(today)).lte("day", today),
  ]);
  // Saving rewrites the whole thread, so never continue from a thread that failed to load.
  if (chatError) return Response.json({ error: "Couldn't load the chat. Try again in a moment." }, { status: 500 });

  const turns = (chat?.turns ?? []) as ChatTurn[];
  const week = mergeWeek(plan as WeekPlanRow | null, (logs ?? []) as FitLog[], today);
  const ai = await chatCoachAI(
    {
      today,
      weekday: WEEKDAYS[daysBetween(weekStart(today), today)],
      goal: profile?.goal ?? null,
      diet: profile?.diet ?? null,
      gym_days_per_week: profile?.gym_days_target ?? 4,
      sets_logged: sets && setCounts(sets),
      week: week.days.map((d) => ({ day: d.day, weekday: d.weekday, locked: true, status: d.status, muscles: d.muscles, rest: d.rest, note: d.note })),
      meal_prep: { ingredients: prep?.ingredients ?? [], meals: prep?.meals ?? [], meals_logged: [], can_change: [] },
      remaining_targets: null,
    },
    turns.map((t) => ({ role: t.role, text: t.text })),
    text,
  );
  if (!ai) return Response.json({ error: "Dumbo couldn't answer right now. Try again in a minute." }, { status: 502 });

  const at = new Date().toISOString();
  const next: ChatTurn[] = [...turns, { role: "user", text, at }, { role: "dumbo", text: ai.reply, mood: cleanMood(ai.mood), at }];
  const { error } = await supabase
    .from("coach_chats")
    .upsert({ user_id: user.id, day: today, turns: next.slice(-MAX_TURNS), updated_at: at }, { onConflict: "user_id,day" });
  if (error) return Response.json({ error: "Couldn't save the chat." }, { status: 500 });
  return Response.json({ reply: ai.reply });
}
