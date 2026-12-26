"use client";

import { useActionState, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { animate, motion, useMotionValue, useTransform } from "motion/react";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, Mars, Scale, TrendingDown, TrendingUp, Venus } from "lucide-react";
import { DIET_LABEL, type Diet } from "@/lib/fit-foods";
import {
  GOAL_LABEL,
  targets,
  type Activity,
  type FitProfile,
  type Goal,
  type Sex,
} from "@/lib/fit-nutrition";
import { UNIT_COOKIE, fmtWeight, fromKg, parseWeight, type Unit } from "@/lib/fit-units";
import { saveProfile, type ProfileState } from "./actions";
import { fitBusy, fitError, fitToast } from "@/components/fit/fit-toast";
import { YearPicker } from "./year-picker";
import { PlateLoader } from "@/components/fit/plate-loader";
import { Loaded } from "@/components/fit/loaded-bar";
import { ActivityLadder } from "./activity-ladder";
import { DayPegs, DietList, SlideSwitch, Tiles } from "./choosers";
import { SectionHead } from "@/components/fit/section-head";

const GOALS = ([["lose", TrendingDown], ["maintain", Scale], ["gain", TrendingUp]] as const).map(([value, Icon]) => ({ value: value as Goal, label: GOAL_LABEL[value], top: <Icon className="size-7" /> }));
const PACES = [["0.25", "gentle"], ["0.5", "steady"], ["0.75", "firm"], ["1", "hard"]];

const rememberUnit = (u: Unit) => {
  document.cookie = `${UNIT_COOKIE}=${u}; path=/; max-age=31536000; samesite=lax`;
};

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      <span className="flex items-baseline justify-between gap-3">
        <span className="text-xs font-bold tracking-[0.14em] text-ink-subtle uppercase">
          {label}
        </span>
        {hint && <span className="text-xs text-ink-subtle">{hint}</span>}
      </span>
      {children}
    </div>
  );
}

const inputCls =
  "h-14 w-full rounded-xl border border-outline bg-background px-4 font-display text-3xl font-bold text-ink outline-none transition-colors focus:border-ink";

/**
 * Fit profile. With no profile yet it runs as a 3-step setup (you → goal → habits); afterwards it's
 * one settings form. A live preview shows the calorie and protein targets the inputs produce.
 */
