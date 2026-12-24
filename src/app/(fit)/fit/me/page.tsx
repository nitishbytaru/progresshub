import type { Metadata } from "next";
import { Suspense, type CSSProperties } from "react";
import { SectionHead } from "@/components/fit/section-head";
import { NotReady } from "@/components/fit/setup-notice";
import { getFitDataCounts, getFoodRange, getProfile, getUnit, getWeights, trainerReady } from "@/lib/fit";
import { createClient } from "@/lib/supabase/server";
import { getViewer } from "@/lib/data";
import { KCAL_PER_KG, adaptiveTdee, targets } from "@/lib/fit-nutrition";
import { addDays } from "@/lib/fit-stats";
import { Balance } from "./balance";
import { ClearFitData } from "./clear-data";
import { CoffeeCard } from "./coffee-card";
import { DeleteRow } from "./delete-row";
import { LifterCard } from "./lifter-card";
import { FitTelegram } from "./telegram";
import { ProfileForm } from "./profile-form";
import { SignOutButton } from "./sign-out";

export const metadata: Metadata = { title: "Me" };

const Bone = ({ h }: { h: string }) => <div className={`${h} animate-pulse rounded-2xl border border-outline-variant`} aria-hidden />;

/** You and your weight, the coffee panel, then settings. Sign out ends the page; what erases things sits well below it, in a red box. */
export default function MePage() {
  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      <Suspense
        fallback={
          <div className="flex flex-col gap-4 pt-8 sm:gap-6">
            <Bone h="h-[400px]" />
            <Bone h="h-[340px]" />
            <Bone h="h-[520px]" />
          </div>
        }
      >
        <Profile />
      </Suspense>
      <section aria-label="Account" className="card-in flex min-w-0 flex-col gap-4 pt-6" style={{ "--card-i": 3 } as CSSProperties}>
        <SectionHead title="Account" />
        <div className="grid items-center gap-4 sm:gap-6 lg:grid-cols-2">
          <Suspense fallback={<Bone h="h-[130px]" />}>
            <TelegramLink />
          </Suspense>
          <SignOutButton />
        </div>
      </section>
      <section aria-label="Erase" className="card-in mt-12 min-w-0 divide-y divide-outline-variant overflow-hidden rounded-2xl border border-danger" style={{ "--card-i": 4 } as CSSProperties}>
        <Suspense fallback={<div className="h-[170px]" aria-hidden />}>
          <ClearData />
        </Suspense>
        <DeleteRow />
      </section>
    </div>
  );
}

async function Profile() {
  const [ready, profile, { today, logs }, unit, { profile: me }] = await Promise.all([trainerReady(), getProfile(), getWeights(), getUnit(), getViewer()]);
  const kg = logs[0]?.kg ?? null;
  // The same burn the coach and the Food page use, so every page shows one target.
  const perDay = new Map<string, number>();
  if (ready) (await getFoodRange(addDays(today, -28), today)).forEach((e) => perDay.set(e.day, (perDay.get(e.day) ?? 0) + e.kcal));
  const burn = adaptiveTdee([...perDay].map(([day, kcal]) => ({ day, kcal })), logs.map((l) => ({ day: l.day, kg: l.kg })))?.tdee;
  // What the plan really moves in a week: the safe minimum and the lean-gain cap can hold it below the pace picked.
  const adjust = profile && kg !== null ? targets(profile, kg, today, burn).adjust : 0;
  const perWeek = Math.max(0, ((profile?.goal === "lose" ? -1 : 1) * adjust * 7) / KCAL_PER_KG);
  const form = ready ? <ProfileForm profile={profile} latestKg={kg} today={today} unit={unit} burn={burn} /> : <NotReady feature="profile" />;
  return (
    <>
      <div className="grid gap-4 pt-4 sm:gap-6 md:grid-cols-2">
        <LifterCard name={me.display_name || me.handle || "Lifter"} handle={me.handle} photo={me.avatar_url} logs={logs} today={today} />
        <Balance kg={kg} profile={profile} unit={unit} perWeek={perWeek} />
      </div>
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
