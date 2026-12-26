"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { ChevronRight, Copy, Cookie, Moon, Pencil, Plus, Sun, Sunrise, Trash2, UtensilsCrossed, type LucideIcon } from "lucide-react";
import { copyMeal, deleteFood } from "@/app/(fit)/fit/food/actions";
import type { CustomFood, FoodEntry } from "@/lib/fit";
import { ALL_MEALS, MEALS, formatQty, mealLabel, type Diet, type Food, type Meal } from "@/lib/fit-foods";
import type { Targets } from "@/lib/fit-nutrition";
import { AddFoodDialog } from "./add-food-dialog";
import { EditFoodDialog } from "./edit-food-dialog";
import { FoodIcon, foodFor } from "./food-icon";
import { Dish } from "./dish";
import { FitButton, FitWindow } from "./fit-window";
import { FuelPlate, MacroWindow } from "./fuel-plate";
import { fitBusy, fitError, fitToast, type FitToast } from "./fit-toast";

const MEAL_ICON: Record<Meal, LucideIcon> = { breakfast: Sunrise, lunch: Sun, snack: Cookie, dinner: Moon, custom: UtensilsCrossed };
const addDays = (d: string, n: number) => new Date(new Date(`${d}T00:00:00Z`).getTime() + n * 86_400_000).toISOString().slice(0, 10);
const ease = [0.2, 0.9, 0.25, 1] as const;

/**
 * The day's food: the fuel plate, and every meal as a dinner plate with its foods on it. A press on the fuel plate opens every
 * macro; a press on a meal opens its foods, or adds the first one.
 */
