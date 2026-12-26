"use client";

import { useMemo, useState, useTransition } from "react";
import { ArrowLeft, Check, Plus, Search } from "lucide-react";
import { addCustomExercise } from "@/app/(fit)/fit/log/set-actions";
import { EXERCISES, EXERCISE_INK, customKey, toExercises, type CustomExerciseRow, type Exercise } from "@/lib/fit-exercises";
import { mostUsed, setText, type DaySheet } from "@/lib/fit-sheet";
import { MUSCLES, PLATE, muscleLabel, withArmParts, type Muscle, type Unit } from "@/lib/fit-units";
import { ExercisePic } from "./exercise-pic";
import { LoadBar } from "./load-bar";

type Filter = Muscle | "all" | "picked";
/** Letters and digits only, so "pull down", "pull-down" and "pulldown" are the same search. */
const flat = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
/** "raises" finds "raise", "crunches" finds "crunch". Names are matched by part, so "press" still finds "press". */
const one = (word: string) => (word.length > 3 ? word.replace(/(ch|sh|ss|x)es$|s$/, "$1") : word);

/** Picks exercises for the day: search everything, or look through a muscle. Several can be added in one visit. */
export function ExercisePicker({
  unit,
  muscles,
  custom,
  last,
  uses,
  added,
  onAdd,
  onRemove,
  onCreated,
  onDone,
}: {
  unit: Unit;
  /** The muscles ticked on the sheet: their exercises come first. */
  muscles: Muscle[];
  custom: CustomExerciseRow[];
  last: DaySheet["last"];
  uses: DaySheet["uses"];
  added: Set<string>;
  onAdd: (ex: Exercise) => void;
  onRemove: (key: string) => void;
  onCreated: (row: CustomExerciseRow) => void;
  onDone: () => void;
}) {
  // What was ticked on arrival: adding an exercise must not reshuffle the list under the finger.
  const [picked] = useState(muscles);
  const [filter, setFilter] = useState<Filter>(picked.length ? "picked" : "all");
  const [q, setQ] = useState("");
  const [making, setMaking] = useState(false);
  const [muscle, setMuscle] = useState<Muscle>(picked[0] ?? "chest");
  const [bw, setBw] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const all = useMemo(() => [...EXERCISES, ...toExercises(custom)], [custom]);
  const list = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).map(flat).filter(Boolean).map(one);
    const inFilter = (e: Exercise) => filter === "all" || withArmParts(filter === "picked" ? picked : [filter]).includes(e.muscle);
    const named = all.filter((e) => words.every((w) => flat(e.name).includes(w)));
    const inside = named.filter(inFilter);
    // A muscle you chose stays chosen. "Today's" was chosen for you, so it gives way when it has nothing.
    const hit = words.length && filter === "picked" && !inside.length ? named : inside;
    // The ones you do most, first.
    return hit.sort(mostUsed({ last, uses }));
  }, [all, q, filter, picked, last, uses]);
  const name = q.trim().replace(/\s+/g, " ");
  const canMake = name.length >= 2 && !all.some((e) => flat(e.name) === flat(name));

  const create = () =>
    start(async () => {
      const r = await addCustomExercise({ name, muscle, bodyweight: bw }).catch(() => ({ error: "No connection. Try again in a moment." }) as Awaited<ReturnType<typeof addCustomExercise>>);
      if (r.error || !r.exercise) return setErr(r.error ?? "Couldn't save that exercise. Try again.");
      onCreated(r.exercise);
      onAdd({ key: customKey(r.exercise.id), name: r.exercise.name, muscle: r.exercise.muscle, kind: "isolation", bodyweight: r.exercise.bodyweight, color: PLATE[r.exercise.muscle].fill });
      onDone();
    });

  const chip = (f: Filter, label: string, fill?: string) => (
    <button
      key={f}
      type="button"
      role="radio"
      aria-checked={filter === f}
      onClick={() => {
        setFilter(f);
        setMaking(false);
      }}
      className={`inline-flex h-11 shrink-0 items-center gap-2 rounded-full border px-4 text-sm font-bold transition-colors ${filter === f ? "border-ink bg-primary text-primary-foreground" : "border-outline text-ink-variant hover:bg-hover hover:text-ink"}`}
    >
      {fill && <span className="size-3 rounded-full" style={{ background: fill }} aria-hidden />}
      {label}
    </button>
  );

  return (
    <>
      <div className="flex shrink-0 flex-col gap-3 border-b border-outline-variant py-3">
        <div className="flex items-center gap-2 px-2 sm:px-4">
          <button type="button" aria-label="Back to the day" onClick={onDone} className="grid size-11 shrink-0 place-items-center rounded-full text-ink-variant hover:bg-hover hover:text-ink">
            <ArrowLeft className="size-5" aria-hidden />
          </button>
          <label className="mr-2 flex h-12 min-w-0 flex-1 items-center gap-2 rounded-xl border border-outline px-3 focus-within:border-ink">
            <Search className="size-5 shrink-0 text-ink-variant" aria-hidden />
            <input
              aria-label="Search exercises"
              value={q}
              maxLength={60}
              autoComplete="off"
              enterKeyHint="search"
              onFocus={(e) => e.currentTarget.select()}
              placeholder="Search exercises"
              onChange={(e) => {
                setQ(e.target.value);
                setMaking(false);
                setErr(null);
              }}
              className="h-full w-full min-w-0 bg-transparent text-base font-semibold outline-none placeholder:text-ink-subtle"
            />
          </label>
        </div>
        <div role="radiogroup" aria-label="Muscle" className="flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:flex-wrap sm:px-6">
          {picked.length > 0 && chip("picked", "Today's")}
          {chip("all", "All")}
          {MUSCLES.map((m) => chip(m, muscleLabel(m), PLATE[m].fill))}
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        {canMake && !making && (
          <button type="button" onClick={() => setMaking(true)} className="flex min-h-16 w-full items-center gap-3 border-b border-outline-variant px-4 py-2 text-left hover:bg-hover sm:px-6">
            <span className="grid h-10 w-14 shrink-0 place-items-center rounded-lg border border-dashed border-outline" aria-hidden>
              <Plus className="size-5" />
            </span>
            <span className="min-w-0 font-bold wrap-anywhere">Create “{name}”</span>
          </button>
        )}
        {canMake && making && (
          <div className="flex flex-col gap-3 border-b border-outline-variant px-4 py-4 sm:px-6">
            <p className="font-bold wrap-anywhere">What does “{name}” train?</p>
            <div role="radiogroup" aria-label="Muscle it trains" className="flex flex-wrap gap-2">
              {MUSCLES.map((m) => (
                <button key={m} type="button" role="radio" aria-checked={muscle === m} onClick={() => setMuscle(m)} className={`inline-flex h-11 items-center gap-2 rounded-full border px-4 text-sm font-bold ${muscle === m ? "border-ink bg-hover text-ink" : "border-outline text-ink-variant hover:bg-hover"}`}>
                  <span className="size-3 rounded-full" style={{ background: PLATE[m].fill }} aria-hidden />
                  {muscleLabel(m)}
                </button>
              ))}
            </div>
            <label className="inline-flex min-h-11 w-fit cursor-pointer items-center gap-2 text-sm font-semibold text-ink-variant">
              <input type="checkbox" checked={bw} onChange={(e) => setBw(e.target.checked)} className="size-5 accent-[var(--chalk)]" />
              Bodyweight exercise
            </label>
            {err && <p role="alert" className="text-sm font-semibold">{err}</p>}
            <button type="button" disabled={pending} onClick={create} className="h-12 rounded-full bg-primary font-bold text-primary-foreground hover:bg-primary-hover disabled:opacity-60">
              {pending ? "Creating…" : "Create and add"}
            </button>
          </div>
        )}
        <ul className="divide-y divide-outline-variant">
          {list.map((e) => {
            const on = added.has(e.key);
            const l = last[e.key]?.sets;
            return (
              <li key={e.key} className="[contain-intrinsic-height:auto_64px] [content-visibility:auto]">
                <button type="button" aria-pressed={on} data-pick={e.key} onClick={() => (on ? onRemove(e.key) : onAdd(e))} className="flex min-h-16 w-full items-center gap-3 px-4 py-2 text-left hover:bg-hover sm:px-6">
                  <ExercisePic ex={e} className="aspect-[3/2] w-14 !rounded-lg" />
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="leading-tight font-bold wrap-anywhere">{e.name}</span>
                    <span className="text-sm text-ink-variant tabular-nums">
                      {l ? `Last: ${l.map((s) => setText(s, unit, e)).slice(0, 4).join(", ")}` : muscleLabel(e.muscle)}
                    </span>
                    {e.like && <span className="text-xs text-ink-variant">Like {e.like}</span>}
                  </span>
                  <span
                    className={`grid size-9 shrink-0 place-items-center rounded-full border-2 ${on ? "" : "border-outline text-ink-variant"}`}
                    style={on ? { background: e.color, borderColor: e.color, color: EXERCISE_INK } : undefined}
                    aria-hidden
                  >
                    {on ? <Check className="size-5" strokeWidth={3.25} /> : <Plus className="size-5" />}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
        {!list.length && name && filter !== "all" && (
          <button type="button" onClick={() => setFilter("all")} className="mx-auto my-8 block h-12 rounded-full border border-outline px-6 font-bold hover:bg-hover">
            Search all muscles
          </button>
        )}
        {!list.length && !canMake && (!name || filter === "all") && <p className="px-6 py-10 text-center text-ink-variant">Type a name to create your own.</p>}
      </div>

      <div className="shrink-0 border-t border-outline-variant px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6">
        <LoadBar label={added.size ? `Fill in ${added.size} exercise${added.size === 1 ? "" : "s"}` : "Back to the day"} quiet={!added.size} onPress={onDone} />
      </div>
    </>
  );
}
