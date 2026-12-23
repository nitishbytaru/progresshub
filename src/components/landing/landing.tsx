import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowRight, BellRing, PenLine, Trophy } from "lucide-react";
import { Circuit } from "@/components/progress/circuit";
import { DailyGains } from "@/components/progress/daily-gains";
import { PaceDials } from "@/components/progress/pace-dials";
import { TrajectoryChart } from "@/components/progress/trajectory-chart";
import { AnimatedRichCard } from "@/components/share/animated-rich-card";
import { BrandMark, XName } from "@/components/shell/brand";
import { SessionGuard } from "@/components/auth/session-guard";
import { GridRace } from "@/components/landing/grid-race";
import { MotionRoot, Reveal, TypedLog } from "@/components/landing/motion-bits";
import { RaceTrack } from "@/components/landing/race-track";
import { ScoreCheck, ScoreCheckButton } from "@/components/landing/score-check";
import { SAMPLE_CARDS, SAMPLE_PACES, SAMPLE_ROWS, SAMPLE_TODAY, SECTORS } from "@/components/landing/sectors";
import { FinishMark, PhoneChat } from "@/components/landing/telegram-finale";
import { GOAL } from "@/lib/progress";

const SHARE_TITLE = "progresshub: race other X creators to 500K impressions";
const SHARE_DESCRIPTION = "Log your X impressions once a day, see your pace and estimated 500K date, and race every other creator to the same finish line.";
const SHARE_IMAGE = { url: "/landing/how-far-og.png", width: 1200, height: 630, alt: "How far are you from 500K impressions on X? A race car nears the finish line." };

export const landingMetadata: Metadata = {
  title: { absolute: SHARE_TITLE },
  description: SHARE_DESCRIPTION,
  alternates: { canonical: "/" },
  openGraph: { title: SHARE_TITLE, description: SHARE_DESCRIPTION, url: "/", type: "website", siteName: "progresshub", images: [SHARE_IMAGE] },
  twitter: { card: "summary_large_image", title: SHARE_TITLE, description: SHARE_DESCRIPTION, images: [SHARE_IMAGE] },
};

const LOGIN = "/login";
/** Where a signed-in visitor goes: their own race. */
const MY_RACE = "/analytics";

/* Slanted like the app's plates; the words inside stand straight. */
const plate = "group inline-flex h-14 -skew-x-12 items-center justify-center px-7 text-base font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-4";
const primary = `${plate} bg-primary text-primary-foreground hover:bg-primary-hover active:bg-primary-pressed focus-visible:outline-primary`;
const secondary = `${plate} border-2 border-border text-foreground hover:bg-hover focus-visible:outline-primary`;
const onPurple = `${plate} bg-background text-foreground hover:bg-background/80 focus-visible:outline-background`;
const inner = "inline-flex skew-x-12 items-center gap-2";
const CIRCUIT_SECTORS = SECTORS.map((s) => ({ pct: (s.to / GOAL) * 100, color: s.color }));
const [YELLOW, GREEN, PURPLE] = SECTORS.map((s) => s.color);
const heading = "font-race text-5xl leading-[0.92] font-extrabold uppercase min-[360px]:text-6xl sm:text-7xl xl:text-8xl";
const lede = "mt-6 max-w-[46ch] text-lg leading-relaxed text-muted-foreground";
const frame = "mt-10 rounded-2xl border border-border p-4 sm:p-6";

/** The key words of a heading, on a slanted plate in their sector's colour. */
const Plate = ({ color, children }: { color: string; children: ReactNode }) => (
  <span className="mt-2 inline-block -skew-x-12 px-[0.18em] pt-[0.06em] pb-[0.04em] whitespace-nowrap text-background" style={{ background: color }}>
    <span className="inline-block skew-x-12">{children}</span>
  </span>
);

/** The title row of a live example, always marked as sample data. */
const FrameTitle = ({ children }: { children: ReactNode }) => (
  <div className="mb-5 flex items-baseline justify-between gap-3">
    <h3 className="text-xl font-bold tracking-[-0.015em]">{children}</h3>
    <span className="font-mono text-xs text-subtle">sample data</span>
  </div>
);

/** Phones get the short line; larger screens keep the full sentence. */
function Lede({ short, children }: { short: string; children: ReactNode }) {
  return (
    <p className={lede}>
      <span className="sm:hidden">{short}</span>
      <span className="hidden sm:inline">{children}</span>
    </p>
  );
}

const BOT = [
  { icon: BellRing, label: "Nudge", tags: ["missed days"], color: "text-lap-slower", meaning: "A reminder on days you haven't logged" },
  { icon: PenLine, label: "Log", tags: ["28,400", "+1,200"], color: "text-lap-faster", meaning: "Send your total, or what you added" },
  { icon: Trophy, label: "Stats", tags: ["rank", "streak", "share"], color: "text-lap-best", meaning: "Rank, streak and milestones, each ready to post on X" },
];

