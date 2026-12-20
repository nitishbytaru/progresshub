import { ArrowUpRight } from "lucide-react";
import { Avatar } from "@/components/shell/brand";
import { cn } from "@/lib/utils";

type Props = { name: string; handle: string; photo: string | null; place: { rank: number; of: number } | null };

/** The driver being introduced, like the graphic before a race: photo and place plate, and the name as large as the page allows. */
export function DriverIntro({ name, handle, photo, place }: Props) {
  const x = `https://x.com/${handle}`;
  return (
    <section aria-label="Creator" className="flex flex-col gap-6 sm:flex-row sm:items-center sm:gap-10">
      <div className="flex items-end gap-4 pl-3 sm:pl-5">
        <span className="block size-28 shrink-0 -skew-x-12 overflow-hidden border-2 border-foreground sm:size-44">
          <Avatar name={name} src={photo} className="size-full scale-x-125 skew-x-12 rounded-none font-race text-5xl font-extrabold uppercase sm:text-7xl" />
        </span>
        {place && (
          <p className="flex h-14 -skew-x-12 items-center bg-rank px-5 text-background sm:hidden">
            <Place {...place} />
          </p>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <h1
          title={name}
          className={cn(
            "font-race leading-[0.88]! font-extrabold break-words uppercase",
            name.length > 18 ? "line-clamp-5 text-[1.75rem] min-[380px]:text-[2.25rem] sm:text-5xl lg:text-7xl" : "line-clamp-2 text-[3.5rem] sm:text-7xl lg:text-8xl",
          )}
        >
          {name}
        </h1>
        <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-3">
          {place && (
            <p className="ml-1.5 hidden h-14 -skew-x-12 items-center bg-rank px-6 text-background sm:flex">
              <Place {...place} />
            </p>
          )}
          <a
            href={x}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`View @${handle} on X (opens in a new tab)`}
            className="group inline-flex min-h-11 min-w-0 items-center gap-2 font-mono text-base font-semibold sm:text-lg"
          >
            <span className="truncate underline decoration-border underline-offset-4 transition-colors group-hover:decoration-foreground">@{handle}</span>
            <span className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-border px-2.5 py-1.5 font-sans text-xs transition-colors group-hover:border-foreground">
              X profile <ArrowUpRight className="size-3.5" aria-hidden />
            </span>
          </a>
        </div>
      </div>
    </section>
  );
}

const Place = ({ rank, of }: { rank: number; of: number }) => (
  <span className="flex skew-x-12 items-baseline gap-1.5 whitespace-nowrap">
    <span className="sr-only">
      Place {rank} of {of} on the leaderboard
    </span>
    <span aria-hidden className="font-race text-4xl leading-none font-extrabold tabular-nums">
      P{rank}
    </span>
    <span aria-hidden className="text-xs font-bold">
      of {of}
    </span>
  </span>
);