export function ProfileForm({
  profile,
  latestKg,
  today,
  unit: savedUnit,
  burn,
}: {
  profile: FitProfile | null;
  latestKg: number | null;
  today: string;
  unit: Unit;
  /** What you really burn, once there is enough food and weight logged. */
  burn?: number;
}) {
  const router = useRouter();
  const setup = profile === null;
  const reduce = useReducedMotion();
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);
  const [unit, setUnitState] = useState<Unit>(savedUnit);
  const [sex, setSex] = useState<Sex>(profile?.sex ?? "male");
  const [birth, setBirth] = useState(String(profile?.birth_year ?? ""));
  const [height, setHeight] = useState(String(profile?.height_cm ?? ""));
  const [activity, setActivity] = useState<Activity>(
    profile?.activity ?? "moderate",
  );
  const [goal, setGoal] = useState<Goal>(profile?.goal ?? "maintain");
  const [target, setTarget] = useState(
    profile?.target_kg ? fmtWeight(profile.target_kg, savedUnit) : "",
  );
  const [rate, setRate] = useState(String(profile?.weekly_rate_kg || 0.5));
  const [diet, setDiet] = useState<Diet>(profile?.diet ?? "nonveg");
  const [gymDays, setGymDays] = useState(profile?.gym_days_target ?? 4);
  // Unsaved changes: the save button wakes up (and pulses) only when something differs from the last save.
  const snapshot = JSON.stringify([unit, sex, birth, height, activity, goal, target, rate, diet, gymDays]);
  const [saved, setSaved] = useState(snapshot);
  const dirty = snapshot !== saved;

  const [state, action, pending] = useActionState<ProfileState, FormData>(
    async (prev, fd) => {
      fitBusy("Saving profile…");
      const r = await saveProfile(prev, fd);
      if (r?.error) fitError(r.error, "Profile not saved");
      if (r?.saved)
        fitToast({
          title: setup ? "Profile set up!" : "Profile saved",
          detail: setup ? "Your coach is ready" : "Targets updated",
        });
      if (r?.saved) setSaved(snapshot);
      if (r?.saved && setup) router.push("/coach");
      return r;
    },
    null,
  );

  const setUnit = (u: Unit) => {
    // The target is the same weight in the new unit, not the same digits.
    const typed = parseWeight(target, unit);
    if ("kg" in typed) setTarget(fmtWeight(typed.kg, u));
    setUnitState(u);
    rememberUnit(u);
  };

  // Live preview from the current inputs (same formulas the coach uses).
  const preview =
    latestKg && Number(birth) > 1900 && Number(height) >= 100
      ? targets(
          {
            sex,
            birth_year: Number(birth),
            height_cm: Number(height),
            activity,
            goal,
            target_kg: null,
            weekly_rate_kg: Number(rate),
            diet,
            gym_days_target: gymDays,
            water_target_ml: 3000,
          },
          latestKg,
          today,
          burn,
        )
      : null;

  const sections = [
    {
      title: "You",
      body: (
        <>
          <Field label="Sex" hint="for the calorie formula">
            <SlideSwitch name="sex" label="Sex, for the calorie formula" options={[{ value: "male", label: "Male", Icon: Mars }, { value: "female", label: "Female", Icon: Venus }]} value={sex} onPick={setSex} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Birth year">
              {/* The database takes 1920 to 2015; the app is for ages 13 and up. */}
              <YearPicker name="birth_year" value={birth} min={1920} max={Math.min(2015, Number(today.slice(0, 4)) - 13)} start={2000} onPick={setBirth} className={inputCls} />
            </Field>
            <Field label="Height" hint="cm">
              <input
                name="height_cm"
                inputMode="decimal"
                value={height}
                onChange={(e) => setHeight(e.target.value)}
                className={inputCls}
                aria-label="Height in centimetres"
                required
              />
            </Field>
          </div>
          <Field label="Activity" hint="outside the gym too">
            <ActivityLadder value={activity} onChange={setActivity} />
          </Field>
        </>
      ),
    },
    {
      title: "Goal",
      body: (
        <>
          <Field label="Goal">
            <Tiles name="goal" label="Goal" options={GOALS} value={goal} onPick={setGoal} />
          </Field>
          <Field label="Target weight" hint="optional">
            <div className="flex items-center gap-3">
              <input
                name="target"
                inputMode="decimal"
                value={target}
                onChange={(e) => setTarget(e.target.value)}
                className={inputCls}
                aria-label={`Target weight in ${unit}`}
              />
              <SlideSwitch name="unit" label="Weight unit" options={[{ value: "kg", label: "kg" }, { value: "lb", label: "lb" }]} value={unit} onPick={setUnit} className="w-32 shrink-0" />
            </div>
          </Field>
          {goal !== "maintain" && (
            <Field label="Pace" hint={`${unit} a week`}>
              <Tiles
                name="weekly_rate_kg"
                label="Change per week"
                options={PACES.map(([r, word]) => {
                  const n = unit === "lb" ? fromKg(Number(r), "lb").toFixed(1) : r;
                  return { value: r, label: word, say: `${n} ${unit} a week, ${word}`, top: n };
                })}
                value={rate}
                onPick={setRate}
              />
            </Field>
          )}
          {goal === "maintain" && (
            <input type="hidden" name="weekly_rate_kg" value="0" />
          )}
        </>
      ),
    },
    {
      title: "Habits",
      body: (
        <>
          <Field label="Diet">
            <DietList value={diet} onPick={setDiet} />
          </Field>
          <Field label="Gym days a week" hint={`${gymDays} / 7`}>
            <DayPegs value={gymDays} onPick={setGymDays} />
          </Field>
        </>
      ),
    },
  ];

  const tabs = sections.map((s) => s.title);
  const go = (i: number) => {
    setDir(i > step ? 1 : -1);
    setStep(i);
  };
  // The balance above links here: open the goal, then bring the form into view.
  const form = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const open = () => {
      if (location.hash !== "#goal") return;
      setStep(setup ? 0 : 1);
      form.current?.scrollIntoView({ block: "start" });
      // So that the same link works again.
      history.replaceState(history.state, "", location.pathname + location.search);
    };
    addEventListener("hashchange", open);
    return () => removeEventListener("hashchange", open);
  }, [setup]);
  const age = Number(birth) > 1900 ? Number(today.slice(0, 4)) - Number(birth) : null;
  const summary = [
    [height ? `${height} cm` : "—", age ? `${age}y` : null].filter(Boolean).join(" · "),
    goal === "maintain" ? GOAL_LABEL[goal] : `${GOAL_LABEL[goal]} · ${unit === "lb" ? fromKg(Number(rate), "lb").toFixed(1) : rate}/wk`,
    `${DIET_LABEL[diet]} · ${gymDays}d`,
  ];
  const slide = {
    initial: reduce ? { opacity: 0 } : { opacity: 0, x: dir * 36, filter: "blur(6px)" },
    animate: { opacity: 1, x: 0, filter: "blur(0px)" },
    transition: { duration: reduce ? 0.15 : 0.45, ease: EASE },
  };

  return (
    <div className="grid gap-5 md:grid-cols-12 md:items-start md:gap-6">
      <div ref={form} className="card-in flex min-w-0 scroll-mt-6 flex-col gap-4 rounded-2xl border border-outline p-4 sm:p-6 md:col-span-7" style={{ "--card-i": 1 } as CSSProperties}>
        {setup ? (
          <ol className="flex gap-2" aria-label="Setup steps">
            {sections.map((s, i) => (
              <li key={s.title} className="flex flex-1 flex-col gap-1.5">
                <span className="relative h-1.5 overflow-hidden rounded-full bg-track">
                  <motion.span
                    className="absolute inset-0 origin-left rounded-full bg-ink"
                    initial={false}
                    animate={{ scaleX: i <= step ? 1 : 0 }}
                    transition={{ duration: reduce ? 0 : 0.5, ease: EASE }}
                  />
                </span>
                <span className={`text-xs font-bold transition-colors ${i === step ? "text-ink" : "text-ink-subtle"}`}>{s.title}</span>
              </li>
            ))}
          </ol>
        ) : (
          /* Tabs: three plates on one bar. The chalk plate slides to the open one; each shows its current answer. */
          <div role="tablist" aria-label="Profile sections" className="relative grid grid-cols-3">
            <span aria-hidden className="absolute inset-x-0 top-12 h-2.5 -translate-y-1/2 rounded-full bg-steel/60 sm:top-16" />
            {tabs.map((t, i) => {
              const on = i === step;
              return (
                <button
                  key={t}
                  type="button"
                  role="tab"
                  id={`me-tab-${i}`}
                  aria-selected={on}
                  aria-controls={`me-pane-${i}`}
                  onClick={() => go(i)}
                  className="group relative flex min-w-0 flex-col items-center gap-2 rounded-2xl px-1 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
                >
                  <span className={`relative grid size-24 place-items-center rounded-full border-2 bg-background transition-colors sm:size-32 ${on ? "border-ink text-primary-foreground" : "border-steel text-ink-variant group-hover:border-ink group-hover:text-ink"}`}>
                    {on && (
                      <motion.span
                        layoutId="me-tab"
                        aria-hidden
                        className="absolute inset-0 rounded-full bg-primary"
                        transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 320, damping: 28 }}
                      />
                    )}
                    <span aria-hidden className={`absolute inset-1.5 rounded-full border-2 sm:inset-2 ${on ? "border-black/20" : "border-ink/15"}`} />
                    <span className="relative font-display text-xl leading-none font-bold uppercase sm:text-3xl">{t}</span>
                  </span>
                  <span className={`text-center text-xs leading-snug text-balance sm:text-sm ${on ? "text-ink" : "text-ink-subtle"}`}>{summary[i]}</span>
                </button>
              );
            })}
          </div>
        )}

        <form action={action} className="flex flex-col gap-4">
          {/* Every field stays mounted so the hidden panes still submit; the active one slides in. */}
          {sections.map((s, i) =>
            i === step ? (
              <motion.section
                key={`${s.title}-on`}
                id={`me-pane-${i}`}
                role={setup ? undefined : "tabpanel"}
                aria-labelledby={setup ? undefined : `me-tab-${i}`}
                aria-label={setup ? s.title : undefined}
                {...slide}
                className="flex flex-col gap-5 pt-2"
              >
                {setup && <h2 className="font-display text-3xl leading-none font-bold uppercase">{s.title}</h2>}
                {s.body}
              </motion.section>
            ) : (
              <section key={`${s.title}-off`} hidden>
                {s.body}
              </section>
            ),
          )}

          <div className="flex items-center gap-3">
            {setup && step > 0 && (
              <button
                type="button"
                onClick={() => go(step - 1)}
                className="inline-flex h-14 items-center gap-2 rounded-full border border-outline px-5 font-semibold text-ink-variant hover:bg-hover hover:text-ink"
              >
                <ArrowLeft className="size-4" aria-hidden /> Back
              </button>
            )}
            {setup && step < sections.length - 1 ? (
              <button
                type="button"
                onClick={() => go(step + 1)}
                className="group inline-flex h-14 flex-1 items-center justify-center gap-2 rounded-full bg-primary font-bold text-primary-foreground hover:bg-primary-hover"
              >
                Next <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
              </button>
            ) : (
              <motion.button
                type="submit"
                disabled={pending || (!setup && !dirty)}
                animate={dirty && !reduce && !pending ? { scale: [1, 1.025, 1] } : { scale: 1 }}
                transition={dirty && !reduce ? { duration: 1.6, repeat: Infinity, ease: "easeInOut" } : { duration: 0.2 }}
                className="inline-flex h-14 flex-1 items-center justify-center gap-2 rounded-full bg-primary font-bold text-primary-foreground transition-opacity hover:bg-primary-hover disabled:opacity-40"
              >
                {pending ? (
                  <>
                    <PlateLoader size="sm" /> Saving…
                  </>
                ) : setup ? (
                  <>
                    <Check className="size-4" aria-hidden /> Start coaching
                  </>
                ) : dirty ? (
                  <>
                    <span aria-hidden className="size-2 rounded-full bg-primary-foreground" /> Save changes
                  </>
                ) : (
                  <>
                    <Check className="size-4" aria-hidden /> All saved
                  </>
                )}
              </motion.button>
            )}
          </div>
          <p aria-live="polite" className="sr-only">
            {state?.error ?? (state?.saved && !setup ? "Profile saved. Targets updated." : "")}
          </p>
          {state?.error && <p className="text-sm text-ink">{state.error}</p>}
        </form>

      </div>

      {/* Live preview of what these settings mean. Phones: on top, it's the payoff. */}
      <aside
        aria-label="Your daily targets"
        className="card-in order-first flex min-w-0 flex-col gap-4 rounded-2xl border border-outline p-4 sm:p-6 md:sticky md:top-6 md:order-none md:col-span-5"
        style={{ "--card-i": 0 } as CSSProperties}
      >
        <SectionHead title="Daily targets" />
        <div className="min-w-0">
            {preview ? (
              <p className="font-display text-6xl leading-none font-bold" aria-label={`${preview.kcal} kcal a day`}>
                <Num value={preview.kcal} />
                <span className="ml-1 text-xl text-ink-subtle">kcal</span>
              </p>
            ) : (
              <p className="font-display text-6xl leading-none font-bold text-ink-subtle">—</p>
            )}
        </div>

        {preview ? (
          <>
            {/* Burn vs eat: a plate per 100 kcal, on one scale instead of a sentence. */}
            <div
              role="img"
              aria-label={`Burn about ${preview.tdee} kcal, eat ${preview.kcal} kcal: ${preview.adjust === 0 ? "maintenance" : `${preview.adjust > 0 ? "+" : ""}${preview.adjust} kcal a day`}${preview.floored ? ", held at a safe minimum" : ""}`}
              className="flex flex-col gap-2"
            >
              {[
                ["Burn", preview.tdee, "var(--steel)"],
                ["Eat", preview.kcal, "var(--chalk)"],
              ].map(([l, v, c]) => (
                <div key={l as string} className="grid grid-cols-[40px_1fr_52px] items-center gap-2">
                  <span className="text-xs text-ink-subtle">{l}</span>
                  <Loaded amount={v as number} most={Math.max(preview.tdee, preview.kcal)} each={100} color={c as string} />
                  <span className="text-right font-display text-xl leading-none font-bold tabular-nums">
                    <Num value={v as number} />
                  </span>
                </div>
              ))}
              <span className="self-end rounded-full border border-outline-variant px-2 py-0.5 text-xs text-ink-variant">
                {preview.adjust === 0 ? "maintenance" : `${preview.adjust > 0 ? "+" : "−"}${Math.abs(preview.adjust)}/day`}
                {preview.floored && " · safe min"}
              </span>
            </div>
            {/* A plate per macro, its rim in the macro's colour. */}
            <dl className="flex justify-between gap-2">
              {(
                [
                  ["Protein", preview.protein, "var(--macro-protein)"],
                  ["Carbs", preview.carbs, "var(--macro-carbs)"],
                  ["Fiber", preview.fiber, "var(--macro-fiber)"],
                ] as const
              ).map(([l, v, c]) => (
                <div key={l} className="flex min-w-0 flex-1 flex-col-reverse items-center gap-2.5">
                  <dt className="font-display text-[1.0625rem] leading-none font-bold uppercase" style={{ color: c }}>{l}</dt>
                  <dd className="grid aspect-square w-full max-w-28 place-items-center rounded-full border-[9px] bg-panel-high font-display text-[1.75rem] leading-none font-bold" style={{ borderColor: c }}>
                    <span>
                      <Num value={v} />
                      <span className="ml-0.5 text-base text-ink-variant">g</span>
                    </span>
                  </dd>
                </div>
              ))}
            </dl>
            <p
              className="text-xs text-ink-subtle"
              title="Estimates, not medical advice. They adapt once you log food for 2 weeks."
            >
              {burn ? "from your food + weigh-ins" : `from ${fmtWeight(latestKg!, unit)} ${unit}`} · estimate
            </p>
          </>
        ) : (
          <p className="text-xs text-ink-subtle">{latestKg ? "add birth year + height" : "log a weigh-in first"}</p>
        )}
      </aside>
    </div>
  );
}

const EASE = [0.2, 0.9, 0.25, 1] as const;

/** A number that glides to its new value whenever the inputs change it. */
function Num({ value }: { value: number }) {
  const reduce = useReducedMotion();
  const mv = useMotionValue(value);
  const text = useTransform(mv, (v) => Math.round(v).toLocaleString("en-US"));
  useEffect(() => {
    if (reduce) {
      mv.set(value);
      return;
    }
    const c = animate(mv, value, { duration: 0.7, ease: EASE });
    return () => c.stop();
  }, [value, reduce, mv]);
  return <motion.span className="tabular-nums">{text}</motion.span>;
}
