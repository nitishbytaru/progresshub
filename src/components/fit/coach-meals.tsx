"use client";

import { useEffect, useRef, useState, useTransition, type CSSProperties } from "react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { Check, ChevronDown, Plus, Sparkles, X } from "lucide-react";
import { generateMealPrep, logPrepMeal, saveIngredients } from "@/app/(fit)/fit/coach/actions";
import type { MealPrepRow, PrepMeal } from "@/lib/fit-coach-meals";
import { MEALS, mealLabel, type CoreMeal } from "@/lib/fit-foods";
import { Dumbo } from "./dumbo";
import { fitBusy, fitError, fitToast } from "./fit-toast";
import { PlateLoader } from "./plate-loader";
import { SectionHead } from "./section-head";

type Totals = { kcal: number; protein: number; carbs: number; fiber: number };

/**
 * Today's meal prep: list what's in the kitchen, and the coach plans the meals you haven't logged
 * yet, counting what you already ate. Shortfalls (usually protein) come back as a warning to add an
 * ingredient and generate again. Each dish logs to the Food diary in one tap.
 */
export function CoachMeals({
  prep,
  targets,
  eaten,
  loggedMeals,
}: {
  prep: MealPrepRow | null;
  targets: Totals | null;
  eaten: Totals;
  /** Meals with food logged today, with their calories. */
  loggedMeals: { meal: CoreMeal; kcal: number }[];
}) {
  const [items, setItems] = useState<string[]>(prep?.ingredients ?? []);
  const [draft, setDraft] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [busy, setBusy] = useState<"gen" | CoreMeal | null>(null);
  const logged = new Set(loggedMeals.map((m) => m.meal));
  const remaining = MEALS.filter((m) => !logged.has(m));

  // Save the ingredient list as it changes (debounced), so it's there for the rest of the day.
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const t = setTimeout(() => void saveIngredients(items), 700);
    return () => clearTimeout(t);
  }, [items]);

  const add = (raw: string) => {
    const parts = raw.split(",").map((p) => p.trim()).filter((p) => p.length >= 2);
    if (!parts.length) return;
    setItems((cur) => {
      const have = new Set(cur.map((c) => c.toLowerCase()));
      return [...cur, ...parts.filter((p) => !have.has(p.toLowerCase()))].slice(0, 30);
    });
    setDraft("");
  };

  const generate = () => {
    const list = draft.trim() ? [...items, draft.trim()] : items;
    if (draft.trim()) add(draft);
    setBusy("gen");
    start(async () => {
      fitBusy("Planning your meals…");
      const r = await generateMealPrep(list);
      setBusy(null);
      if (r.error) {
        setMsg(r.error);
        return void fitError(r.error, "No meal prep");
      }
      setMsg(null);
      fitToast({
        title: `${r.meals} meal${r.meals === 1 ? "" : "s"} planned`,
        detail: r.warnings ? "Check the coach's note about missing ingredients" : "Built from what you have",
        mood: r.warnings ? "sore" : "proud",
      });
    });
  };

  const log = (m: PrepMeal) => {
    setBusy(m.meal);
    start(async () => {
      fitBusy(`Logging ${mealLabel(m.meal).toLowerCase()}…`);
      const r = await logPrepMeal(m.meal);
      setBusy(null);
      if (r.error) return void fitError(r.error, "Meal not logged");
      fitToast({ title: `Logged ${r.dish}`, detail: `${mealLabel(m.meal)} · ${Math.round(m.kcal)} kcal`, mood: "happy" });
    });
  };

  const kcalLeft = targets ? Math.round(targets.kcal - eaten.kcal) : null;

  return (
    <MotionConfig reducedMotion="user">
      <section aria-label="Meal prep" className="card-in flex min-w-0 flex-col gap-6 rounded-2xl border border-outline p-5 sm:p-8" style={{ "--card-i": 3 } as CSSProperties}>
        <SectionHead title="Meals">
          {kcalLeft === null ? (
            `${remaining.length} to plan`
          ) : (
            <>
              <span className="text-ink">{Math.abs(kcalLeft)}</span> kcal {kcalLeft < 0 ? "over" : "left"}
            </>
          )}
        </SectionHead>

        {/* Ingredients */}
          <div className="flex min-h-14 flex-wrap items-center gap-1.5 rounded-[1.75rem] border border-outline bg-background p-2 focus-within:border-ink">
            <AnimatePresence initial={false}>
              {items.map((it) => (
                <motion.span
                  key={it}
                  layout
                  initial={{ opacity: 0, scale: 0.7 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.7 }}
                  transition={{ type: "spring", stiffness: 500, damping: 30 }}
                  className="inline-flex h-9 items-center gap-1 rounded-full bg-hover pr-1 pl-3 text-sm font-semibold"
                >
                  {it}
                  <button type="button" aria-label={`Remove ${it}`} onClick={() => setItems((cur) => cur.filter((c) => c !== it))} className="relative grid size-7 place-items-center rounded-full text-ink-subtle after:absolute after:-inset-x-1 after:-inset-y-2 hover:bg-hover hover:text-ink">
                    <X className="size-3.5" aria-hidden />
                  </button>
                </motion.span>
              ))}
            </AnimatePresence>
            <input
              value={draft}
              onChange={(e) => {
                const v = e.target.value;
                if (v.endsWith(",")) add(v);
                else setDraft(v.slice(0, 40));
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  add(draft);
                } else if (e.key === "Backspace" && !draft && items.length) setItems((cur) => cur.slice(0, -1));
              }}
              onBlur={() => draft.trim() && add(draft)}
              placeholder={items.length ? "Add more…" : "Eggs, paneer, rice…"}
              aria-label="What you have. Press Enter or a comma after each ingredient"
              className="h-9 min-w-40 flex-1 bg-transparent px-2 text-base outline-none pointer-fine:text-sm placeholder:text-ink-subtle"
            />
          </div>

        {!remaining.length ? (
          <p className="text-sm text-ink-variant">Every meal is logged today.</p>
        ) : (
          (items.length > 0 || draft.trim()) && (
            <motion.button
              type="button"
              onClick={generate}
              disabled={pending}
              whileTap={{ scale: 0.97 }}
              className={`inline-flex h-12 w-full items-center justify-center gap-2 rounded-full px-6 font-bold transition-colors disabled:opacity-50 sm:w-fit ${prep?.meals.length ? "border border-outline text-ink hover:bg-hover" : "bg-primary text-primary-foreground hover:bg-primary-hover"}`}
            >
              {busy === "gen" ? <PlateLoader size="sm" /> : <Sparkles className="size-4" aria-hidden />}
              {busy === "gen" ? "Planning…" : prep?.meals.length ? "Plan again" : "Plan my meals"}
            </motion.button>
          )
        )}
        {msg && (
          <p role="status" className="-mt-2 text-sm text-ink-variant">
            {msg}
          </p>
        )}

        {/* Coach's notes: what's missing */}
        <AnimatePresence>
          {prep && prep.warnings.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="flex items-center gap-4"
              role="note"
            >
              <span className="shrink-0">
                <Dumbo mood="sore" size={56} outfit="coach" />
              </span>
              <ul className="flex flex-col gap-1.5 text-sm">
                {prep.warnings.map((w, i) => (
                  <li key={i}>{w.text}</li>
                ))}
              </ul>
            </motion.div>
          )}
        </AnimatePresence>

        {/* The plan */}
        {prep && prep.meals.length > 0 && (
          <ol className="flex flex-col divide-y divide-outline-variant border-t border-outline-variant">
            {prep.meals.map((m, i) => {
              const isLogged = logged.has(m.meal);
              return (
                <motion.li
                  key={`${prep.generated_at}-${m.meal}`}
                  initial={{ opacity: 0, y: 14, filter: "blur(4px)" }}
                  animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                  transition={{ duration: 0.35, delay: i * 0.08, ease: [0.16, 1, 0.3, 1] }}
                  className={`flex items-start gap-3 py-5 last:pb-0 ${isLogged ? "opacity-60" : ""}`}
                >
                  {/* The dish and what it is worth; ingredients and steps open on tap. */}
                  <details className="group min-w-0 flex-1">
                    <summary className="flex cursor-pointer list-none flex-col gap-1.5 rounded-lg [&::-webkit-details-marker]:hidden">
                      <span className="text-sm text-ink-subtle">{mealLabel(m.meal)}</span>
                      <span className="font-display text-2xl leading-none font-bold">{m.dish}</span>
                      <span className="flex items-center gap-1.5 text-sm text-ink-variant">
                        {Math.round(m.kcal)} kcal, {Math.round(m.protein)} g protein
                        <ChevronDown className="size-4 transition-transform group-open:rotate-180" aria-hidden />
                      </span>
                    </summary>
                    <div className="flex flex-col gap-3 pt-4 text-sm text-ink-variant">
                      <p>{m.items.map((it) => `${it.qty} ${it.name}`).join(", ")}</p>
                      <p>
                        {Math.round(m.carbs)} g carbs, {Math.round(m.fiber)} g fiber
                      </p>
                      {m.steps.length > 0 && (
                        <ol className="flex list-decimal flex-col gap-1.5 pl-5">
                          {m.steps.map((s, k) => (
                            <li key={k}>{s}</li>
                          ))}
                        </ol>
                      )}
                    </div>
                  </details>
                  {isLogged ? (
                    <span className="grid size-11 shrink-0 place-items-center" title="Logged">
                      <Check className="size-5" strokeWidth={3} aria-hidden />
                      <span className="sr-only">Logged</span>
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => log(m)}
                      disabled={pending}
                      aria-label={`Log ${m.dish} for ${mealLabel(m.meal).toLowerCase()}`}
                      className="grid size-11 shrink-0 place-items-center rounded-full border border-outline text-ink transition-colors hover:bg-hover disabled:opacity-60"
                    >
                      {busy === m.meal ? <PlateLoader size="sm" /> : <Plus className="size-5" aria-hidden />}
                    </button>
                  )}
                </motion.li>
              );
            })}
          </ol>
        )}
      </section>
    </MotionConfig>
  );
}
