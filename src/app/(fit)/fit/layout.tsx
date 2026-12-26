import type { Metadata, Viewport } from "next";
import { Archivo, Barlow_Condensed } from "next/font/google";
import { Suspense } from "react";
import { cookies } from "next/headers";
import { getProfile, getUnit, getUserId, getWeekPlan, getWeights } from "@/lib/fit";
import { weekStart } from "@/lib/fit-stats";
import type { FlowGoal } from "@/lib/fit-verdict";
import { SiteAnalytics } from "@/components/site-analytics";
import { TimezoneCookie } from "@/components/shell/timezone-cookie";
import { FitHeader } from "@/components/fit/fit-header";
import { BottomNav } from "@/components/fit/fit-nav";
import { LogLauncher } from "@/components/fit/log-launcher";
import { Arrival } from "@/components/crossing/arrival";
import { FitToaster } from "@/components/fit/fit-toast";
import "./fit.css";

const archivo = Archivo({
  variable: "--font-archivo",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});
const barlow = Barlow_Condensed({
  variable: "--font-barlow",
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: { default: "progresshub fit", template: "%s · progresshub fit" },
  description: "Log your body weight every day and watch the trend.",
};

export const viewport: Viewport = {
  themeColor: "#000000",
  colorScheme: "dark",
};

const isGoal = (v: unknown): v is FlowGoal => v === "lose" || v === "maintain" || v === "gain";

/** The log button and its window. */
async function LogGate() {
  const [{ today, logs, gymBefore }, jar, profile, unit, uid] = await Promise.all([getWeights(), cookies(), getProfile(), getUnit(), getUserId()]);
  // Goal for the weigh-in verdict: the profile's, else what the flow remembered in its cookie.
  const remembered = jar.get("fit_goal")?.value;
  const goal = profile?.goal ?? (isGoal(remembered) ? remembered : null);
  // Coach's plan only marks the muscles: without it logging still opens.
  const week = await getWeekPlan(weekStart(today)).catch(() => null);
  const plan = week?.days.find((d) => d.day === today)?.muscles ?? [];
  return <LogLauncher data={{ uid: uid ?? "", today, logs, gymBefore, unit, goal, plan }} />;
}

/** Root layout for fit.progresshub.space: its own document and theme (Bumper Plates), nothing from Race Day. */
export default function FitLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${archivo.variable} ${barlow.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full">
        <Arrival app="fit" />
        <div className="mx-auto flex min-h-dvh w-full max-w-[640px] flex-col px-4 pb-44 sm:px-6 md:pb-32 md:max-w-[920px] md:px-8 lg:max-w-[1240px] lg:px-10">
          <FitHeader />
          <main className="flex flex-col">{children}</main>
        </div>
        <Suspense fallback={null}>
          <LogGate />
        </Suspense>
        <BottomNav />
        <FitToaster />
        <TimezoneCookie />
        <SiteAnalytics />
      </body>
    </html>
  );
}
