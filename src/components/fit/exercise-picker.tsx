"use client";

import { useMemo, useState, useTransition } from "react";
import { ArrowLeft, ChevronRight, Plus, Search } from "lucide-react";
import { addCustomExercise } from "@/app/(fit)/fit/log/set-actions";
import { EXERCISES, EXERCISE_INK, customKey, toExercises, type CustomExerciseRow, type Exercise } from "@/lib/fit-exercises";
import { holdText, mostUsed, numText, type DaySheet } from "@/lib/fit-sheet";
import { MUSCLES, PLATE, muscleLabel, type Muscle, type Unit } from "@/lib/fit-units";
import { ExercisePic } from "./exercise-pic";

type Filter = Muscle | "all" | "picked";
/** Letters and digits only, so "pull down", "pull-down" and "pulldown" are the same search. */
const flat = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
/** "raises" finds "raise", "crunches" finds "crunch". Names are matched by part, so "press" still finds "press". */
const one = (word: string) => (word.length > 3 ? word.replace(/(ch|sh|ss|x)es$|s$/, "$1") : word);

/** Every exercise: search it, or look through a muscle. A press opens that one. Your own can be made here. */
export function ExercisePicker({
  unit,
  muscles,
  custom,
  last,
  uses,
  start: first,
  sets,
  onPick,
  onCreated,
  onDone,
}: {
  unit: Unit;
  /** The muscles ticked on the sheet: their exercises come first. */
  muscles: Muscle[];
  custom: CustomExerciseRow[];
  last: DaySheet["last"];
  uses: DaySheet["uses"];
  /** The one muscle picked on the workout page. */
  start?: Muscle | null;
  /** Sets logged today, per exercise. */
  sets: Map<string, number>;
  onPick: (ex: Exercise) => void;
  onCreated: (row: CustomExerciseRow) => void;
  onDone: () => void;
}) {
  const [picked] = useState(muscles);
  const [filter, setFilter] = useState<Filter>(first ?? (picked.length ? "picked" : "all"));
  const [q, setQ] = useState("");
  const [making, setMaking] = useState(false);
  const [muscle, setMuscle] = useState<Muscle>(first ?? picked[0] ?? "chest");
  const [bw, setBw] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const all = useMemo(() => [...EXERCISES, ...toExercises(custom)], [custom]);
  const list = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).map(flat).filter(Boolean).map(one);
    const inFilter = (e: Exercise) => filter === "all" || (filter === "picked" ? picked : [filter]).includes(e.muscle);
    const named = all.filter((e) => words.every((w) => flat(e.name).includes(w)));
    const inside = named.filter(inFilter);
    // A muscle you chose stays chosen. "Today's" was chosen for you, so it gives way when it has nothing.
    const hit = words.length && filter === "picked" && !inside.length ? named : inside;
    // The ones you do most, first.
    return hit.sort(mostUsed({ last, uses }));
  }, [all, q, filter, picked, last, uses]);
  /** How many of the list were done before: they stand on top under their own heading. */
  const used = q.trim() ? 0 : list.filter((e) => last[e.key]).length;
  const name = q.trim().replace(/\s+/g, " ");
  const canMake = name.length >= 2 && !all.some((e) => flat(e.name) === flat(name));

  const create = () =>
    start(async () => {
      const r = await addCustomExercise({ name, muscle, bodyweight: bw }).catch(() => ({ error: "No connection. Try again in a moment." }) as Awaited<ReturnType<typeof addCustomExercise>>);
      if (r.error || !r.exercise) return setErr(r.error ?? "Couldn't save that exercise. Try again.");
      onCreated(r.exercise);
      onPick({ key: customKey(r.exercise.id), name: r.exercise.name, muscle: r.exercise.muscle, kind: "isolation", bodyweight: r.exercise.bodyweight, color: PLATE[r.exercise.muscle].fill });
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
        <ul className="mx-auto w-full max-w-3xl divide-y divide-outline-variant">
          {list.map((e, i) => {
            const n = sets.get(e.key) ?? 0;
            const did = last[e.key]?.sets ?? [];
            const top = Math.max(0, ...did.map((s) => s.kg));
            const reps = Math.max(0, ...did.map((s) => s.reps));
            const head = used && i === 0 ? "Most used" : used && i === used ? "More exercises" : null;
            return (
              <li key={e.key} className="[contain-intrinsic-height:auto_72px] [content-visibility:auto]">
                {head && <h3 className={`px-4 pb-1.5 text-sm font-bold text-ink-variant sm:px-6 ${i ? "pt-6" : "pt-4"}`}>{head}</h3>}
                <button type="button" data-pick={e.key} onClick={() => onPick(e)} className="flex min-h-18 w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-hover sm:px-6">
                  <ExercisePic ex={e} className="aspect-[3/2] w-[4.125rem] !rounded-lg" />
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="leading-tight font-bold wrap-anywhere">{e.name}</span>
                    <span className="flex items-center gap-1.5 text-sm text-ink-variant">
                      <span className="size-2 rounded-full" style={{ background: PLATE[e.muscle].fill }} aria-hidden /> {muscleLabel(e.muscle)}
                    </span>
                    {e.like && <span className="text-xs text-ink-variant">Like {e.like}</span>}
                  </span>
                  {(top > 0 || reps > 0) && (
                    <span className="font-display text-xl leading-none font-bold tabular-nums">
                      <span className="sr-only">Last time </span>
                      {top ? numText(top, unit) : e.timed ? holdText(reps) : reps} {(top > 0 || !e.timed) && <span className="text-sm text-ink-variant">{top ? unit : "reps"}</span>}
                    </span>
                  )}
                  {n > 0 ? (
                    <span className="grid h-8 min-w-8 place-items-center rounded-full px-2 font-display text-lg leading-none font-bold" style={{ background: e.color, color: EXERCISE_INK }}>
                      {n}
                      <span className="sr-only"> done today</span>
                    </span>
                  ) : (
                    <ChevronRight className="size-5 shrink-0 text-ink-subtle" aria-hidden />
                  )}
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

    </>
  );
}
