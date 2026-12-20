import type { Metadata } from "next";
import { Suspense } from "react";
import { LapHero } from "@/components/progress/lap-hero";
import { PageSkeleton } from "@/components/progress/page-skeleton";
import { getProgress } from "@/lib/data";
import { LogForm } from "./log-form";

export const metadata: Metadata = { title: "Daily progress" };

/** Reads an optional `?date=` deep link and the viewer's logs at request time. */
async function LogFormForDate({ searchParams }: { searchParams: PageProps<"/progress">["searchParams"] }) {
  const [{ date }, { entries, today }] = await Promise.all([searchParams, getProgress()]);
  const initialDate = typeof date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : undefined;
  return <LogForm key={initialDate ?? "today"} initialEntries={entries} today={today} initialDate={initialDate} />;
}

/** The lap so far: circuit, total, share of 500K and days logged. Refreshes with the page after every save. */
async function Lap() {
  const { rows } = await getProgress();
  const latest = rows.at(-1);
  return latest ? <LapHero total={latest.total} days={rows.length} since={rows[0].date} /> : null;
}

export default function ProgressPage({ searchParams }: PageProps<"/progress">) {
  return (
    <div className="flex flex-col gap-4 sm:gap-6 lg:gap-8">
      <header className="flex flex-wrap items-end justify-between gap-x-6 sm:gap-y-3">
        <div>
          <h1 className="sr-only sm:not-sr-only text-[1.75rem] leading-tight font-bold tracking-[-0.025em] sm:text-[2rem]">Daily progress</h1>
          <p className="mt-1 hidden text-sm text-muted-foreground sm:block">One number a day. It takes ten seconds.</p>
        </div>
      </header>
      <Suspense fallback={null}>
        <Lap />
      </Suspense>
      <Suspense fallback={<PageSkeleton blocks={["h-[520px]"]} />}>
        <LogFormForDate searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
