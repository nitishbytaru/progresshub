import { Suspense } from "react";
import { ArrowRight, Dumbbell, Scale, UtensilsCrossed } from "lucide-react";
import { Barbell, type BarDay } from "@/components/fit/barbell";
import { BrandMark } from "@/components/shell/brand";
import { LoadRail, SleeveStop } from "@/components/fit/load-rail";
import { WeighType } from "@/components/fit/weigh-type";
import { MUSCLES, PLATE, muscleLabel } from "@/lib/fit-units";
import { LoginLink } from "./login-link";

const SAMPLE: BarDay[] = [
  { day: "2026-01-05", muscles: ["chest", "shoulders", "triceps"], kg: 72.4 },
  { day: "2026-01-06", muscles: ["back", "biceps"], kg: 72.1 },
  { day: "2026-01-07", muscles: ["legs"], kg: 72.3 },
  { day: "2026-01-09", muscles: ["chest", "back"], kg: 71.9 },
  { day: "2026-01-10", muscles: ["shoulders", "biceps", "triceps"], kg: 71.8 },
];

const MEALS = [
  { meal: "Breakfast", dish: "Oats, milk, banana", kcal: "480", tint: "var(--food-grains)" },
  { meal: "Lunch", dish: "2 roti, dal, curd", kcal: "720", tint: "var(--food-dals)" },
  { meal: "Dinner", dish: "Rice, eggs, salad", kcal: "690", tint: "var(--food-eggs)" },
];

const BOT = [
  { icon: Scale, label: "Weigh", tags: ["72.4"] },
  { icon: Dumbbell, label: "Gym", tags: ["chest", "triceps"] },
  { icon: UtensilsCrossed, label: "Food", tags: ["lunch", "2 roti"] },
];

const primary =
  "inline-flex h-12 items-center justify-center gap-2 rounded-full bg-primary px-6 text-base font-bold text-primary-foreground transition-colors hover:bg-primary-hover active:bg-primary-pressed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";
const secondary =
  "inline-flex h-12 items-center justify-center rounded-full border border-outline px-6 text-base font-bold text-ink transition-colors hover:bg-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";
const heading = "font-display text-5xl leading-[0.9] font-bold tracking-[-0.02em] uppercase sm:text-7xl";
const lede = "mt-5 max-w-[42ch] text-lg leading-relaxed text-ink-variant";

/** Phones get the short line; larger screens keep the full sentence. */
function Lede({ short, children }: { short: string; children: React.ReactNode }) {
  return (
    <p className={lede}>
      <span className="sm:hidden">{short}</span>
      <span className="hidden sm:inline">{children}</span>
    </p>
  );
}

