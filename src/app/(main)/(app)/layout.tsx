import { Suspense } from "react";
import { AppSwitch } from "@/components/crossing/app-switch";
import { BottomNav, MobileTitle, TopNav } from "@/components/shell/nav";
import { UserMenu } from "@/components/shell/user-menu";
import { LogLauncher } from "@/components/progress/log-launcher";
import { Tour } from "@/components/tour/tour";
import { getProgress, shouldOfferTour } from "@/lib/data";

async function LogGate() {
  const { entries, today } = await getProgress();
  return <LogLauncher entries={entries} today={today} />;
}

async function TourGate() {
  return <Tour offerFor={await shouldOfferTour()} />;
}

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="min-h-dvh">
      {/* The only bar: the logo, which switches to Fit, which page (computers), and the photo alone on the right. Phones have tabs below. */}
      <header className="relative z-30">
        <div className="mx-auto flex h-14 max-w-[1200px] items-center justify-between gap-3 px-4 sm:px-6 lg:grid lg:h-16 lg:grid-cols-[1fr_auto_1fr] lg:px-8">
          <AppSwitch on="x" href="/auth/fit" className="text-[15px] text-foreground sm:text-[17px]" wordClassName="font-race text-xl font-extrabold tracking-normal sm:text-[22px]">
            <span className="text-xs leading-none font-normal lg:hidden">
              <MobileTitle />
            </span>
          </AppSwitch>
          <TopNav />
          <div className="lg:justify-self-end">
            <Suspense fallback={<span className="block size-8 rounded-full border border-hairline" />}>
              <UserMenu />
            </Suspense>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1200px] px-4 pt-4 pb-40 sm:px-6 sm:pt-6 lg:px-8 lg:pt-8 lg:pb-28">
        {children}
      </main>

      <Suspense fallback={null}>
        <LogGate />
      </Suspense>

      <BottomNav />

      <Suspense fallback={null}>
        <TourGate />
      </Suspense>
    </div>
  );
}
