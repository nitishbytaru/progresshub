import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { Flag, Trash2 } from "lucide-react";
import { PageSkeleton } from "@/components/progress/page-skeleton";
import { DeleteAccountDialog } from "@/components/shell/delete-account-dialog";
import { SignOutDialog } from "@/components/shell/sign-out-dialog";
import { ReplayTourButton } from "@/components/tour/replay-tour-button";
import { getAccount, getLeaderboard, getProgress } from "@/lib/data";
import { GOAL } from "@/lib/progress";
import { CoffeeCard } from "./coffee-card";
import { TelegramLink, WhatsAppVote } from "./connect-cards";
import { PanelHead } from "./panel-head";
import { ProfileForms } from "./profile-forms";
import { RaceLicence } from "./race-licence";
import { SignInMethods, type Login } from "./sign-in-methods";

export const metadata: Metadata = { title: "Profile" };

export default function ProfilePage({ searchParams }: PageProps<"/profile">) {
  return (
    <div className="mx-auto flex w-full max-w-[1000px] flex-col gap-3 sm:gap-6 lg:gap-8">
      <h1 className="sr-only">Profile</h1>
      <Suspense fallback={<PageSkeleton blocks={["h-[230px]", "h-[230px]", "h-[300px]", "h-[88px]"]} />}>
        <Profile searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Profile({ searchParams }: { searchParams: PageProps<"/profile">["searchParams"] }) {
  const [user, p, query, board] = await Promise.all([
    getAccount(),
    getProgress(),
    searchParams,
    getLeaderboard().catch(() => []), // the licence just leaves the place out
  ]);
  const at = board.findIndex((row) => row.user_id === user.id);
  // Set by /auth/callback when connecting another Google account fails.
  const linkError = typeof query.error === "string" ? query.error : null;
  const { profile } = p;
  const name = profile.display_name || profile.handle || user.email || "You";
  const total = p.latest?.total ?? 0;
  const pct = Math.min((total / GOAL) * 100, 100);
  const logins: Login[] = (user.identities ?? []).map((i) => ({
    id: i.identity_id,
    provider: i.provider,
    email: typeof i.identity_data?.email === "string" ? i.identity_data.email : null,
  }));
  return (
    <>
      <RaceLicence
        name={name}
        handle={profile.handle}
        photo={profile.avatar_url}
        publicHref={profile.handle && profile.is_public ? `/u/${profile.handle}` : null}
        since={user.created_at.slice(0, 10)}
        place={at >= 0 ? { position: at + 1, of: board.length } : null}
        total={total}
        pct={pct}
        logged={p.rows.map((r) => r.date)}
        today={p.today}
        streak={p.streak}
      />

      <CoffeeCard />

      {/* minmax(0,1fr): a long email must shorten, not widen the page past the phone. */}
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-3 sm:gap-6 lg:grid-cols-2">
        <div className="grid grid-cols-[minmax(0,1fr)] gap-3 sm:gap-6">
          <TelegramLink />
          <WhatsAppVote />
        </div>
        <div className="grid grid-cols-[minmax(0,1fr)] gap-3 sm:gap-6">
          <ProfileForms handle={profile.handle ?? ""} />
          <SignInMethods logins={logins} linkError={linkError} />
          <section aria-label="Tutorial and landing page" className="panel-dark rounded-2xl">
            <PanelHead title="Tutorial">
              <ReplayTourButton />
            </PanelHead>
            <PanelHead title="Landing page">
              <Link
                href="/"
                className="inline-flex h-11 shrink-0 items-center gap-2 rounded-lg border border-border px-4 text-sm font-semibold text-foreground transition-colors hover:bg-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <Flag className="size-4" aria-hidden /> Visit
              </Link>
            </PanelHead>
          </section>
        </div>
      </div>

      <SignOutDialog />

      {/* Well clear of Sign out, so a tap that misses one can't land on the other. */}
      <section aria-label="Delete account" className="card-in mt-12 flex items-center justify-between gap-4 rounded-2xl border border-danger p-4 sm:p-6">
        <span className="flex min-w-0 items-center gap-4">
          <Trash2 className="size-6 shrink-0 text-danger-hover" aria-hidden />
          <span className="min-w-0">
            <span className="block font-race text-2xl leading-none font-extrabold uppercase">Delete account</span>
            <span className="mt-1 block font-mono text-xs text-subtle">X + Fit</span>
          </span>
        </span>
        <DeleteAccountDialog
          trigger={
            <button
              type="button"
              aria-label="Delete account"
              className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-lg bg-danger px-4 text-sm font-semibold text-white transition-colors hover:bg-danger-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-danger"
            />
          }
          triggerLabel="Delete"
        />
      </section>
    </>
  );
}
