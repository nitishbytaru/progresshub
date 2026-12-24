import { Suspense, type ReactNode } from "react";
import { ArrowDown, ArrowRight, ArrowUp, CalendarDays, Dumbbell, Flame, History, MessageSquare, Send, Target, TrendingDown, Trophy, Wheat, Drumstick, type LucideIcon } from "lucide-react";
import { BrandMark } from "@/components/shell/brand";
import { PlayLink } from "@/components/shell/play-link";
import { BigPlate, Chip, PlateStack } from "./big-plate";
import { LoginLink } from "./login-link";

const pill = "inline-flex h-14 items-center justify-center gap-2 rounded-full px-3 text-sm font-bold min-[360px]:px-4 min-[380px]:text-[15px] sm:px-7 sm:text-base whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current";
const primary = `${pill} bg-primary text-primary-foreground hover:bg-primary-hover active:bg-primary-pressed`;
const outline = `${pill} border-2 border-outline text-ink hover:bg-hover`;
const display = "font-display font-bold uppercase tracking-[-0.02em]";

/** The way in. It carries ?next= along, so it reads the address and needs a Suspense. */
const Go = ({ className, children }: { className: string; children: ReactNode }) => (
  <Suspense fallback={<span className={`${className} invisible`}>{children}</span>}>
    <LoginLink className={className}>{children}</LoginLink>
  </Suspense>
);

type Fact = [LucideIcon, string];
/** One plate: its picture on one side, its words on the other. Sides swap down the page. */
function Station({ flip, title, line, facts, plate }: { flip?: boolean; title: string; line: string; facts: Fact[]; plate: ReactNode }) {
  return (
    <section className="mx-auto grid max-w-[1320px] items-center gap-10 px-5 py-14 sm:px-8 lg:min-h-[52rem] wide:grid-cols-2 lg:gap-20 lg:px-12 lg:py-20">
      <div className={flip ? "wide:order-2" : ""}>
        <h2 className={`${display} text-7xl leading-[0.86] text-balance sm:text-8xl xl:text-9xl`}>{title}</h2>
        <p className="mt-5 max-w-[34ch] text-lg leading-relaxed text-ink-variant sm:text-xl">{line}</p>
        <ul className="mt-8 flex gap-8 sm:gap-12">
          {facts.map(([Icon, label]) => (
            <li key={label} className="flex flex-col items-center gap-2 text-sm font-semibold text-ink-variant">
              <Icon className="size-7 text-ink" aria-hidden /> {label}
            </li>
          ))}
        </ul>
      </div>
      {plate}
    </section>
  );
}

/**
 * Landing for signed-out fit visitors, served at / on fit.progresshub.space. Fit is four plates: lift, eat, weigh, coach.
 * Each is one giant bumper plate with its number printed on it; the hero is all four on the bar, the end is an empty bar.
 */
