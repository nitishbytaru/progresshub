import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/progress/page-skeleton";
import { getFinishDates, getLeaderboard, getToday, getViewer } from "@/lib/data";
import { GOAL, isActive } from "@/lib/progress";
import { RacingStat } from "./board-stat";
import { FinishersDialog, type Finisher } from "./finishers-dialog";
import { InactiveDialog, type InactiveCreator } from "./inactive-dialog";
import { LeaderboardTable, type Creator } from "./leaderboard-table";

export const metadata: Metadata = { title: "Leaderboard" };

export default function LeaderboardPage() {
  return (
    <Suspense fallback={<PageSkeleton blocks={["h-[72px]", "h-[480px]"]} />}>
      <Leaderboard />
    </Suspense>
  );
}

async function Leaderboard() {
  const [rows, { profile }, today] = await Promise.all([getLeaderboard(), getViewer(), getToday()]);
  // At 500K the race is finished: those creators leave the table and appear in the finishers list.
  const finishedRows = rows.filter((r) => r.total >= GOAL);
  const finishDates = await getFinishDates(finishedRows.map((r) => r.user_id));
  const finishers: Finisher[] = finishedRows
    .map((r) => ({
      name: r.display_name || r.handle,
      handle: r.handle,
      total: r.total,
      avatarUrl: r.avatar_url,
      isYou: r.user_id === profile.id,
      finishedOn: finishDates[r.user_id] ?? r.last_logged_on,
    }))
    .sort((a, b) => (a.finishedOn ?? "").localeCompare(b.finishedOn ?? "") || b.total - a.total);

  // No log in 3+ days: off the race table, into the Inactive list, until they log again.
  const racing = rows.filter((r) => r.total < GOAL);
  const inactiveRows = racing.filter((r) => !isActive(r.last_logged_on, today));
  const inactive: InactiveCreator[] = inactiveRows.map((r) => ({
    name: r.display_name || r.handle,
    handle: r.handle,
    total: r.total,
    avatarUrl: r.avatar_url,
    isYou: r.user_id === profile.id,
    lastLoggedOn: r.last_logged_on,
  }));
  const youInactiveSince = inactive.find((c) => c.isYou)?.lastLoggedOn ?? null;

  const creators: Creator[] = racing.filter((r) => isActive(r.last_logged_on, today)).map((r) => ({
    name: r.display_name || r.handle,
    handle: r.handle,
    total: r.total,
    pace7: r.pace7,
    streak: r.streak,
    avatarUrl: r.avatar_url,
    isYou: r.user_id === profile.id,
    lastGain: r.last_gain,
    lastLoggedOn: r.last_logged_on,
  }));

  return (
    <LeaderboardTable
      creators={creators}
      today={today}
      finishers={<FinishersDialog finishers={finishers} />}
      inactive={<InactiveDialog creators={inactive} today={today} />}
      youInactiveSince={youInactiveSince}
      racing={<RacingStat count={creators.length} />}
    />
  );
}
