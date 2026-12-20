"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { Check, Dumbbell, Minus, Moon, Plus, Repeat2, X } from "lucide-react";
import { saveDay, type DaySheet, type DoneSet, type Session } from "@/app/(fit)/fit/log/sheet-actions";
import { EXERCISES, EXERCISE_INK, e1rm, toExercises, type CustomExerciseRow, type Exercise } from "@/lib/fit-exercises";
import { alertLine, muscleAlert, say } from "@/lib/fit-mascot";
import { buildBlocks, inUnit, newRow, numText, planRows, readDraft, repeatable, rowGap, rowKg, writeDraft, type Block, type Row } from "@/lib/fit-sheet";
import { addDays, weekStart, type FitLog } from "@/lib/fit-stats";
import { ARMS, ARMS_FILL, MUSCLES, PLATE, UNIT_COOKIE, fmtWeight, fromKg, muscleLabel, parseWeight, type Muscle, type Unit } from "@/lib/fit-units";
import { Barbell } from "./barbell";
import { Dumbo } from "./dumbo";
import { ExercisePic } from "./exercise-pic";
import { ExercisePicker } from "./exercise-picker";
import type { FlowData } from "./log-flow";
import { PlateLoader } from "./plate-loader";
import { SessionBar } from "./session-bar";
import { Tri, goalDir } from "./tri";

