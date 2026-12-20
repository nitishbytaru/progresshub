import type { Metadata } from "next";
import { Suspense, type CSSProperties } from "react";
import { NotReady } from "@/components/fit/setup-notice";
import { getFitDataCounts, getProfile, getUnit, getWeights, trainerReady } from "@/lib/fit";
import { createClient } from "@/lib/supabase/server";
import { getViewer } from "@/lib/data";
import { ClearFitData } from "./clear-data";
import { CoffeeCard } from "./coffee-card";
import { LifterPlate } from "./lifter-plate";
import { FitTelegram } from "./telegram";
import { ProfileForm } from "./profile-form";
import { SignOutButton } from "./sign-out";

export const metadata: Metadata = { title: "Me" };

const Bone = ({ h }: { h: string }) => <div className={`${h} animate-pulse rounded-2xl border border-outline-variant`} aria-hidden />;

/** Your plate, the coffee panel, then settings; the account and clearing data come last. */
export default function MePage() {
  return (
    <div className="flex flex-col gap-12 md:gap-16">
      <Suspense
        fallback={
          <div className="flex flex-col gap-12 pt-8 md:gap-16">
            <Bone h="h-[400px]" />
            <Bone h="h-[340px]" />
            <Bone h="h-[520px]" />
          </div>
        }
      >
        <Profile />
      </Suspense>
      <div className="grid gap-12 lg:grid-cols-2 lg:items-start lg:gap-10">
        <section aria-label="Account" className="card-in flex min-w-0 flex-col gap-4" style={{ "--card-i": 3 } as CSSProperties}>
          <h2 className="font-display text-3xl leading-none font-bold uppercase">Account</h2>
          <Suspense fallback={<Bone h="h-[130px]" />}>
            <TelegramLink />
          </Suspense>
          <SignOutButton />
        </section>
        <section aria-label="Danger zone" className="card-in flex min-w-0 flex-col gap-4" style={{ "--card-i": 4 } as CSSProperties}>
          <h2 className="font-display text-3xl leading-none font-bold uppercase">Danger zone</h2>
          <Suspense fallback={<Bone h="h-[170px]" />}>
            <ClearData />
          </Suspense>
        </section>
      </div>
    </div>
  );
}

async function Profile() {
  const [ready, profile, { today, logs }, unit, { profile: me }] = await Promise.all([trainerReady(), getProfile(), getWeights(), getUnit(), getViewer()]);
  const form = ready ? <ProfileForm profile={profile} latestKg={logs[0]?.kg ?? null} today={today} unit={unit} /> : <NotReady feature="profile" />;
  return (
    <>
      <LifterPlate name={me.display_name || me.handle || "Lifter"} handle={me.handle} photo={me.avatar_url} logs={logs} today={today} unit={unit} profile={profile} />
      {/* First visit: setting up comes before the coffee. */}
      {profile ? <CoffeeCard /> : form}
      {profile ? form : <CoffeeCard />}
    </>
  );
}

async function ClearData() {
  return <ClearFitData counts={await getFitDataCounts()} />;
}

async function TelegramLink() {
  const supabase = await createClient();
  const { data } = await supabase.from("fit_telegram_links").select("linked_at").maybeSingle();
  return <FitTelegram linkedAt={(data?.linked_at as string | undefined) ?? null} botUsername={process.env.NEXT_PUBLIC_TELEGRAM_FIT_BOT_USERNAME ?? null} />;
}
