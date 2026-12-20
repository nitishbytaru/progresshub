import Link from "next/link";
import { ArrowUpRight, Flame } from "lucide-react";
import { CarIcon } from "@/components/progress/race-icons";
import { Avatar } from "@/components/shell/brand";
import { fmt, fmtCompact, fmtDate, fmtPct } from "@/lib/format";

type Props = {
  name: string;
  handle: string | null;
  photo: string | null;
  /** The public page, when there is one. */
  publicHref: string | null;
  since: string;
  /** Place on the leaderboard, when the creator is on it. */
  place: { position: number; of: number } | null;
  total: number;
  pct: number;
  logs: number;
  streak: number;
};

/** Who you are, as a driver's licence: photo, name, place, and your car on the straight to 500K. */
export function RaceLicence({ name, handle, photo, publicHref, since, place, total, pct, logs, streak }: Props) {
  const stats = [
    { label: "Logs", value: fmt(logs) },
    { label: "Streak", value: `${fmt(streak)}d`, flame: streak > 0 },
    { label: "To 500K", value: fmtPct(pct) },
  ];
  return (
    <section aria-label="Your account" className="panel-dark overflow-hidden rounded-2xl">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-5 p-5 sm:gap-x-9 sm:p-8">
        <span className="ml-2 block size-20 shrink-0 -skew-x-12 overflow-hidden sm:ml-3 sm:size-32">
          <Avatar name={name} src={photo} className="size-full scale-x-125 skew-x-12 rounded-none font-race text-4xl font-extrabold sm:text-6xl" />
        </span>
        <div className="min-w-0 flex-1 basis-44">
          <p className="line-clamp-2 font-race text-[2.5rem] leading-[0.9] font-extrabold break-words uppercase sm:text-7xl sm:leading-[0.88]">{name}</p>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-sm">
            {handle &&
              (publicHref ? (
                <Link
                  href={publicHref}
                  title="Open your public page"
                  className="relative after:absolute after:inset-x-0 after:-inset-y-1.5 inline-flex min-h-8 min-w-0 items-center gap-1 text-foreground underline decoration-border transition-colors hover:decoration-foreground"
                >
                  <span className="truncate">@{handle}</span>
                  <ArrowUpRight className="size-3.5 shrink-0" aria-hidden />
                  <span className="sr-only">, open your public page</span>
                </Link>
              ) : (
                <span className="truncate">@{handle}</span>
              ))}
            <span className="text-xs text-subtle">since {fmtDate(since)}</span>
          </div>
        </div>
        {place && (
          <p className="mx-2 flex h-12 -skew-x-12 items-center bg-rank px-5 max-sm:w-full max-sm:justify-center text-background sm:h-20 sm:px-7" aria-label={`Place ${place.position} of ${place.of} on the leaderboard`}>
            <span className="flex skew-x-12 items-baseline gap-1.5" aria-hidden>
              <span className="font-race text-4xl leading-none font-extrabold tabular-nums sm:text-6xl">P{place.position}</span>
              <span className="text-xs font-bold">of {place.of}</span>
            </span>
          </p>
        )}
      </div>

      {/* The straight to 500K, with the same car and chequered line as the deadline lanes. */}
      <div className="relative h-11 overflow-hidden bg-surface-highest sm:h-14" role="img" aria-label={`${fmtCompact(total)} of 500K`}>
        <div className="absolute inset-y-0 left-0 min-w-11 bg-distance" style={{ width: `calc((100% - 1.5rem) * ${pct / 100})` }}>
          <CarIcon className="absolute top-1/2 right-2 size-7 -translate-y-1/2 text-background sm:size-8" />
        </div>
        <span className="absolute inset-y-0 right-0 w-6 bg-[repeating-conic-gradient(var(--background)_0_25%,var(--foreground)_0_50%)] bg-size-[12px_12px]" />
      </div>

      <dl className="grid grid-cols-3 divide-x divide-hairline">
        {stats.map((s) => (
          <div key={s.label} className="flex flex-col gap-1.5 px-3 py-4 min-[380px]:px-5 sm:px-8 sm:py-5">
            <dt className="text-xs text-muted-foreground">{s.label}</dt>
            <dd className="flex items-center gap-1.5 font-race text-2xl leading-none min-[380px]:text-3xl font-extrabold text-foreground tabular-nums sm:text-5xl">
              {s.value}
              {s.flame && <Flame className="size-5 shrink-0 text-days sm:size-6" aria-hidden />}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