/** Landing for signed-out fit visitors, served at / on fit.progresshub.space. */
export default function FitWelcomePage() {
  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-30 bg-background">
        <nav aria-label="Main" className="mx-auto flex h-16 max-w-[1100px] items-center justify-between gap-3 px-5 sm:px-8 lg:px-12">
          <span className="flex items-center gap-2 text-primary">
            <BrandMark className="size-7" />
            <span className="flex items-baseline gap-1 text-[15px] font-bold tracking-[-0.015em] text-ink sm:text-base">
              progresshub <span className="font-display text-xl tracking-[0.04em] uppercase">fit</span>
            </span>
          </span>
          <span className="flex items-center gap-1 sm:gap-2">
            <Suspense fallback={<span className="h-11 w-16" aria-hidden />}>
              <LoginLink className="inline-flex h-11 items-center rounded-full px-3 text-sm whitespace-nowrap max-[359px]:hidden font-bold text-ink-variant transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
                Log in
              </LoginLink>
            </Suspense>
            <Suspense fallback={<span className="h-11 w-24" aria-hidden />}>
              <LoginLink className="inline-flex h-11 items-center rounded-full border border-outline px-4 text-sm font-bold whitespace-nowrap text-ink transition-colors hover:bg-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
                Get started
              </LoginLink>
            </Suspense>
          </span>
        </nav>
      </header>

      <main>
        <LoadRail>
          <section className="pt-16 pb-24 sm:pt-24 lg:pb-32">
            <h1 className="max-w-[12ch] font-display text-6xl leading-[0.88] font-bold tracking-[-0.02em] uppercase sm:text-8xl">
              Log it. <span className="text-ink-subtle">Lift it.</span>
            </h1>
            <Lede short="Weigh in. Train. Eat. One bar.">Weigh in, train, and eat. The week loads onto one bar, one plate for each gym day.</Lede>
            <div className="mt-8 flex flex-wrap gap-3">
              <Suspense fallback={<span className="h-12 w-40" aria-hidden />}>
                <LoginLink className={primary}>
                  Get started <ArrowRight className="size-4" aria-hidden />
                </LoginLink>
              </Suspense>
              <Suspense fallback={<span className="h-12 w-28" aria-hidden />}>
                <LoginLink className={secondary}>Log in</LoginLink>
              </Suspense>
            </div>
            <div className="mt-16 lg:mt-20">
              <Barbell days={SAMPLE} unit="kg" />
              <p className="mt-3 text-center font-display text-xs font-bold tracking-[0.14em] text-ink-subtle uppercase">Sample week · 1 plate = 1 gym day</p>
            </div>
          </section>

          <section className="relative pb-28 lg:pb-40">
            <SleeveStop label="Weigh" color="var(--chalk)" />
            <h2 className={heading}>One number a day.</h2>
            <Lede short="Step on the scale. Log it.">Step on the scale and log the number. From the next day on, you can see which way it moved.</Lede>
            <div className="mt-8">
              <WeighType />
            </div>
          </section>

          <section className="relative pb-28 lg:pb-40">
            <SleeveStop label="Lift" color="var(--plate-chest)" />
            <h2 className={heading}>Tag the muscles.</h2>
            <Lede short="Each gym day hangs a plate.">Name what you trained. Chest, back, shoulders, biceps, triceps, arms, legs, abs: each group keeps its own plate colour.</Lede>
            <ul className="mt-10 grid max-w-2xl grid-cols-4 gap-x-4 gap-y-6 sm:grid-cols-8" aria-label="Muscle groups, each with its plate colour">
              {MUSCLES.map((m) => (
                <li key={m} className="flex flex-col items-center gap-2">
                  <span
                    className="grid size-14 place-items-center rounded-full font-display text-lg font-bold shadow-[inset_0_0_0_3px_rgb(0_0_0/0.3)] sm:size-16"
                    style={{ background: PLATE[m].fill, color: PLATE[m].ink }}
                  >
                    {muscleLabel(m).slice(0, 2)}
                  </span>
                  <span className="text-xs font-semibold text-ink-variant">{muscleLabel(m)}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="relative pb-28 lg:pb-36">
            <SleeveStop label="Eat" color="var(--plate-legs)" />
            <h2 className={heading}>Say what you ate.</h2>
            <Lede short="Plain words. Calories come back.">Write the meal the way you would say it. Calories and protein come back with the plate.</Lede>
            <dl className="mt-8 max-w-lg divide-y divide-outline-variant border-y border-outline-variant">
              {MEALS.map((m) => (
                <div key={m.meal} className="flex items-center gap-4 py-4">
                  <span className="size-3 shrink-0 rounded-full" style={{ background: m.tint }} aria-hidden />
                  <dt className="w-24 shrink-0 text-sm max-[359px]:w-16 font-semibold text-ink-variant">{m.meal}</dt>
                  <dd className="min-w-0 flex-1 truncate text-sm font-semibold">{m.dish}</dd>
                  <dd className="font-display text-2xl leading-none font-bold tabular-nums">{m.kcal}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-2 font-display text-xs font-bold tracking-[0.14em] text-ink-subtle uppercase">Sample day · kcal</p>
          </section>
        </LoadRail>

        <section aria-labelledby="telegram-heading" className="border-t border-primary px-5 pt-16 pb-24 sm:px-8 lg:pb-28">
          <div className="mx-auto grid max-w-[1100px] items-center gap-12 lg:grid-cols-2 lg:gap-16">
            <div>
              <h2 id="telegram-heading" className={heading}>
                Text it in.
              </h2>
              <Lede short="Weight, gym, or a meal. One message.">Connect the fit bot and a message is a log. A weight, the muscles you trained, or what you ate.</Lede>
              <ul className="mt-8 divide-y divide-outline-variant border-y border-outline-variant">
                {BOT.map(({ icon: Icon, label, tags }) => (
                  <li key={label} className="flex items-center justify-between gap-3 py-3.5">
                    <span className="flex items-center gap-3">
                      <Icon className="size-4 text-ink-variant" aria-hidden />
                      <span className="text-sm font-semibold">{label}</span>
                    </span>
                    <span className="flex flex-wrap justify-end gap-1.5">
                      {tags.map((tag) => (
                        <span key={tag} className="rounded-md border border-outline-variant px-2 py-0.5 font-display text-xs font-bold text-ink-variant tabular-nums">
                          {tag}
                        </span>
                      ))}
                    </span>
                  </li>
                ))}
              </ul>
              <div className="mt-8">
                <Suspense fallback={<span className="h-12 w-36" aria-hidden />}>
                  <LoginLink className={primary}>
                    Get started <ArrowRight className="size-4" aria-hidden />
                  </LoginLink>
                </Suspense>
              </div>
            </div>
            <div className="mx-auto w-full max-w-sm rounded-[2rem] border border-outline bg-surface p-4" aria-hidden>
              <p className="px-2 pb-3 font-display text-sm font-bold tracking-[0.08em] text-ink-subtle uppercase">progresshub fit</p>
              <div className="flex flex-col gap-2">
                <p className="ml-auto max-w-[16rem] rounded-2xl rounded-br-md bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground">72.4</p>
                <p className="max-w-[16rem] rounded-2xl rounded-bl-md border border-outline-variant px-3 py-2 text-sm font-semibold">Saved 72.4 kg. Did you train?</p>
                <p className="ml-auto max-w-[16rem] rounded-2xl rounded-br-md bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground">gym chest triceps</p>
                <p className="max-w-[16rem] rounded-2xl rounded-bl-md border border-outline-variant px-3 py-2 text-sm font-semibold">Chest, triceps. Logged.</p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-outline-variant px-5 py-6">
        <p className="flex items-center justify-center gap-2 text-xs font-semibold text-ink-subtle">
          <BrandMark className="size-5" /> progresshub fit
        </p>
      </footer>
    </div>
  );
}
