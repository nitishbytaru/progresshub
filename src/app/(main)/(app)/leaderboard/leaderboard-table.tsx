"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Trophy, ArrowRight, Flame, Search } from "lucide-react";
import { Avatar } from "@/components/shell/brand";
import { fmt, fmtAgo, fmtCompact, fmtPct, fmtSigned } from "@/lib/format";
import { GOAL } from "@/lib/progress";
import { OpenLogButton } from "@/components/progress/log-launcher";
import { StoppedIcon } from "@/components/progress/race-icons";
import { cn } from "@/lib/utils";

export type Creator = {
  name: string;
  handle: string;
  total: number;
  pace7: number;
  streak: number;
  avatarUrl: string | null;
  isYou: boolean;
  /** Most recent gain (latest log minus the one before) and when that latest log was. */
  lastGain: number | null;
  lastLoggedOn: string;
};

/** Places 1–3: a faint metal shade on the row plus a solid metal rank badge (user-approved podium tints). */
const PODIUM: Record<number, { row: string; badge: string }> = {
  1: { row: "bg-gold/10 hover:bg-gold/15", badge: "bg-gold text-background" },
  2: { row: "bg-silver/10 hover:bg-silver/15", badge: "bg-silver text-background" },
  3: { row: "bg-bronze/10 hover:bg-bronze/15", badge: "bg-bronze text-background" },
};

type Props = {
  creators: Creator[];
  today: string;
  /** The three counts in the header row: creators racing, finished and inactive. */
  racing: React.ReactNode;
  finishers: React.ReactNode;
  inactive?: React.ReactNode;
  /** The viewer's last log date when they're inactive: shows a "log to rejoin" banner. */
  youInactiveSince?: string | null;
};