export function FoodDiary({
  day,
  entries,
  custom,
  targets,
  recent,
  diet,
  yesterdayMeals,
}: {
  day: string;
  entries: FoodEntry[];
  custom: CustomFood[];
  targets: Targets | null;
  recent: Food[];
  diet: Diet | null;
  yesterdayMeals: Meal[];
}) {
  const [adding, setAdding] = useState<Meal | null>(null);
  const [editing, setEditing] = useState<FoodEntry | null>(null);
  const [lastMeal, setLastMeal] = useState<Meal>("breakfast");
  const [swiped, setSwiped] = useState<string | null>(null);
  /** The window that is open. */
  const [open, setOpen] = useState<Meal | "macros" | null>(null);
  const meals: Meal[] = entries.some((e) => e.meal === "custom") ? ALL_MEALS : MEALS;
  const [pending, start] = useTransition();
  // Entries present on first paint don't animate in; anything added later drops in.
  const [firstPaint] = useState(() => new Set(entries.map((e) => e.id)));
  const fresh = entries.filter((e) => !firstPaint.has(e.id)).map((e) => e.id);

  const totals = entries.reduce(
    (t, e) => ({ kcal: t.kcal + e.kcal, protein: t.protein + e.protein, carbs: t.carbs + e.carbs, fiber: t.fiber + e.fiber }),
    { kcal: 0, protein: 0, carbs: 0, fiber: 0 },
  );
  const run = (fn: () => Promise<{ error?: string }>, ok?: FitToast) =>
    start(async () => {
      fitBusy(ok?.kind === "gone" ? "Removing…" : "Saving…");
      const r = await fn();
      if (r.error) fitError(r.error);
      else if (ok) fitToast(ok);
    });
  const remove = (e: FoodEntry) => {
    setSwiped(null);
    run(() => deleteFood(e.id), { title: `Removed ${e.name}`, detail: `${mealLabel(e.meal)} · ${Math.round(e.kcal)} kcal`, kind: "gone" });
  };

  const add = (meal: Meal) => {
    setOpen(null);
    setLastMeal(meal);
    setAdding(meal);
  };
  const inMeal = open && open !== "macros" ? entries.filter((e) => e.meal === open) : [];
  const kcalOf = (list: FoodEntry[]) => Math.round(list.reduce((n, e) => n + e.kcal, 0));

  return (
    <MotionConfig reducedMotion="user">
      <div className="grid grid-cols-1 gap-4 sm:gap-6 md:grid-cols-2 md:items-start">
        <section aria-label="Day totals" className="card-in flex min-w-0 flex-col rounded-2xl border border-outline md:sticky md:top-6">
          <button type="button" onClick={() => setOpen("macros")} className="relative rounded-2xl p-4 transition-colors hover:bg-hover sm:p-6">
            <FuelPlate totals={totals} targets={targets} />
            <ChevronRight className="absolute top-4 right-4 size-5 text-ink-subtle" aria-hidden />
            <span className="sr-only">Show all macros</span>
          </button>
          {!targets && (
            <Link href="/me" className="mx-4 mb-4 grid h-12 place-items-center rounded-full border border-outline font-bold hover:border-ink hover:bg-hover sm:mx-6 sm:mb-6">
              Set up targets
            </Link>
          )}
        </section>

        <section aria-label="Meals" className="card-in min-w-0 rounded-2xl border border-outline px-4 py-1 sm:px-6 sm:py-2" style={{ ["--card-i" as string]: 1 }}>
          <ul className="divide-y divide-outline-variant">
            {meals.map((meal) => {
              const items = entries.filter((e) => e.meal === meal);
              const some = items.length > 0;
              const name = mealLabel(meal);
              const count = `${items.length} ${items.length === 1 ? "food" : "foods"}`;
              return (
                <li key={meal} className="flex min-h-22 items-center gap-1">
                  <button type="button" aria-label={some ? `${name}: ${kcalOf(items)} kcal, ${count}. Show them` : `${name}: nothing yet. Add food`} onClick={() => (some ? setOpen(meal) : add(meal))} className="-ml-2 flex min-h-20 min-w-0 flex-1 items-center gap-4 rounded-xl px-2 text-left transition-colors hover:bg-hover">
                    <Dish foods={items.map(foodFor)} Icon={MEAL_ICON[meal]} size={60} />
                    <span className="flex min-w-0 flex-1 flex-col gap-1">
                      <span className={`flex items-center gap-1 font-display text-2xl leading-none font-bold uppercase ${some ? "" : "text-ink-variant"}`}>
                        <span className="truncate">{name}</span> {some && <ChevronRight className="size-4 shrink-0 text-ink-subtle" aria-hidden />}
                      </span>
                      {some && <span className="text-[0.8125rem] text-ink-variant">{count}</span>}
                    </span>
                    {some && <span className="font-display text-2xl leading-none font-bold tabular-nums">{kcalOf(items)}</span>}
                  </button>
                  {!some && yesterdayMeals.includes(meal) && (
                    <button
                      type="button"
                      disabled={pending}
                      aria-label={`Copy ${name.toLowerCase()} from the day before`}
                      title="Copy from the day before"
                      onClick={() => run(() => copyMeal(addDays(day, -1), day, meal), { title: `Copied ${name.toLowerCase()}`, detail: "From the day before" })}
                      className="flex h-12 shrink-0 items-center gap-1.5 rounded-full px-3 text-sm text-ink-variant hover:bg-hover hover:text-ink"
                    >
                      <Copy className="size-3.5" aria-hidden /> Day before
                    </button>
                  )}
                  <button type="button" onClick={() => add(meal)} aria-label={`Add food to ${name}`} className="-mr-3 grid size-12 shrink-0 place-items-center rounded-full hover:bg-hover">
                    <Plus className="size-[1.375rem]" aria-hidden />
                  </button>
                </li>
              );
            })}
            {meals.length < ALL_MEALS.length && (
              <li>
                <button type="button" onClick={() => add("custom")} className="flex min-h-14 w-full items-center justify-between text-[0.9375rem] text-ink-variant hover:text-ink">
                  Another meal <Plus className="size-[1.125rem]" aria-hidden />
                </button>
              </li>
            )}
          </ul>
        </section>

        {open === "macros" && <MacroWindow totals={totals} targets={targets} onClose={() => setOpen(null)} />}
        {open && open !== "macros" && (
          <FitWindow title={mealLabel(open)} onClose={() => setOpen(null)} className="max-h-[92dvh] overflow-y-auto [scrollbar-width:none] sm:max-w-lg">
            {inMeal.length ? (
              <>
                <div className="flex items-center gap-5">
                  <Dish foods={inMeal.map(foodFor)} Icon={MEAL_ICON[open]} size={128} />
                  <p className="flex flex-col gap-2 font-display leading-none font-bold tabular-nums">
                    <span className="text-[3.5rem]">
                      {kcalOf(inMeal)}
                      <span className="ml-1.5 text-xl text-ink-variant">kcal</span>
                    </span>
                    <span className="text-2xl text-macro-protein">
                      {Math.round(inMeal.reduce((n, e) => n + e.protein, 0))}
                      <span className="ml-1.5 text-base text-ink-variant">g protein</span>
                    </span>
                  </p>
                </div>
                <ul className="-mx-4">
                  <AnimatePresence initial={false}>
                    {inMeal.map((e, i) => (
                      <EntryRow key={e.id} e={e} index={i} open fresh={fresh.includes(e.id)} swiped={swiped === e.id} onSwipe={(on) => setSwiped(on ? e.id : null)} onEdit={() => setEditing(e)} onRemove={() => remove(e)} pending={pending} />
                    ))}
                  </AnimatePresence>
                </ul>
              </>
            ) : (
              <p className="text-sm text-ink-variant">Nothing here yet</p>
            )}
            <div className="flex">
              <FitButton kind="outline" label="Add food" onPress={() => add(open)} />
            </div>
          </FitWindow>
        )}
        <EditFoodDialog entry={editing} onClose={() => setEditing(null)} />
        <AddFoodDialog
          open={adding !== null}
          onOpenChange={(o) => !o && setAdding(null)}
          day={day}
          meal={adding ?? lastMeal}
          diet={diet}
          custom={custom}
          recent={recent}
          targets={targets}
        />
      </div>
    </MotionConfig>
  );
}

