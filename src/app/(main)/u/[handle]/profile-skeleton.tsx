import { cn } from "@/lib/utils";

/** Loading frame for a public profile, in the final layout's shape. Panels have a scan line along the top edge, a beat apart. */
export function ProfileSkeleton() {
  return (
    <div className="flex flex-col gap-10 sm:gap-12" aria-busy="true" aria-label="Loading profile">
      <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:gap-10">
        <Bar className="ml-3 size-28 -skew-x-12 sm:ml-5 sm:size-44" />
        <div className="flex flex-col gap-4">
          <Bar className="h-12 w-60 max-w-full sm:h-20 sm:w-96" />
          <Bar className="h-11 w-44" />
        </div>
      </div>
      <div className="flex flex-col gap-7">
        <Bar className="h-16 w-56 lg:h-24 lg:w-96" />
        <Bar className="mx-1.5 h-12 -skew-x-12 sm:mx-2 sm:h-16" />
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        {["h-[230px] sm:h-[280px] lg:col-span-2", "h-[280px]", "h-[300px] sm:h-[460px] lg:col-span-2", "h-[360px] sm:h-[460px]", "h-[420px] lg:col-span-3"].map((size, i) => (
          <div key={size} className={cn("skeleton-scan rounded-2xl border border-hairline", size)} style={{ "--scan-delay": `${i * 180}ms` } as React.CSSProperties} />
        ))}
      </div>
    </div>
  );
}

const Bar = ({ className }: { className: string }) => <div className={cn("animate-pulse bg-surface-highest", className)} />;
