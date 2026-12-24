import { COACH_AI_CAP } from "@/lib/fit-coach-chat";
import { SAY_MAX } from "@/lib/fit-say";
import { readWorkoutAI } from "@/lib/fit-say-ai";
import { isUnit } from "@/lib/fit-units";
import { callerDay, mobileCaller } from "@/lib/mobile-caller";

/** Reads a pasted or spoken workout for the Android app. Nothing is saved: the sets go back to be checked. */
export async function POST(req: Request) {
  const who = await mobileCaller(req);
  if ("error" in who) return Response.json({ error: who.error }, { status: who.status });
  const body = ((await req.json().catch(() => null)) ?? {}) as { text?: unknown; unit?: unknown; day?: unknown };
  const text = String(body.text ?? "").trim().slice(0, SAY_MAX);
  if (!text) return Response.json({ error: "Type or paste your workout first." }, { status: 400 });
  const { data: allowed, error } = await who.supabase.rpc("fit_ai_take", { p_kind: "coach", p_day: callerDay(body.day), p_cap: COACH_AI_CAP });
  if (error) return Response.json({ error: "This can't be reached right now. Try again in a moment." }, { status: 503 });
  if (!allowed) return Response.json({ error: `You've used today's ${COACH_AI_CAP} AI requests. Try again tomorrow.` }, { status: 429 });
  const said = await readWorkoutAI(text, isUnit(body.unit) ? body.unit : "kg");
  if (!said) return Response.json({ error: "This can't be reached right now. Try again in a moment." }, { status: 502 });
  if (!said.length) return Response.json({ error: "No sets found in that. Try “bench press 3x10 at 40 kg”." }, { status: 422 });
  return Response.json({ said });
}
