import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { MomentumCard } from "@/components/progress/consistency-card";
import { DailyGains } from "@/components/progress/daily-gains";
import { TrajectoryChart } from "@/components/progress/trajectory-chart";
import { fmt, fmtPct } from "@/lib/format";
import { GOAL, milestones } from "@/lib/progress";
import { cardPath, cardVersion, getPublicProgress } from "@/lib/public";
import { createClient } from "@/lib/supabase/server";
import { DriverForm } from "./driver-form";
import { DriverIntro } from "./driver-intro";
import { MilestoneRoad } from "./milestone-road";
import { ProfileSkeleton } from "./profile-skeleton";
import { PublicHeader } from "./public-header";
import { RaceInvite } from "./race-invite";
import { ReportCreator } from "./report-creator";
import { StartingGrid } from "./starting-grid";
import { getPublicShareData } from "@/lib/share-data";
import { buildShareCard, isShareKind } from "@/lib/share-cards";

type Props = { params: Promise<{ handle: string }> };

export async function generateMetadata({ params, searchParams }: PageProps<"/u/[handle]">): Promise<Metadata> {
  const [{ handle }, query] = await Promise.all([params, searchParams]);
  const data = await getPublicProgress(handle);
  if (!data) return { title: "Creator not found" };
  const h = data.profile.handle;

  // ?share=<kind> (or a bare ?target=<date>, from older target links): that card's title and image.
  const target = typeof query.target === "string" ? query.target : undefined;
  const kind = isShareKind(query.share) ? query.share : target ? "target" : null;
  if (kind && kind !== "progress") {
    const shareData = await getPublicShareData(h);
    const milestone = typeof query.m === "string" ? Number(query.m) || undefined : undefined;
    const card = shareData && buildShareCard(kind, shareData, { target, milestone });
    if (card?.available) {
      const image = { url: card.imagePath, width: 1200, height: 630, alt: card.title };
      return {
        title: card.title,
        description: card.description,
        openGraph: { title: card.title, description: card.description, type: "profile", siteName: "progresshub", images: [image] },
        twitter: { card: "summary_large_image", title: card.title, description: card.description, images: [image] },
      };
    }
  }

  const total = data.latest?.total ?? 0;
  const rank = total >= GOAL ? "Race finished · " : data.rank ? `#${data.rank.rank} of ${data.rank.of} · ` : "";
  const description = `${rank}${fmt(total)} / 500,000 impressions on X (${fmtPct((total / GOAL) * 100)}). Follow @${h}'s road to 500K.`;
  const image = {
    url: cardPath(h, cardVersion(data)),
    width: 1200,
    height: 630,
    alt: `@${h}: ${fmt(total)} of 500,000 impressions on X`,
  };
  return {
    title: `@${h} on the road to 500K`,
    description,
    openGraph: { title: `@${h} on the road to 500K`, description, type: "profile", siteName: "progresshub", images: [image] },
    twitter: { card: "summary_large_image", title: `@${h} on the road to 500K`, description, images: [image] },
  };
}

export default function PublicProfilePage({ params }: Props) {
  return (
    <div className="min-h-dvh">
      <PublicHeader />
      <main className="mx-auto max-w-[1200px] px-4 py-8 sm:px-6 sm:py-12">
        <Suspense fallback={<ProfileSkeleton />}>
          <Profile params={params} />
        </Suspense>
      </main>
    </div>
  );
}

async function Profile({ params }: Props) {
  const { handle } = await params;
  const data = await getPublicProgress(handle);
  if (!data) notFound();
  const { profile, latest, rows, rank } = data;
  // At 500K the race is over: the grid becomes a finish panel and the invite says so.
  const finished = (latest?.total ?? 0) >= GOAL;
  const name = profile.display_name || profile.handle;
  const steps = milestones(rows, data.pace7);
  const today = new Date().toISOString().slice(0, 10);
  // Highest single-day gain (earliest day wins a tie).
  const best = rows.reduce<{ gain: number; date: string } | null>(
    (b, r) => (r.delta !== null && r.delta > 0 && (!b || r.delta > b.gain) ? { gain: r.delta, date: r.date } : b),
    null,
  );

  return (
    <div className="rise-in flex flex-col gap-10 sm:gap-12">
      <DriverIntro name={name} handle={profile.handle} photo={profile.avatar_url} place={finished ? null : rank} />
      <MilestoneRoad total={latest?.total ?? 0} eta={data.eta} lastLogged={latest?.date ?? null} milestones={steps} />

      {!latest ? (
        <>
          <p className="text-sm text-muted-foreground">@{profile.handle} hasn&apos;t logged any impressions yet.</p>
          <RaceInvite handle={profile.handle} total={0} />
        </>
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="min-w-0 lg:col-span-2">
            <StartingGrid rank={rank} finished={finished} finishedOn={steps.at(-1)?.reachedOn ?? null} lastLogged={latest.date} />
          </div>
          <DriverForm best={best} streak={data.streak} logged={rows.map((r) => r.date)} today={today} />

          {rows.length > 1 && (
            <section className="panel-dark rounded-2xl p-5 sm:p-6 lg:col-span-2">
              <h2 className="mb-6 text-xl font-bold tracking-[-0.015em]">Cumulative impressions</h2>
              <TrajectoryChart rows={rows} eta={data.eta} pace={data.pace7} />
            </section>
          )}
          {rows.length > 1 && <MomentumCard rows={rows} today={today} />}

          <section className="panel-dark rounded-2xl p-5 sm:p-6 lg:col-span-3">
            <h2 className="mb-5 text-xl font-bold tracking-[-0.015em]">Daily gains</h2>
            <DailyGains rows={rows} today={today} />
          </section>

          <RaceInvite handle={profile.handle} total={latest.total} finished={finished} />
        </div>
      )}

      <div className="flex flex-col gap-2">
        <p className="text-center text-xs text-subtle">Totals are self-reported daily from X analytics.</p>
        <Suspense>
          <Report id={profile.id} handle={profile.handle} />
        </Suspense>
      </div>
    </div>
  );
}

/** Only for someone signed in, and never on their own page. */
async function Report({ id, handle }: { id: string; handle: string }) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const me = data?.claims.sub;
  return me && me !== id ? <ReportCreator id={id} handle={handle} /> : null;
}
