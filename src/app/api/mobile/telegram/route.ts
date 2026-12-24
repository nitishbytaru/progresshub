import { createHash, randomBytes } from "node:crypto";
import { mobileCaller } from "@/lib/mobile-caller";

/** The phone's time zone (reminders use it), or UTC when it isn't a real one. */
function validTz(tz: unknown) {
  try {
    return new Intl.DateTimeFormat("en-US", { timeZone: String(tz) }).resolvedOptions().timeZone;
  } catch {
    return "UTC";
  }
}

/** Starts the same Telegram link the website uses, for the Android app. */
export async function POST(req: Request) {
  const who = await mobileCaller(req);
  if ("error" in who) return Response.json({ error: who.error }, { status: who.status });
  const body = ((await req.json().catch(() => null)) ?? {}) as { product?: string; tz?: string };
  const fit = body.product === "fit";
  const bot = fit ? process.env.NEXT_PUBLIC_TELEGRAM_FIT_BOT_USERNAME : process.env.NEXT_PUBLIC_TELEGRAM_BOT_USERNAME;
  if (!bot) return Response.json({ error: "The Telegram bot isn't set up yet." }, { status: 500 });

  const code = randomBytes(24).toString("base64url");
  const { error } = await who.supabase.from(fit ? "fit_telegram_link_tokens" : "telegram_link_tokens").insert({
    token_hash: createHash("sha256").update(code).digest("hex"),
    user_id: who.user.id,
    tz: validTz(body.tz),
  });
  if (error) return Response.json({ error: "Couldn't start linking. Try again in a moment." }, { status: 500 });
  return Response.json({ url: `https://t.me/${bot.replace(/^@/, "")}?start=${code}` });
}