export default function FitWelcomePage() {
  return (
    <div className="min-h-dvh overflow-x-clip">
      <header className="sticky top-0 z-30 bg-background">
        <nav aria-label="Main" className="mx-auto flex h-16 max-w-[1320px] items-center justify-between gap-3 px-5 sm:px-8 lg:px-12">
          <span className="flex items-center gap-2">
            <BrandMark className="size-7 sm:size-8" />
            <span className="flex items-baseline gap-1 text-[15px] font-bold tracking-[-0.015em] sm:text-base">
              progresshub <span className="font-display text-xl tracking-[0.04em] uppercase">fit</span>
            </span>
          </span>
          <Go className="inline-flex h-11 items-center rounded-full border border-outline px-5 text-sm font-bold whitespace-nowrap transition-colors hover:bg-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">Log in</Go>
        </nav>
      </header>

      <main>
        <section className="mx-auto grid max-w-[1320px] items-center gap-y-12 px-5 pt-8 pb-16 sm:px-8 sm:pt-12 wide:min-h-[calc(100svh-4rem)] wide:grid-cols-2 wide:py-4 lg:px-12">
          <div className="relative z-10 min-w-0">
            <h1 className={`${display} text-[5.75rem] leading-[0.82] min-[380px]:text-[6.75rem] sm:text-[10rem] wide:text-[min(9.5rem,17svh)] xl:text-[min(12rem,19svh)]`}>
              Beat <br />last <br />time.
            </h1>
            <p className="mt-6 max-w-[30ch] text-lg leading-relaxed text-ink-variant sm:text-xl wide:mt-[3svh] wide:max-lg:text-base">Sets, food and weight in one log. Your last session is always there to beat.</p>
            <div className="mt-8 flex gap-2 sm:gap-3 wide:mt-[4svh]">
              <Go className={primary}>
                Get started <ArrowRight className="size-4 max-[359px]:hidden" aria-hidden />
              </Go>
              <PlayLink className={outline} />
            </div>
          </div>
          <PlateStack className="mx-auto w-[112%] max-w-none -translate-x-[5%] wide:mx-0 wide:w-[125%] wide:translate-x-0 lg:w-[135%]" />
        </section>

        <Station
          title="See what to beat."
          line="Every set sits under the same set from last session."
          facts={[[Dumbbell, "647 moves"], [History, "Last time"], [Trophy, "Records"]]}
          plate={
            <BigPlate id="lift" side="right" fill="var(--plate-back)" ink="#ffffff" rim={["PROGRESSHUB FIT", "SAMPLE SET"]} left="42.5" right="KG" say="A blue plate marked 42.5 kg. Last time 40 kg for 10 reps, now 42.5 kg for 10: better.">
              <Chip><span className="text-ink-variant">Last</span> 40 × 10</Chip>
              <Chip low><span className="text-ink-variant">Now</span> 42.5 × 10 <ArrowUp className="size-5 text-viz-good" strokeWidth={3.5} /></Chip>
            </BigPlate>
          }
        />
        <Station
          flip
          title="Say what you ate."
          line="Write it in plain words. The calories come back."
          facts={[[Flame, "Calories"], [Drumstick, "Protein"], [Wheat, "Carbs"]]}
          plate={
            <BigPlate id="eat" side="left" fill="var(--plate-legs)" ink="#000000" rim={["PROGRESSHUB FIT", "SAMPLE MEAL"]} left="720" right="KCAL" say="A yellow plate marked 720 kcal, for a lunch of 2 roti, dal and curd.">
              <Chip>2 roti, dal, curd</Chip>
              <Chip low><Drumstick className="size-5 text-macro-protein" /> 24 g protein</Chip>
            </BigPlate>
          }
        />
        <Station
          title="One number a day."
          line="Step on the scale. See which way it moves and when you reach your target."
          facts={[[TrendingDown, "Trend"], [Target, "Target"], [CalendarDays, "Date"]]}
          plate={
            <BigPlate id="weigh" side="right" fill="var(--plate-shoulders)" ink="#ffffff" rim={["PROGRESSHUB FIT", "SAMPLE DAY"]} left="71.8" right="KG" say="A green plate marked 71.8 kg. Yesterday was 72.1 kg, so 0.3 kg down.">
              <Chip><span className="text-ink-variant">Yesterday</span> 72.1</Chip>
              <Chip low><ArrowDown className="size-5 text-viz-good" strokeWidth={3.5} /> 0.3 kg</Chip>
            </BigPlate>
          }
        />
        <Station
          flip
          title="Ask what is next."
          line="An AI coach that has read your week. Or text your log in from Telegram."
          facts={[[MessageSquare, "Coach"], [CalendarDays, "Week plan"], [Send, "Telegram"]]}
          plate={
            <BigPlate id="coach" side="left" fill="var(--plate-chest)" ink="#ffffff" rim={["PROGRESSHUB FIT", "SAMPLE ANSWER"]} left="LEG" right="DAY" say="A red plate marked leg day, the coach's answer to: what should I train?">
              <Chip>What do I train?</Chip>
              <Chip low>5 days since legs</Chip>
            </BigPlate>
          }
        />

        <section className="mt-16 bg-plate-chest text-white">
          <div className="mx-auto max-w-[1320px] px-5 pt-20 pb-16 sm:px-8 lg:px-12 lg:pt-28 lg:pb-24">
            <h2 className={`${display} text-[4.75rem] leading-[0.84] sm:text-[9rem] xl:text-[12rem]`}>
              Your bar <br />is empty.
            </h2>
            {/* The empty bar, sleeve to sleeve. */}
            <div aria-hidden className="my-12 flex items-center">
              <span className="h-5 flex-1 rounded-l-sm bg-background" />
              <span className="h-14 w-4 rounded-sm bg-background" />
              <span className="h-2.5 flex-[2.4] bg-background" />
              <span className="h-14 w-4 rounded-sm bg-background" />
              <span className="h-5 flex-1 rounded-r-sm bg-background" />
            </div>
            <div className="flex gap-2 sm:gap-3">
              <Go className={`${pill} bg-background text-ink hover:bg-background/80`}>
                Load it <ArrowRight className="size-4" aria-hidden />
              </Go>
              <PlayLink className={`${pill} border-2 border-white text-white hover:bg-background`} />
            </div>
          </div>
        </section>
      </main>

      <footer className="px-5 py-6">
        <p className="flex items-center justify-center gap-2 text-xs font-semibold text-ink-variant">
          <BrandMark className="size-5" /> progresshub fit
        </p>
      </footer>
    </div>
  );
}