const dDay = new Intl.DateTimeFormat("en", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
const dayName = (d: string) => dDay.format(new Date(`${d}T00:00:00Z`));
const names = (ms: Muscle[]) => ms.map(muscleLabel).join(" + ");
const keepUnit = (u: Unit) => {
  document.cookie = `${UNIT_COOKIE}=${u}; path=/; max-age=31536000; samesite=lax`;
};
const prOf = (r: Row, unit: Unit, best = 0) => best > 0 && r.done && e1rm(rowKg(r, unit), Number(r.reps)) > best;

/**
 * One day on one sheet: gym or rest, weight, muscles, then each exercise as a small table (last time, weight,
 * reps, tick). Rows arrive filled in from last time; typing in one ticks it. Only ticked sets are saved, all by
 * one button, and anything unsaved stays on this device as a draft.
 */
export function LogDay({
  day,
  data,
  saved,
  sheet,
  failed,
  onRetry,
  onEdit,
  onClose,
}: {
  day: string;
  data: FlowData;
  saved: FitLog | null;
  /** Null while it loads. */
  sheet: DaySheet | null;
  failed: boolean;
  onRetry: () => void;
  onEdit: () => void;
  onClose: () => void;
}) {
  const { logs, uid } = data;
  const [draft] = useState(() => readDraft(uid, day));
  const prev = useMemo(() => logs.filter((l) => l.day < day).sort((a, b) => b.day.localeCompare(a.day))[0] ?? null, [logs, day]);
  const startKg = saved?.kg ?? prev?.kg ?? null;

  const [unit, setUnit] = useState<Unit>(data.unit);
  const [weight, setWeight] = useState(() => (draft?.weightTouched && draft.unit === data.unit ? draft.weight : startKg ? fmtWeight(startKg, data.unit) : ""));
  const [weightTouched, setWeightTouched] = useState(Boolean(draft?.weightTouched && draft.unit === data.unit));
  const [gym, setGym] = useState<boolean | null>(draft ? draft.gym : (saved?.gym ?? null));
  const [muscles, setMuscles] = useState<Muscle[]>(draft?.muscles ?? saved?.muscles ?? []);
  const [edited, setEdited] = useState<Block[] | null>(null);
  const [removed, setRemoved] = useState<string[]>(draft?.removed ?? []);
  const [dirty, setDirty] = useState(Boolean(draft));
  const [mine, setMine] = useState<CustomExerciseRow[]>([]);
  const [picking, setPicking] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [alert, setAlert] = useState<{ text: string; tint: string } | null>(null);
  const [undo, setUndo] = useState<{ text: string; blocks: Block[]; removed: string[] } | null>(null);
  const [done, setDone] = useState<{ sets: number; prs: number; kg: number; gym: boolean; muscles: Muscle[] } | null>(null);
  const [pending, start] = useTransition();
  const body = useRef<HTMLDivElement>(null);

  // Saved sets under the draft, until something here changes them.
  const base = useMemo(() => (sheet ? inUnit(buildBlocks(sheet, draft, draft?.unit ?? data.unit), draft?.unit ?? data.unit, unit) : []), [sheet, draft, data.unit, unit]);
  const blocks = edited ?? base;
  const byKey = useMemo(() => new Map([...EXERCISES, ...toExercises([...(sheet?.custom ?? []), ...mine])].map((e) => [e.key, e])), [sheet, mine]);
  const ticked = blocks.flatMap((b) => b.rows.filter((r) => r.done).map((r) => ({ key: b.key, r })));
  const planned = blocks.reduce((n, b) => n + b.rows.length, 0);
  const onBar = ticked.map(({ key, r }) => ({ id: r.id, day, exercise_key: key, muscle: byKey.get(key)?.muscle ?? ("chest" as Muscle), set_no: 1, reps: Number(r.reps), weight_kg: rowKg(r, unit) }));

  useEffect(() => {
    if (dirty && !done) writeDraft(uid, day, { weight, weightTouched, unit, gym, muscles, blocks: sheet ? blocks : (draft?.blocks ?? null), removed });
  }, [dirty, done, uid, day, weight, weightTouched, unit, gym, muscles, blocks, removed, sheet, draft]);
  useEffect(() => {
    if (!undo) return;
    const t = setTimeout(() => setUndo(null), 7000);
    return () => clearTimeout(t);
  }, [undo]);

  const touch = () => {
    setDirty(true);
    setNote(null);
  };
  const change = (fn: (bs: Block[]) => Block[]) => {
    touch();
    setEdited((cur) => fn(cur ?? base));
  };
  const setRow = (key: string, id: string, fn: (r: Row) => Row) => change((bs) => bs.map((b) => (b.key === key ? { ...b, rows: b.rows.map((r) => (r.id === id ? fn(r) : r)) } : b)));
  /** Keeps saved sets that come off the day, so saving can delete them. */
  const takeOff = (text: string, rows: Row[], next: (bs: Block[]) => Block[]) => {
    const stored = new Set(sheet?.sets.map((s) => s.id));
    setUndo({ text, blocks, removed });
    setRemoved((x) => [...x, ...rows.filter((r) => stored.has(r.id)).map((r) => r.id)]);
    change(next);
  };

  // ---- Weight
  const parsed = parseWeight(weight, unit);
  const kg = "kg" in parsed ? parsed.kg : null;
  const delta = kg !== null && prev ? Math.round((kg - prev.kg) * 10) / 10 : null;
  const nudge = (n: number) => {
    touch();
    setWeightTouched(true);
    setWeight((Math.round(((Number(weight.replace(",", ".")) || fromKg(startKg ?? 70, unit)) + n * 0.1) * 10) / 10).toFixed(1));
  };
  const switchUnit = (u: Unit) => {
    if (u === unit) return;
    if (kg !== null) setWeight(fmtWeight(weightTouched ? kg : (startKg ?? kg), u));
    setEdited(inUnit(blocks, unit, u));
    setUnit(u);
    keepUnit(u);
  };

  // ---- Gym and muscles
  const rest = () => {
    if (ticked.length) return setNote(`Untick your ${ticked.length} set${ticked.length === 1 ? "" : "s"} first, then mark it a rest day.`);
    touch();
    setGym(false);
    setMuscles([]);
    setAlert(null);
  };
  const toggle = (group: Muscle | "arms") => {
    touch();
    const ms = group === "arms" ? ARMS : [group];
    const on = ms.every((m) => muscles.includes(m));
    setGym(true);
    setMuscles(on ? muscles.filter((m) => !ms.includes(m)) : [...muscles.filter((m) => !ms.includes(m)), ...ms]);
    const warn = on ? null : ms.map((m) => muscleAlert(logs, day, m)).find((a) => a && (a.kind === "twice" || a.kind === "thrice" || a.kind === "yesterday"));
    setAlert(warn ? { text: alertLine(warn, `${day}${group}`), tint: PLATE[warn.muscle].fill } : null);
  };

  // ---- Exercises
  const addMuscles = (ms: Muscle[]) => {
    setGym(true);
    setMuscles((cur) => [...cur, ...ms.filter((m) => !cur.includes(m))]);
  };
  const addExercise = (ex: Exercise) => {
    addMuscles([ex.muscle]);
    change((bs) => (bs.some((b) => b.key === ex.key) ? bs : [...bs, { key: ex.key, rows: planRows(sheet?.last[ex.key]?.sets, unit) }]));
  };
  const repeat = (s: Session) => {
    addMuscles(s.muscles);
    change((bs) => [...bs, ...s.exercises.filter((e) => !bs.some((b) => b.key === e.key)).map((e) => ({ key: e.key, rows: planRows(e.sets, unit) }))]);
  };
  const removeBlock = (b: Block) => takeOff(`${byKey.get(b.key)?.name ?? "Exercise"} removed`, b.rows, (bs) => bs.filter((x) => x.key !== b.key));
  const focusField = (id: string, f: "weight" | "reps") => body.current?.querySelector<HTMLInputElement>(`[data-field="${id}-${f}"]`)?.focus();
  const tick = (b: Block, r: Row) => {
    const gap = rowGap(r, unit, byKey.get(b.key)?.bodyweight);
    if (!r.done && gap) {
      setNote(gap === "reps" ? "How many reps? Then tick it." : "How heavy? Then tick it.");
      return focusField(r.id, gap);
    }
    setRow(b.key, r.id, (x) => ({ ...x, done: !x.done }));
    if (!r.done) navigator.vibrate?.(12);
  };
  const type = (b: Block, r: Row, patch: Partial<Row>) =>
    setRow(b.key, r.id, (x) => {
      const n = { ...x, ...patch };
      return { ...n, done: !rowGap(n, unit, byKey.get(b.key)?.bodyweight) };
    });
  const tickAll = (keys: string[]) =>
    change((bs) => bs.map((b) => (keys.includes(b.key) ? { ...b, rows: b.rows.map((r) => ({ ...r, done: r.done || !rowGap(r, unit, byKey.get(b.key)?.bodyweight) })) } : b)));
  const addRow = (b: Block) => {
    const p = b.rows.at(-1);
    const copy: DoneSet | null = p && !rowGap(p, unit, byKey.get(b.key)?.bodyweight) ? { reps: Number(p.reps), kg: rowKg(p, unit) } : null;
    change((bs) => bs.map((x) => (x.key === b.key ? { ...x, rows: [...x.rows, newRow(copy, unit)] } : x)));
  };
  /** Enter walks the sheet: weight, reps, next set. */
  const onEnter = (el: HTMLInputElement) => {
    const all = [...(body.current?.querySelectorAll<HTMLInputElement>("[data-field]") ?? [])];
    const next = all[all.indexOf(el) + 1];
    if (next) next.focus();
    else el.blur();
  };

  const startOver = () => {
    writeDraft(uid, day, null);
    onEdit();
  };

  // ---- Save
  const save = () => {
    if (kg === null) {
      setNote("error" in parsed ? parsed.error : null);
      return focusField("body", "weight");
    }
    const all = new Set([...muscles, ...onBar.map((s) => s.muscle)]);
    const isGym = ticked.length > 0 || gym === true;
    const list = isGym ? MUSCLES.filter((m) => all.has(m)) : [];
    const stored = sheet?.sets.map((s) => s.id) ?? [];
    const keep = new Set(ticked.map((t) => t.r.id));
    // A saved set that was unticked comes off the day too.
    const gone = [...new Set([...removed, ...blocks.flatMap((b) => b.rows.map((r) => r.id)).filter((id) => stored.includes(id) && !keep.has(id))])];
    setNote(null);
    start(async () => {
      const r = await saveDay({
        day,
        kg: saved && !weightTouched ? null : weightTouched || startKg === null ? kg : startKg,
        gym: isGym,
        muscles: list,
        sets: ticked.map(({ key, r: x }) => ({ id: x.id, exercise: key, reps: Number(x.reps), kg: rowKg(x, unit) })),
        removed: gone,
      }).catch(() => ({ error: "No connection. What you typed is kept here: try again in a moment." }));
      if ("error" in r && r.error) return setNote(r.error);
      writeDraft(uid, day, null);
      setDone({ sets: ticked.length, prs: ticked.filter((t) => prOf(t.r, unit, sheet?.bests[t.key])).length, kg, gym: isGym, muscles: list });
      navigator.vibrate?.([15, 30, 40]);
    });
  };

  if (done) return <Saved day={day} logs={logs} unit={unit} done={done} onEdit={onEdit} onClose={onClose} />;
  if (picking && sheet)
    return (
      <ExercisePicker
        unit={unit}
        muscles={muscles}
        custom={[...sheet.custom, ...mine]}
        last={sheet.last}
        added={new Set(blocks.map((b) => b.key))}
        onAdd={addExercise}
        onRemove={(key) => {
          const b = blocks.find((x) => x.key === key);
          if (b) removeBlock(b);
        }}
        onCreated={(row) => setMine((m) => [...m, row])}
        onDone={() => setPicking(false)}
      />
    );

  const again = sheet ? repeatable(sheet.sessions, muscles).filter((s) => s.exercises.some((e) => !blocks.some((b) => b.key === e.key))) : [];
  const unticked = planned - ticked.length;
  const choice = (on: boolean) => `inline-flex h-14 items-center justify-center gap-2 rounded-xl border text-lg font-bold transition-colors ${on ? "border-ink bg-primary text-primary-foreground" : "border-outline text-ink-variant hover:bg-hover hover:text-ink"}`;
  const heading = "font-display text-2xl leading-none font-bold uppercase";

  return (
    <MotionConfig reducedMotion="user">
      <div ref={body} className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain">
        {draft && (
          <p className="flex items-center justify-between gap-3 border-b border-outline-variant px-4 py-1 text-sm text-ink-variant sm:px-6" role="status">
            Not saved yet. Pick up where you left off.
            <button type="button" onClick={startOver} className="h-11 shrink-0 font-bold text-ink underline-offset-4 hover:underline">
              Start over
            </button>
          </p>
        )}

        {/* The first question, and the only one that has to be answered by hand. */}
        <section aria-label="Gym or rest" className="flex flex-col gap-3 px-4 py-4 sm:px-6">
          <h2 className={heading}>Gym or rest?</h2>
          <div role="radiogroup" aria-label="Gym or rest day" className="grid grid-cols-2 gap-2">
            <button
              type="button"
              role="radio"
              aria-checked={gym === true}
              onClick={() => {
                touch();
                setGym(true);
              }}
              className={choice(gym === true)}
            >
              <Dumbbell className="size-5" aria-hidden /> Gym
            </button>
            <button type="button" role="radio" aria-checked={gym === false} onClick={rest} className={choice(gym === false)}>
              <Moon className="size-5" aria-hidden /> Rest
            </button>
          </div>
        </section>

        {/* Weight: already filled in, so it only needs a touch when it changed. */}
        <section aria-label="Weight" className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 border-t border-outline-variant px-4 py-4 sm:px-6">
          <div className="flex flex-col gap-1">
            <h2 className={heading}>Weight</h2>
            <p className="flex items-center gap-1 text-sm text-ink-variant tabular-nums">
              {delta === null ? (
                prev ? "Check the number" : "Your first weigh-in"
              ) : delta === 0 ? (
                `Same as ${dayName(prev!.day)}`
              ) : (
                <>
                  <Tri d={delta} dir={goalDir(data.goal)} /> {Math.abs(fromKg(delta, unit)).toFixed(1)} since {dayName(prev!.day)}
                </>
              )}
            </p>
          </div>
          <div className="flex items-center gap-2 max-[359px]:w-full max-[359px]:justify-between">
            <div className="flex h-14 items-center rounded-xl border border-outline focus-within:border-ink">
              <button type="button" aria-label={`0.1 ${unit} less`} onClick={() => nudge(-1)} className="grid size-11 place-items-center rounded-full text-ink-variant hover:bg-hover hover:text-ink">
                <Minus className="size-4" aria-hidden />
              </button>
              <input
                data-field="body-weight"
                aria-label={`Body weight in ${unit}`}
                inputMode="decimal"
                enterKeyHint="next"
                value={weight}
                placeholder="0.0"
                onFocus={(e) => e.currentTarget.select()}
                onKeyDown={(e) => e.key === "Enter" && onEnter(e.currentTarget)}
                onChange={(e) => {
                  touch();
                  setWeightTouched(true);
                  setWeight(e.target.value.replace(/[^\d.,]/g, "").slice(0, 6));
                }}
                className="w-20 bg-transparent text-center font-display text-4xl leading-none font-bold tabular-nums outline-none placeholder:text-ink-subtle"
              />
              <button type="button" aria-label={`0.1 ${unit} more`} onClick={() => nudge(1)} className="grid size-11 place-items-center rounded-full text-ink-variant hover:bg-hover hover:text-ink">
                <Plus className="size-4" aria-hidden />
              </button>
            </div>
            <div role="radiogroup" aria-label="Weight unit" className="flex h-14 flex-col overflow-hidden rounded-xl border border-outline">
              {(["kg", "lb"] as const).map((u) => (
                <button key={u} type="button" role="radio" aria-checked={unit === u} onClick={() => switchUnit(u)} className={`w-11 flex-1 text-xs font-bold ${unit === u ? "bg-primary text-primary-foreground" : "text-ink-variant hover:bg-hover hover:text-ink"}`}>
                  {u}
                </button>
              ))}
            </div>
          </div>
        </section>

        {gym !== false && (
        <section aria-label="Muscles" className="flex flex-col gap-3 border-t border-outline-variant px-4 py-4 sm:px-6">
          <h2 className={heading}>Muscles</h2>
          <div role="group" aria-label="Muscles trained" className="grid grid-cols-4 gap-x-1 gap-y-2 sm:grid-cols-8">
              {MUSCLES.flatMap((m): (Muscle | "arms")[] => (m === "triceps" ? [m, "arms"] : [m])).map((m) => {
                const on = m === "arms" ? ARMS.every((a) => muscles.includes(a)) : muscles.includes(m);
                const fill = m === "arms" ? ARMS_FILL : PLATE[m].fill;
                return (
                  <button key={m} type="button" aria-pressed={on} onClick={() => toggle(m)} className="group flex flex-col items-center gap-1.5 rounded-xl py-1.5 hover:bg-hover">
                    <motion.span
                      className="relative grid size-12 place-items-center rounded-full border-[5px] transition-colors"
                      style={{ borderColor: fill, background: on ? fill : "transparent", color: EXERCISE_INK }}
                      initial={false}
                      animate={{ rotate: on ? 360 : 0, scale: on ? 1.06 : 1 }}
                      transition={{ type: "spring", stiffness: 260, damping: 20 }}
                      aria-hidden
                    >
                      {on ? <Check className="size-6" strokeWidth={3.5} /> : <span className="size-2.5 rounded-full bg-steel" />}
                    </motion.span>
                    <span className={`text-xs font-bold ${on ? "text-ink" : "text-ink-variant"}`}>{m === "arms" ? "Arms" : muscleLabel(m)}</span>
                  </button>
                );
              })}
          </div>
          {alert && (
            <p role="status" className="flex items-center gap-2 text-sm font-semibold text-ink-variant">
              <span className="size-2.5 shrink-0 rounded-full" style={{ background: alert.tint }} aria-hidden />
              {alert.text}
            </p>
          )}
        </section>
        )}

        {gym !== false && (
          <section aria-label="Sets" className="border-t border-outline-variant pt-4 pb-6">
            <div className="flex min-h-11 items-center justify-between gap-4 px-4 sm:px-6">
              <h2 className={heading}>Sets</h2>
              {unticked > 1 && (
                <button type="button" onClick={() => tickAll(blocks.map((b) => b.key))} className="inline-flex h-11 items-center gap-2 rounded-full border border-outline px-4 text-sm font-bold text-ink-variant hover:bg-hover hover:text-ink">
                  <Check className="size-4" aria-hidden /> Tick all
                </button>
              )}
            </div>

            {!sheet && !failed && <div className="mx-4 mt-3 h-24 animate-pulse rounded-2xl border border-outline-variant sm:mx-6" role="status" aria-label="Loading your sets" />}
            {failed && !sheet && (
              <div className="flex items-center justify-between gap-4 px-4 pt-2 sm:px-6">
                <p className="text-sm text-ink-variant">Your sets didn&apos;t load. Your weight can still be saved.</p>
                <button type="button" onClick={onRetry} className="h-11 shrink-0 rounded-full border border-outline px-4 text-sm font-bold hover:bg-hover">
                  Try again
                </button>
              </div>
            )}

            {again.length > 0 && !ticked.length && (
              <div className="flex flex-col gap-2 px-4 pt-3 sm:px-6">
                {again.map((s) => (
                  <button key={s.day} type="button" onClick={() => repeat(s)} data-repeat={s.day} className="flex items-center gap-3 rounded-2xl border border-outline p-3 text-left transition-colors hover:border-ink hover:bg-hover">
                    <span className="flex shrink-0 -space-x-4" aria-hidden>
                      {s.exercises.slice(0, 3).map((e) => (
                        <ExercisePic key={e.key} ex={byKey.get(e.key)!} round className="size-11 ring-2 ring-background" />
                      ))}
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col gap-1">
                      <span className="font-display text-xl leading-none font-bold">Repeat {names(s.muscles)}</span>
                      <span className="text-sm text-ink-variant tabular-nums">
                        {dayName(s.day)} · {s.exercises.length} exercise{s.exercises.length === 1 ? "" : "s"}, {s.exercises.reduce((n, e) => n + e.sets.length, 0)} sets
                      </span>
                    </span>
                    <Repeat2 className="size-5 shrink-0" aria-hidden />
                  </button>
                ))}
              </div>
            )}

            <ol className="flex flex-col divide-y divide-outline-variant">
              <AnimatePresence initial={false}>
                {blocks.map((b) => (
                  <ExerciseBlock
                    key={b.key}
                    block={b}
                    ex={byKey.get(b.key)}
                    unit={unit}
                    last={sheet?.last[b.key]}
                    best={sheet?.bests[b.key]}
                    onTick={(r) => tick(b, r)}
                    onType={(r, patch) => type(b, r, patch)}
                    onEnter={onEnter}
                    onTickAll={() => tickAll([b.key])}
                    onAddRow={() => addRow(b)}
                    onRemoveRow={(r) => (b.rows.length === 1 ? removeBlock(b) : takeOff("Set removed", [r], (bs) => bs.map((x) => (x.key === b.key ? { ...x, rows: x.rows.filter((y) => y.id !== r.id) } : x))))}
                    onRemove={() => removeBlock(b)}
                  />
                ))}
              </AnimatePresence>
            </ol>
            <div className="px-4 pt-3 sm:px-6">
              <button
                type="button"
                disabled={!sheet}
                onClick={() => setPicking(true)}
                className="inline-flex h-14 w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-outline font-bold transition-colors hover:border-ink hover:bg-hover disabled:opacity-40"
              >
                <Plus className="size-5" aria-hidden /> Add exercise
              </button>
            </div>
          </section>
        )}
      </div>

      {/* Always in reach: the bar filling up, anything to fix, and the one save. */}
      <div className="flex shrink-0 flex-col gap-2 border-t border-outline-variant bg-background px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6">
        {undo && (
          <p role="status" className="flex items-center justify-between gap-3 text-sm">
            {undo.text}
            <button
              type="button"
              onClick={() => {
                setEdited(undo.blocks);
                setRemoved(undo.removed);
                setUndo(null);
              }}
              className="h-11 px-2 font-bold underline-offset-4 hover:underline"
            >
              Undo
            </button>
          </p>
        )}
        {ticked.length > 0 && (
          <div className="[@media(max-height:600px)]:hidden">
            <SessionBar sets={onBar} byKey={byKey} unit={unit} compact />
          </div>
        )}
        {note && (
          <p role="alert" className="text-sm font-semibold">
            {note}
          </p>
        )}
        <button type="button" disabled={pending} aria-busy={pending} onClick={save} className="inline-flex h-14 w-full items-center justify-center gap-2 rounded-full bg-primary text-lg font-bold text-primary-foreground transition-colors hover:bg-primary-hover disabled:opacity-60">
          {pending ? (
            <>
              <PlateLoader size="sm" /> Saving…
            </>
          ) : ticked.length ? (
            `Save ${ticked.length} set${ticked.length === 1 ? "" : "s"}`
          ) : gym ? (
            "Save gym day"
          ) : gym === false ? (
            "Save rest day"
          ) : (
            "Save weight"
          )}
        </button>
        {ticked.length > 0 && unticked > 0 && <p className="text-center text-xs text-ink-variant">{unticked} not ticked won&apos;t be saved</p>}
      </div>
    </MotionConfig>
  );
}

function ExerciseBlock({
  block,
  ex,
  unit,
  last,
  best,
  onTick,
  onType,
  onEnter,
  onTickAll,
  onAddRow,
  onRemoveRow,
  onRemove,
}: {
  block: Block;
  ex?: Exercise;
  unit: Unit;
  last?: { day: string; sets: DoneSet[] };
  best?: number;
  onTick: (r: Row) => void;
  onType: (r: Row, patch: Partial<Row>) => void;
  onEnter: (el: HTMLInputElement) => void;
  onTickAll: () => void;
  onAddRow: () => void;
  onRemoveRow: (r: Row) => void;
  onRemove: () => void;
}) {
  const name = ex?.name ?? "Deleted exercise";
  const color = ex?.color ?? "var(--steel)";
  const bw = ex?.bodyweight;
  const grid = "grid grid-cols-[3.75rem_minmax(0,1fr)_minmax(0,1fr)_2.75rem_2rem] items-center gap-2 max-[359px]:grid-cols-[3rem_minmax(0,1fr)_minmax(0,1fr)_2.75rem_1.75rem] max-[359px]:gap-1.5";
  const field = "h-11 w-full min-w-0 rounded-lg border text-center font-display text-2xl leading-none font-bold tabular-nums outline-none placeholder:text-ink-subtle focus:border-ink";
  const open = block.rows.filter((r) => !r.done).length;
  return (
    <motion.li layout="position" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }} data-exercise={block.key} className="flex flex-col gap-2 px-4 py-4 sm:px-6">
      <div className="flex items-center gap-3">
        {ex && (
          <span className="shrink-0 rounded-[0.6rem] p-[2px]" style={{ background: color }} aria-hidden>
            <ExercisePic ex={ex} className="aspect-[3/2] w-14 !rounded-lg" />
          </span>
        )}
        <h3 className="min-w-0 flex-1 leading-tight font-bold wrap-anywhere">{name}</h3>
        {open > 1 && (
          <button type="button" aria-label={`Tick every set of ${name}`} onClick={onTickAll} className="h-11 shrink-0 rounded-full px-3 text-sm font-bold text-ink-variant hover:bg-hover hover:text-ink">
            Tick {open}
          </button>
        )}
        <button type="button" aria-label={`Remove ${name}`} onClick={onRemove} className="grid size-11 shrink-0 place-items-center rounded-full text-ink-variant hover:bg-hover hover:text-ink">
          <X className="size-4" aria-hidden />
        </button>
      </div>
      <div className={`${grid} text-center text-xs font-bold text-ink-variant`} aria-hidden>
        <span className="text-left">Last</span>
        <span>{bw ? `+ ${unit}` : unit}</span>
        <span>Reps</span>
        <span>Done</span>
        <span />
      </div>
      <ol className="flex flex-col gap-1.5">
        {block.rows.map((r, i) => {
          const was = last?.sets[i];
          const pr = prOf(r, unit, best);
          const fieldLook = r.done ? "border-outline bg-transparent text-ink" : "border-outline-variant bg-transparent text-ink-variant";
          return (
            <li key={r.id} data-row={i + 1} className={grid}>
              <span className="text-left text-sm text-ink-variant tabular-nums">
                {pr ? (
                  <span className="rounded-full px-2 py-0.5 text-xs font-bold" style={{ background: color, color: EXERCISE_INK }}>
                    PR
                  </span>
                ) : was ? (
                  <span title={`Last time, ${dayName(last!.day)}`}>
                    {was.kg ? numText(was.kg, unit) : "BW"}×{was.reps}
                  </span>
                ) : (
                  "new"
                )}
              </span>
              <input
                data-field={`${r.id}-weight`}
                aria-label={`${name}, set ${i + 1}: ${bw ? "added weight" : "weight"} in ${unit}`}
                inputMode="decimal"
                enterKeyHint="next"
                autoComplete="off"
                value={r.weight}
                placeholder={bw ? "BW" : "–"}
                onFocus={(e) => e.currentTarget.select()}
                onKeyDown={(e) => e.key === "Enter" && onEnter(e.currentTarget)}
                onChange={(e) => onType(r, { weight: e.target.value.replace(/[^\d.,]/g, "").slice(0, 6), kg: undefined })}
                className={`${field} ${fieldLook}`}
              />
              <input
                data-field={`${r.id}-reps`}
                aria-label={`${name}, set ${i + 1}: reps`}
                inputMode="numeric"
                enterKeyHint="next"
                autoComplete="off"
                value={r.reps}
                placeholder="–"
                onFocus={(e) => e.currentTarget.select()}
                onKeyDown={(e) => e.key === "Enter" && onEnter(e.currentTarget)}
                onChange={(e) => onType(r, { reps: e.target.value.replace(/\D/g, "").slice(0, 3) })}
                className={`${field} ${fieldLook}`}
              />
              <button
                type="button"
                role="checkbox"
                aria-checked={r.done}
                aria-label={`${name}, set ${i + 1} done`}
                onClick={() => onTick(r)}
                className={`grid size-11 place-items-center rounded-full border-2 transition-[background-color,border-color,scale] active:scale-90 motion-reduce:active:scale-100 ${r.done ? "" : "border-outline text-ink-subtle hover:border-ink hover:text-ink"}`}
                style={r.done ? { background: color, borderColor: color, color: EXERCISE_INK } : undefined}
              >
                <Check className="size-5" strokeWidth={3.25} aria-hidden />
              </button>
              <button type="button" aria-label={`${name}: remove set ${i + 1}`} onClick={() => onRemoveRow(r)} className="relative grid h-11 w-full place-items-center rounded-full text-ink-subtle hover:bg-hover hover:text-ink">
                <X className="size-4" aria-hidden />
              </button>
            </li>
          );
        })}
      </ol>
      {block.rows.length < 30 && (
        <button type="button" aria-label={`Add a set of ${name}`} onClick={onAddRow} className="inline-flex h-11 w-fit items-center gap-2 rounded-full px-3 text-sm font-bold text-ink-variant hover:bg-hover hover:text-ink">
          <Plus className="size-4" aria-hidden /> Add set
        </button>
      )}
    </motion.li>
  );
}