/**
 * The X landing page, at x.progresshub.space for everyone (the proxy serves it from /welcome). Signed-in visitors get the same page with "My race" where the sign-up and log-in
 * buttons are (user request, 2026-12-20). Both versions are static: the proxy picks one, so nothing swaps after loading.
 */
export function Landing({ signedIn = false }: { signedIn?: boolean }) {
  const start = signedIn ? { href: MY_RACE, label: "My race" } : { href: LOGIN, label: "Start your race" };
  const rank = signedIn ? (
    <Link href="/leaderboard" className={secondary}>
      <span className={inner}>See your rank</span>
    </Link>
  ) : (
    <ScoreCheckButton className={secondary}>
      <span className={inner}>Check your rank</span>
    </ScoreCheckButton>
  );
  return (
    <MotionRoot>
      <noscript>
        <style>{`[data-reveal]{opacity:1!important;transform:none!important;clip-path:none!important}`}</style>
      </noscript>

      <header className="sticky top-0 z-30 bg-background">
        <nav aria-label="Main" className="mx-auto flex h-16 max-w-[1320px] items-center justify-between gap-3 px-5 sm:px-8 lg:px-12">
          <span className="flex items-center gap-2 sm:gap-2.5">
            <BrandMark className="size-6 sm:size-8" />
            <XName />
          </span>
          <span className="flex items-center gap-1 sm:gap-2">
            {signedIn ? (
              <Link href={MY_RACE} className="group -skew-x-12 bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary">
                <span className={inner}>
                  My race <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
                </span>
              </Link>
            ) : (
              <>
                <Link href={LOGIN} className="rounded-lg px-3 py-2 text-sm font-semibold text-muted-foreground transition-colors hover:text-foreground">
                  Log in
                </Link>
                <Link href={LOGIN} className="rounded-lg border border-border px-4 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-hover">
                  Sign up
                </Link>
              </>
            )}
          </span>
        </nav>
      </header>

      <SessionGuard signedIn={signedIn} />
      {!signedIn && <ScoreCheck />}
      <main className="overflow-x-clip">
        {/* The grid: the whole lap at a glance, and the way into each part of it. */}
        <section className="mx-auto flex max-w-[1320px] flex-col gap-12 px-5 pt-6 pb-24 sm:px-8 sm:pt-14 lg:min-h-[calc(100svh-4rem)] lg:justify-between lg:gap-10 lg:px-12 lg:pt-10 lg:pb-12">
          <div className="grid items-center gap-x-12 gap-y-7 sm:gap-y-10 lg:my-auto lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
            <div>
              <h1 className="font-race text-[4rem] leading-[0.86] font-extrabold uppercase min-[360px]:text-[4.75rem] min-[380px]:text-[5.5rem] sm:text-[8.5rem] lg:text-[7.5rem] xl:text-[9.5rem]">
                One finish line. <Plate color={PURPLE}>500K.</Plate>
              </h1>
              <Reveal delay={0.12}>
                <Lede short="Log daily. See your pace and rank.">Log your X impressions once a day. See your pace, your estimated date, and every creator racing to the same number.</Lede>
              </Reveal>
              <Reveal delay={0.24} className="mt-8 flex flex-wrap gap-x-4 gap-y-3 pl-1.5">
                <Link href={start.href} className={primary}>
                  <span className={inner}>
                    {start.label} <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
                  </span>
                </Link>
                {rank}
              </Reveal>
            </div>
            <Circuit pct={88} sectors={CIRCUIT_SECTORS} className="order-first h-auto w-full max-[379px]:w-52 lg:order-none lg:w-[112%]" />
          </div>
          <nav aria-label="What you do here">
            <ul className="grid grid-cols-3 gap-3.5 px-1.5 sm:gap-4">
              {SECTORS.map((s) => (
                <li key={s.id}>
                  <a
                    href={`#${s.id}`}
                    className="group flex h-16 -skew-x-12 items-center justify-center text-background transition-transform hover:-translate-y-1 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary motion-reduce:transition-none sm:h-20 sm:justify-between sm:px-6"
                    style={{ background: s.color }}
                  >
                    <span className="skew-x-12 font-race text-3xl leading-none font-extrabold uppercase sm:text-4xl">{s.name}</span>
                    <span className="hidden skew-x-12 text-sm font-bold sm:block">{s.range}</span>
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </section>

        <RaceTrack>
          {/* To 250K: the daily log and what it tells you */}
          <section id="log" className="scroll-mt-32 pt-14 pb-28 lg:scroll-mt-24 lg:pt-0 lg:pb-40">
            <Reveal>
              <h2 className={heading}>
                One number <Plate color={YELLOW}>a day.</Plate>
              </h2>
              <Lede short="Copy it from X analytics. Ten seconds.">Copy your total from X analytics and log it. It takes ten seconds, and it never touches your X account.</Lede>
              <div className="mt-8 max-w-sm">
                <TypedLog />
              </div>
            </Reveal>
            <Reveal delay={0.1} className={frame}>
              <FrameTitle>Daily gains</FrameTitle>
              <DailyGains rows={SAMPLE_ROWS} today={SAMPLE_TODAY} />
            </Reveal>
            <Reveal className={frame}>
              <FrameTitle>When you&apos;ll reach 500K</FrameTitle>
              <PaceDials paces={SAMPLE_PACES} bestDay={Math.max(...SAMPLE_ROWS.map((r) => r.delta ?? 0))} />
              <div className="mt-6 sm:mt-8">
                <TrajectoryChart rows={SAMPLE_ROWS} eta={SAMPLE_PACES[0].eta} pace={SAMPLE_PACES[0].perDay} etaSlow={SAMPLE_PACES[1].eta} paceSlow={SAMPLE_PACES[1].perDay} height="h-56 sm:h-72" />
              </div>
            </Reveal>
          </section>

          {/* To 375K: the leaderboard */}
          <section id="race" className="scroll-mt-32 pb-28 lg:scroll-mt-24 lg:pb-40">
            <Reveal>
              <h2 className={heading}>
                Same goal. <Plate color={GREEN}>Same board.</Plate>
              </h2>
              <Lede short="One goal, so every number compares.">Everyone races to the same 500K, so the numbers finally compare like with like.</Lede>
            </Reveal>
            <div className="mt-10">
              <FrameTitle>Race to 500K</FrameTitle>
              <GridRace />
            </div>
            <div className="mt-9 ml-1.5">{rank}</div>
          </section>

          {/* To 500K: share cards, then the bot */}
          <section id="post" className="scroll-mt-32 pb-28 lg:scroll-mt-24 lg:pb-40">
            <Reveal>
              <h2 className={heading}>
                Post <Plate color={PURPLE}>the win.</Plate>
              </h2>
              <Lede short="Six cards, drawn from your numbers.">Six cards drawn from your own numbers, each with post text ready to edit.</Lede>
            </Reveal>
            <ul tabIndex={0} aria-label="Sample share cards" className="mt-10 -mr-5 flex snap-x gap-3 overflow-x-auto pr-5 pb-3 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary sm:mr-0 sm:grid sm:grid-cols-2 sm:gap-4 sm:overflow-visible sm:pr-0 sm:pb-0">
              {SAMPLE_CARDS.map((card) => (
                <li key={card.kind} className="w-[85%] shrink-0 snap-start overflow-hidden rounded-2xl border border-border sm:w-auto">
                  <AnimatedRichCard p={card.rich} label={`${card.name} card with sample data: ${card.rich.hero} ${card.rich.heroUnit}`} />
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="telegram-heading" className="grid items-center gap-14 pb-28 lg:pb-40 xl:grid-cols-[minmax(0,1fr)_350px]">
            <div>
              <Reveal>
                <h2 id="telegram-heading" className={heading}>
                  Cross it from <Plate color={PURPLE}>Telegram.</Plate>
                </h2>
                <Lede short="Log by text. Get nudged on missed days.">Connect the progresshub bot and your daily log becomes a text message. Miss a day and it nudges you.</Lede>
              </Reveal>
              <ul className="mt-8 divide-y divide-hairline border-y border-hairline">
                {BOT.map(({ icon: Icon, label, tags, color, meaning }) => (
                  <li key={label} className="flex items-center justify-between gap-3 py-3.5">
                    <span className="flex items-center gap-3">
                      <Icon className={`size-5 ${color}`} aria-hidden />
                      <span className="text-sm font-semibold">{label}</span>
                      <span className="sr-only">{meaning}</span>
                    </span>
                    <span className="flex flex-wrap justify-end gap-1.5" aria-hidden>
                      {tags.map((tag) => (
                        <span key={tag} className="rounded-md border border-hairline px-2 py-0.5 font-mono text-xs text-muted-foreground tabular-nums">
                          {tag}
                        </span>
                      ))}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
            <Reveal delay={0.1}>
              <PhoneChat />
            </Reveal>
          </section>
        </RaceTrack>

        <FinishMark>
          <div className="flex flex-wrap gap-x-4 gap-y-3 pl-1.5">
            <Link href={start.href} className={onPurple}>
              <span className={inner}>
                {start.label} <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
              </span>
            </Link>
            {!signedIn && (
              <Link href={LOGIN} className={`${plate} border-2 border-background hover:bg-background hover:text-foreground focus-visible:outline-background`}>
                <span className={inner}>Log in</span>
              </Link>
            )}
          </div>
        </FinishMark>
      </main>

      <footer className="border-t border-hairline px-5 py-6">
        <p className="flex items-center justify-center gap-2 font-mono text-xs text-subtle">
          <BrandMark className="size-5" /> progresshub
        </p>
      </footer>
    </MotionRoot>
  );
}