export function LeaderboardTable({ creators, today, racing, finishers, inactive, youInactiveSince }: Props) {
  const [query, setQuery] = useState("");

  // One ranking only: closest to 500K first.
  const ranked = useMemo(
    () => [...creators].sort((a, b) => b.total - a.total).map((c, i) => ({ ...c, rank: i + 1 })),
    [creators],
  );
  const q = query.trim().toLowerCase().replace(/^@/, "");
  const shown = q ? ranked.filter((c) => c.handle.includes(q) || c.name.toLowerCase().includes(q)) : ranked;

  return (
    <div className="flex flex-col gap-4">
      {/* One row of four equal icons, beside the title from sm up. Only one is ever grown, so it always fits. */}
      <div className="flex items-center gap-2">
        <h1 className="sr-only sm:not-sr-only sm:order-1 sm:mr-auto sm:whitespace-nowrap text-[1.75rem] leading-tight font-bold tracking-[-0.025em] sm:text-[2.5rem]">
          Race to <span className="text-primary">500K</span>
        </h1>
        <div className="order-1 flex shrink-0 gap-2 sm:order-3">
          {racing}
          {finishers}
          {inactive}
        </div>
        {/* An icon until it is pointed at, focused or holds a search. Grows into what is left of the row. */}
        <label
          data-open={query !== "" || undefined}
          className="board-search group/search order-2 flex h-11 w-11 min-w-11 shrink cursor-pointer items-center gap-2 overflow-hidden rounded-lg border border-border bg-background px-[11px] text-foreground transition-[width,background-color,border-color,color] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] focus-within:w-72 focus-within:border-foreground focus-within:bg-foreground focus-within:text-background hover:w-72 hover:border-foreground hover:bg-foreground hover:text-background data-open:w-72 data-open:border-foreground data-open:bg-foreground data-open:text-background motion-reduce:transition-none"
        >
          <Search className="size-5 shrink-0" strokeWidth={2.5} aria-hidden />
          <span className="sr-only">Search creators</span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Creator"
            className="w-full min-w-0 cursor-pointer bg-transparent text-base opacity-0 scheme-light outline-none transition-opacity duration-200 placeholder:text-background/65 group-focus-within/search:cursor-text group-focus-within/search:opacity-100 group-hover/search:opacity-100 group-data-open/search:opacity-100 pointer-fine:sm:text-sm"
          />
        </label>
      </div>

      {youInactiveSince && (
        <OpenLogButton
          aria-label={`You're off the race table: your last log was ${fmtAgo(youInactiveSince, today)}. Log today to rejoin.`}
          className="panel-dark flex w-full items-center text-left gap-3 rounded-2xl border border-primary/40 px-4 py-3 transition-colors hover:bg-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:px-5"
        >
          <StoppedIcon className="size-5 shrink-0 text-muted-foreground" />
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold">You&apos;re inactive</span>
            <span className="block font-mono text-[11px] text-subtle">last log {fmtAgo(youInactiveSince, today)}</span>
          </span>
          <span className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-primary px-3.5 text-sm font-semibold text-primary-foreground">
            Log to rejoin
            <ArrowRight className="size-3.5" strokeWidth={2.5} aria-hidden />
          </span>
        </OpenLogButton>
      )}

      <div className="panel-dark overflow-hidden rounded-2xl">
        {ranked.length === 0 ? (
          <div className="flex flex-col items-center gap-3 px-6 py-16 text-center">
            <Trophy className="size-12 text-muted-foreground" strokeWidth={1.5} aria-hidden />
            <p className="text-lg font-semibold">Be the first</p>
            <p className="sr-only">No one is on the board yet. Log your first day and you&apos;ll be the first creator here.</p>
          </div>
        ) : shown.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <p className="font-semibold">No creators match “{query}”.</p>
            <button onClick={() => setQuery("")} className="mt-2 text-sm font-medium text-muted-foreground underline hover:text-foreground">
              Clear search
            </button>
          </div>
        ) : (
          <ol>
            <li aria-hidden className="hidden grid-cols-[32px_minmax(0,1fr)_minmax(0,1fr)_76px_72px_52px] gap-4 border-b border-hairline px-6 py-3 text-xs text-muted-foreground md:grid lg:grid-cols-[56px_minmax(0,1.3fr)_minmax(0,2fr)_104px_96px_72px] lg:gap-6">
              <span>Rank</span>
              <span>Creator</span>
              <span>Progress to 500K</span>
              <span className="text-right">Latest gain</span>
              <span className="text-right">7-day pace</span>
              <span className="text-right">Streak</span>
            </li>
            {shown.map((c) => {
              const pct = (c.total / GOAL) * 100;
              const podium = PODIUM[c.rank];
              return (
                <li
                  key={c.handle}
                  // `#you` (after login from the landing page's rank check) scrolls here, with room above.
                  id={c.isYou ? "you" : undefined}
                  aria-current={c.isYou ? "true" : undefined}
                  className="scroll-mt-24 border-b border-hairline last:border-b-0"
                >
                  {/* The whole row opens the creator's public progresshub page. */}
                  <Link
                    href={`/u/${c.handle}`}
                    prefetch={false}
                    className={cn(
                      "viz-row grid grid-cols-[24px_minmax(0,1fr)] items-center gap-x-2.5 gap-y-2 px-4 py-3 transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary md:grid-cols-[32px_minmax(0,1fr)_minmax(0,1fr)_76px_72px_52px] md:gap-x-4 md:px-6 lg:grid-cols-[56px_minmax(0,1.3fr)_minmax(0,2fr)_104px_96px_72px] lg:gap-x-6",
                      podium ? podium.row : c.isYou ? "bg-primary-soft hover:bg-primary-soft/70" : "hover:bg-hover",
                    )}
                  >
                  <span
                    className={cn(
                      "flex h-6 w-fit min-w-6 items-center justify-center rounded-full px-1 font-mono text-[11px] font-semibold md:h-7 md:min-w-7 md:px-1.5 md:text-xs",
                      podium ? podium.badge : c.isYou ? "bg-rank text-background" : "border border-border",
                    )}
                  >
                    {c.rank}
                  </span>
                  <span className="flex min-w-0 items-center gap-3">
                    <Avatar name={c.name} src={c.avatarUrl} className="hidden border border-border bg-background text-foreground sm:inline-flex" />
                    <span className="min-w-0">
                      <span className="flex items-center gap-1.5 text-sm font-semibold">
                        <span className="truncate">{c.name}</span>
                        {c.isYou && (
                          <span className="shrink-0 rounded-full bg-foreground px-1.5 py-px text-[11px] font-semibold text-background">You</span>
                        )}
                      </span>
                      <span className="hidden truncate font-mono text-xs text-muted-foreground sm:block">@{c.handle}</span>
                    </span>
                    {/* Phones: the streak as a small bubble in the row's corner (pace and latest gain are md+ only). */}
                    {c.streak > 0 && (
                      <span
                        aria-label={`${c.streak}-day streak`}
                        className="ml-auto inline-flex shrink-0 items-center gap-0.5 rounded-full border border-hairline px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground md:hidden"
                      >
                        <Flame className="size-3 text-days" aria-hidden />
                        {c.streak}d
                      </span>
                    )}
                  </span>
                  {/* Impressions, % of 500K and what's left, in one cell */}
                  <span className="col-span-2 flex min-w-0 flex-col gap-1.5 md:col-span-1">
                    <span className="flex items-baseline justify-between gap-3">
                      <span className="font-mono text-sm font-semibold md:text-base">{fmt(c.total)}</span>
                      <span className="shrink-0 font-mono text-xs text-muted-foreground">
                        <span className={cn(c.isYou && "text-primary")}>{fmtPct(pct)}</span>
                        <span className="hidden text-subtle sm:inline"> · {c.total >= GOAL ? "done" : `${fmtCompact(GOAL - c.total)} left`}</span>
                      </span>
                    </span>
                    <span
                      className="h-1.5 overflow-hidden rounded-full bg-surface-highest"
                      role="img"
                      aria-label={`${fmt(c.total)} of 500,000, ${c.total >= GOAL ? "goal reached" : `${fmt(GOAL - c.total)} to go`}`}
                    >
                      <span
                        className={cn("animate-track-fill block h-full rounded-full", c.isYou || c.total >= GOAL ? "bg-distance" : "bg-distance-dim")}
                        style={{ width: `${Math.min(pct, 100)}%` }}
                      />
                    </span>
                  </span>
                  <span className="hidden flex-col items-end md:flex">
                    <span className={cn("font-mono text-sm font-semibold", c.lastGain && c.lastGain > 0 && "text-primary")}>
                      {c.lastGain == null ? "—" : fmtSigned(c.lastGain)}
                    </span>
                    <span className="font-mono text-[11px] text-subtle">{c.lastGain == null ? "first log" : fmtAgo(c.lastLoggedOn, today)}</span>
                  </span>
                  <span className="hidden text-right font-mono text-sm md:block">
                    {fmtSigned(c.pace7)}
                  </span>
                  <span className="hidden items-center justify-end gap-1 font-mono text-sm md:flex">
                    {c.streak > 0 && <Flame className="size-3.5 text-days" aria-hidden />}
                    {c.streak}d
                  </span>
                  <span className="sr-only">(view @{c.handle}&apos;s profile)</span>
                  </Link>
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </div>
  );
}