/** The one moment for Dumbo: the week's bar with this day on it. */
function Saved({ day, logs, unit, done, onEdit, onClose }: { day: string; logs: FitLog[]; unit: Unit; done: { sets: number; prs: number; kg: number; gym: boolean; muscles: Muscle[] }; onEdit: () => void; onClose: () => void }) {
  const week = Array.from({ length: 7 }, (_, i) => addDays(weekStart(day), i)).flatMap((d) => {
    if (d === day) return done.gym ? [{ day: d, muscles: done.muscles, kg: done.kg }] : [];
    const l = logs.find((x) => x.day === d);
    return l?.gym ? [{ day: d, muscles: l.muscles, kg: l.kg }] : [];
  });
  const stats = [
    [unit, fmtWeight(done.kg, unit)],
    ...(done.sets ? [["Sets", String(done.sets)]] : []),
    ...(done.prs ? [[done.prs === 1 ? "PR" : "PRs", String(done.prs)]] : []),
  ];
  return (
    <>
      <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-6 overflow-y-auto px-6 py-6 text-center">
        <Dumbo mood={done.prs ? "flex" : done.gym ? "proud" : "sleepy"} tint={done.muscles.length ? PLATE[done.muscles[0]].fill : "var(--steel)"} size={190} />
        <div className="flex flex-col gap-2">
          <h2 className="font-display text-4xl leading-none font-bold uppercase">{done.gym ? "Bar loaded" : "Logged"}</h2>
          <p role="status" className="text-ink-variant">{done.gym ? say("saved", day) : say("rest", day)}</p>
        </div>
        <dl className="flex gap-8">
          {stats.map(([l, v]) => (
            <div key={l} className="flex flex-col-reverse items-center gap-1">
              <dt className="text-sm font-semibold text-ink-variant">{l}</dt>
              <dd className="font-display text-5xl leading-none font-bold tabular-nums">{v}</dd>
            </div>
          ))}
        </dl>
        {week.length > 0 && (
          <div className="w-full max-w-md" role="img" aria-label={`${week.length} gym day${week.length === 1 ? "" : "s"} that week`}>
            <Barbell days={week} unit={unit} size="sm" />
          </div>
        )}
      </div>
      <div className="flex shrink-0 gap-2 border-t border-outline-variant px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6">
        <button type="button" onClick={onEdit} className="h-14 flex-1 rounded-full border border-outline font-bold text-ink-variant hover:bg-hover hover:text-ink">
          Change something
        </button>
        <button type="button" autoFocus onClick={onClose} className="h-14 flex-1 rounded-full bg-primary text-lg font-bold text-primary-foreground hover:bg-primary-hover">
          Done
        </button>
      </div>
    </>
  );
}
