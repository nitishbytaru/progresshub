import Link from "next/link";
import { ArrowUpRight, Flame } from "lucide-react";
import { CarIcon } from "@/components/progress/race-icons";
import { Avatar } from "@/components/shell/brand";
import { fmt, fmtCompact, fmtDate, fmtPct } from "@/lib/format";
import { GOAL, addDays, daysBetween } from "@/lib/progress";
import { cn } from "@/lib/utils";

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
  /** Every day logged, oldest first. */
  logged: string[];
  today: string;
  streak: number;
};

/** Who you are, as a driver's licence: photo, name, place, and your car on the straight to 500K. */
export function RaceLicence({ name, handle, photo, publicHref, since, place, total, pct, logged, today, streak }: Props) {
  const done = new Set(logged);
  const week = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6));
  // Days since the first log, today included.
  const span = logged.length ? Math.max(logged.length, daysBetween(logged[0], today) + 1) : 0;
  // Phones: long names get smaller type, so no word breaks.
  const longest = Math.max(...name.split(/\s+/).map((w) => w.length));
  const stats = [
    {
      label: "Logged",
      value: fmt(logged.length),
      tag: span > 0 && `/${fmt(span)}`,
      say: `${fmt(logged.length)} of ${fmt(span)} days logged`,
      visual: <span className="block h-full bg-days" style={{ width: `${span ? (logged.length / span) * 100 : 0}%` }} />,
    },
    {
      label: "Streak",
      value: `${fmt(streak)}d`,
      flame: streak > 0,
      say: `Logged ${week.filter((d) => done.has(d)).length} of the last 7 days`,
      visual: week.map((d) => <span key={d} className={cn("flex-1", done.has(d) ? "bg-days" : "bg-surface-highest", d === today && !done.has(d) && "ring-1 ring-days ring-inset")} />),
    },
    { label: "To go", value: fmtCompact(Math.max(0, GOAL - total)), say: `${fmtPct(pct)} of the way to 500K`, visual: <span className="block h-full bg-distance" style={{ width: `${pct}%` }} /> },
  ];
  return (
    <section aria-label="Your account" className="panel-dark overflow-hidden rounded-2xl">
      <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-5 gap-y-4 p-4 min-[380px]:gap-x-6 sm:flex sm:flex-wrap sm:gap-x-9 sm:gap-y-5 sm:p-8">
        <span className="ml-2 block size-18 shrink-0 min-[380px]:size-20 -skew-x-12 overflow-hidden sm:ml-3 sm:size-32">
          <Avatar name={name} src={photo} className="size-full scale-x-125 skew-x-12 rounded-none font-race text-4xl font-extrabold sm:text-6xl" />
        </span>
        <div className="min-w-0 sm:flex-1 sm:basis-44">
          <p className={cn(longest > 13 ? "text-[min(1.5rem,6vw)]" : longest > 8 ? "text-[min(1.875rem,7.5vw)]" : "text-[min(2.5rem,10.5vw)]", "line-clamp-2 font-race leading-[0.9] font-extrabold break-words uppercase sm:text-7xl sm:leading-[0.88]")}>{name}</p>
          <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-sm sm:mt-2">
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
            <span className={cn("text-xs text-subtle", place && "max-sm:hidden")}>since {fmtDate(since)}</span>
          </div>
        </div>
        {/* Phones: the place and the join date share the row under the name. */}
        {place && (
          <div className="col-span-2 flex items-center justify-between gap-4 sm:contents">
            <p className="mx-1 flex h-10 w-fit -skew-x-12 items-center bg-rank px-4 text-background sm:mx-2 sm:h-20 sm:px-7" aria-label={`Place ${place.position} of ${place.of} on the leaderboard`}>
              <span className="flex skew-x-12 items-baseline gap-1.5" aria-hidden>
                <span className="font-race text-3xl leading-none font-extrabold tabular-nums sm:text-6xl">P{place.position}</span>
                <span className="text-xs font-bold">of {place.of}</span>
              </span>
            </p>
            <span className="text-right font-mono text-xs text-subtle sm:hidden">since {fmtDate(since)}</span>
          </div>
        )}
      </div>

      {/* The straight to 500K, with the same car and chequered line as the deadline lanes. */}
      <div className="relative h-10 overflow-hidden bg-surface-highest sm:h-14" role="img" aria-label={`${fmtCompact(total)} of 500K`}>
        <div className="absolute inset-y-0 left-0 min-w-11 bg-distance" style={{ width: `calc((100% - 1.5rem) * ${pct / 100})` }}>
          <CarIcon className="absolute top-1/2 right-2 size-7 -translate-y-1/2 text-background sm:size-8" />
        </div>
        <span className="absolute inset-y-0 right-0 w-6 bg-[repeating-conic-gradient(var(--background)_0_25%,var(--foreground)_0_50%)] bg-size-[12px_12px]" />
      </div>

      <dl className="grid grid-cols-3 divide-x divide-hairline">
        {stats.map((s) => (
          <div key={s.label} className="flex flex-col gap-1.5 px-4 py-3 sm:px-8 sm:py-5">
            <dt className="text-xs text-muted-foreground">{s.label}</dt>
            <dd className="flex items-center gap-1.5 font-race text-[min(1.875rem,7.5vw)] leading-none font-extrabold text-foreground tabular-nums sm:text-5xl">
              {s.value}
              {s.tag && <span className="-ml-1 self-end text-[0.55em] text-muted-foreground">{s.tag}</span>}
              {s.flame && <Flame className="size-5 shrink-0 text-days sm:size-6" aria-hidden />}
            </dd>
            <dd role="img" aria-label={s.say} title={s.say} className={cn("mt-1 flex h-2.5 -skew-x-12 sm:h-3.5", s.label === "Streak" ? "gap-0.5 sm:gap-1" : "bg-surface-highest")}>
              {s.visual}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