/** One food: icon, name, amount, kcal, edit and delete. Swipe left on touch to reveal Delete. */
function EntryRow({
  e,
  index,
  open,
  fresh,
  swiped,
  onSwipe,
  onEdit,
  onRemove,
  pending,
}: {
  e: FoodEntry;
  index: number;
  open: boolean;
  fresh: boolean;
  swiped: boolean;
  onSwipe: (on: boolean) => void;
  onEdit: () => void;
  onRemove: () => void;
  pending: boolean;
}) {
  const reduce = useReducedMotion();
  const food = foodFor(e);
  return (
    <motion.li
      layout
      className="relative overflow-hidden border-b border-outline-variant last:border-b-0"
      initial={fresh ? { opacity: 0, height: 0 } : false}
      animate={{ opacity: 1, height: "auto" }}
      exit={{ opacity: 0, height: 0 }}
      transition={{ duration: 0.3, ease }}
    >
      {/* Revealed behind the row when swiped. */}
      <button
        type="button"
        tabIndex={swiped ? 0 : -1}
        onClick={onRemove}
        disabled={pending}
        className="absolute inset-y-0 right-0 flex w-24 items-center justify-center gap-1.5 bg-primary-soft text-sm font-bold text-ink"
        aria-label={`Delete ${e.name}`}
        aria-hidden={!swiped}
      >
        <Trash2 className="size-4" aria-hidden /> Delete
      </button>
      <motion.div
        drag={reduce ? false : "x"}
        dragDirectionLock
        dragConstraints={{ left: -96, right: 0 }}
        dragElastic={0.08}
        dragSnapToOrigin={false}
        animate={{ x: swiped ? -96 : 0 }}
        transition={{ type: "spring", stiffness: 500, damping: 40 }}
        onDragEnd={(_, info) => onSwipe(info.offset.x < -48)}
        className={`relative flex touch-pan-y items-center gap-3 bg-surface px-4 py-3 ${fresh ? "food-flash" : ""}`}
      >
        <motion.span
          initial={fresh ? { y: -28, scale: 0.5, opacity: 0 } : open ? { scale: 0.6, opacity: 0 } : false}
          animate={{ y: 0, scale: 1, opacity: 1 }}
          transition={fresh ? { type: "spring", stiffness: 520, damping: 13, delay: 0.1 } : { type: "spring", stiffness: 420, damping: 22, delay: 0.04 * index }}
        >
          <FoodIcon food={food} size={40} />
        </motion.span>
        <button type="button" onClick={onEdit} className="-my-1 min-w-0 flex-1 rounded-lg py-1 text-left hover:bg-hover">
          <p className="truncate font-semibold">{e.name}</p>
          <p className="text-xs text-ink-subtle">
            {formatQty(e.servings, e.serving_label)} · {Math.round(e.protein)} g protein
            {e.source === "ai" ? " · estimate" : ""}
          </p>
        </button>
        <span className="w-12 text-right font-display text-xl font-bold tabular-nums">{Math.round(e.kcal)}</span>
        <button
          type="button"
          aria-label={`Edit ${e.name}`}
          onClick={onEdit}
          className="grid size-9 place-items-center rounded-full text-ink-subtle hover:bg-hover hover:text-ink"
        >
          <Pencil className="size-4" aria-hidden />
        </button>
        <button
          type="button"
          aria-label={`Remove ${e.name}`}
          disabled={pending}
          onClick={onRemove}
          className="hidden size-9 place-items-center rounded-full text-ink-subtle hover:bg-hover hover:text-ink sm:grid"
        >
          <Trash2 className="size-4" aria-hidden />
        </button>
      </motion.div>
    </motion.li>
  );
}
