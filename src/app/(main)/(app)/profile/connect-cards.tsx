import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { TelegramCard } from "./telegram-card";
import { WhatsAppVoteCard } from "./whatsapp-vote-card";

/** Link the Telegram bot: reminders on missed days, and logging from the chat. */
export async function TelegramLink() {
  const supabase = await createClient();
  // Missing table (migration not run yet) just reads as "not linked".
  const { data } = await supabase.from("telegram_links").select("remind, linked_at").maybeSingle<{ remind: boolean; linked_at: string }>();
  return (
    <TelegramCard
      link={data ? { remind: data.remind, linkedAt: data.linked_at } : null}
      botUsername={process.env.NEXT_PUBLIC_TELEGRAM_BOT_USERNAME ?? null}
    />
  );
}

/** Everyone's votes. Needs the service role because each creator can only read their own row. */
async function countWhatsAppVotes() {
  try {
    const { count } = await createAdminClient().from("whatsapp_votes").select("user_id", { count: "exact", head: true });
    return count ?? 0;
  } catch {
    return 0; // the rest of the page still loads
  }
}

export async function WhatsAppVote() {
  const supabase = await createClient();
  const [{ data }, votes] = await Promise.all([supabase.from("whatsapp_votes").select("user_id").maybeSingle(), countWhatsAppVotes()]);
  return <WhatsAppVoteCard voted={Boolean(data)} votes={votes} />;
}
