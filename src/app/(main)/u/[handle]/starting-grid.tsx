import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { CarIcon, FinishIcon, StoppedIcon } from "@/components/progress/race-icons";
import { fmtCompact, fmtDate } from "@/lib/format";
import { cn } from "@/lib/utils";

const SLOTS = 5;

type Rank = { rank: number; of: number; toNext: number | null; lead: number | null };
type Props = { rank: Rank | null; finishedOn: string | null; finished: boolean; lastLogged: string };

const panel =
  "panel-dark group flex h-full flex-col justify-between gap-6 rounded-2xl p-5 transition-colors hover:border-foreground/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:p-6";
const word = "font-race text-5xl leading-[0.85] font-extrabold uppercase sm:text-7xl sm:leading-[0.85]";

/** Where this creator stands on the leaderboard, as a starting grid seen from above. The leader is out in front on the right. */
export function StartingGrid({ rank, finished, finishedOn, lastLogged }: Props) {
  if (finished || !rank) {
    const Icon = finished ? FinishIcon : StoppedIcon;
    return (
      <Link
        href={finished ? "/leaderboard?finishers=1" : "/leaderboard"}
        aria-label={finished ? "Race finished: reached 500K. See all finishers" : `Not on the leaderboard now, last logged ${fmtDate(lastLogged)}. See the leaderboard`}
        className={panel}
      >
        <Head title={finished ? "Race" : "On the grid"} />
        <span className="flex items-center gap-5">
          <Icon className="size-16 shrink-0 sm:size-24" />
          <span className={word}>{finished ? "Finished" : "Off track"}</span>
        </span>
        <span className="font-mono text-xs text-muted-foreground">
          {finished ? `500K reached${finishedOn ? ` ${fmtDate(finishedOn)}` : ""}` : `last log ${fmtDate(lastLogged)}`}
        </span>
      </Link>
    );
  }
  const n = Math.min(rank.of, SLOTS);
  // `n` places that include this creator, as close to the front as possible.
  const first = Math.min(Math.max(rank.rank - Math.floor(n / 2), 1), Math.max(1, rank.of - n + 1));
  const places = Array.from({ length: n }, (_, i) => first + n - 1 - i);
  const gap = rank.toNext !== null ? `+${fmtCompact(rank.toNext)}` : rank.lead !== null ? `+${fmtCompact(rank.lead)}` : null;
  return (
    <Link
      href="/leaderboard"
      aria-label={`Place ${rank.rank} of ${rank.of} on the leaderboard${gap ? (rank.toNext !== null ? `, ${gap} to place ${rank.rank - 1}` : `, leads by ${gap}`) : ""}. See the leaderboard`}
      className={panel}
    >
      <Head title="On the grid">
        {gap && (
          <span className="flex items-baseline gap-1.5 font-mono text-xs text-muted-foreground">
            {rank.toNext === null && "leads by"}
            <span className="font-race text-2xl leading-none font-extrabold text-foreground">{gap}</span>
            {rank.toNext !== null && `to P${rank.rank - 1}`}
          </span>
        )}
      </Head>
      <span aria-hidden className="grid auto-cols-fr grid-flow-col gap-1.5 pb-7 sm:gap-3 sm:pb-10">
        {places.map((place) => {
          const me = place === rank.rank;
          return (
            // Two staggered files, as on a real grid: odd places on the near side, even ones a row back.
            <span key={place} data-place={place} data-me={me || undefined} className={cn("flex flex-col gap-2", place % 2 === 0 && "translate-y-7 sm:translate-y-10")}>
              <span
                className={cn(
                  "grid h-16 place-items-center border-y-2 border-r-2 sm:h-24",
                  me ? "border-rank bg-rank text-background" : "border-foreground/35 text-foreground/45",
                )}
              >
                <CarIcon className="size-11 sm:size-18" />
              </span>
              <span className={cn("text-right font-race text-xl leading-none font-extrabold tabular-nums sm:text-2xl", !me && "text-muted-foreground")}>P{place}</span>
            </span>
          );
        })}
      </span>
    </Link>
  );
}

const Head = ({ title, children }: { title: string; children?: React.ReactNode }) => (
  <span className="flex min-h-7 items-center justify-between gap-4">
    <span className="text-xl font-bold tracking-[-0.015em]">{title}</span>
    <span className="flex items-center gap-3">
      {children}
      <ArrowRight className="size-4 text-muted-foreground transition-[translate,color] group-hover:translate-x-1 group-hover:text-foreground" aria-hidden />
    </span>
  </span>
);
