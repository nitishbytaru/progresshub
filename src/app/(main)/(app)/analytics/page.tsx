import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/progress/page-skeleton";
import { getProgress, getSavedTarget } from "@/lib/data";
import { getOrigin } from "@/lib/public";
import { AnalyticsView } from "./analytics-view";

export const metadata: Metadata = { title: "Analytics" };

export default function AnalyticsPage() {
  return (
    <Suspense fallback={<PageSkeleton blocks={["h-[72px]", "h-[180px]", "h-[480px]", "h-[420px]", "h-[340px]"]} />}>
      <Analytics />
    </Suspense>
  );
}

async function Analytics() {
  const [p, origin, savedTarget] = await Promise.all([getProgress(), getOrigin(), getSavedTarget()]);
  return <AnalyticsView p={p} origin={origin} savedTarget={savedTarget} />;
}
