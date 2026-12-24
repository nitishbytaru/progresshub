"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { ArrowLeft, Check, CloudOff, CornerDownRight, Plus, Repeat2, Save, Smartphone, TrendingDown, X } from "lucide-react";
import { saveDay } from "@/app/(fit)/fit/log/sheet-actions";
import { EXERCISES, EXERCISE_INK, toExercises, type CustomExerciseRow, type Exercise } from "@/lib/fit-exercises";
import { VERDICT_MOOD, alertLine, muscleAlert, say, weightVerdict, type FlowGoal, type Mood } from "@/lib/fit-mascot";
import { buildBlocks, bySet, inUnit, lighter, newRow, nextFrom, numText, planRows, readDraft, repeatable, rowGap, rowKg, scoreOf, setRows, withoutRow, writeDraft, type Block, type DaySheet, type DoneSet, type Row, type Session } from "@/lib/fit-sheet";
import { addDays, weekStart, type FitLog } from "@/lib/fit-stats";
import { MUSCLES, PLATE, UNIT_COOKIE, fmtWeight, fromKg, muscleLabel, parseWeight, unitRange, withArmParts, type Muscle, type Unit } from "@/lib/fit-units";
import { Barbell } from "./barbell";
import { Dumbo } from "./dumbo";
import { ExercisePic } from "./exercise-pic";
import { ExercisePicker } from "./exercise-picker";
import type { FlowData } from "./log-flow";
import { GymStep } from "./gym-step";
import { LastTime } from "./last-time";
import { LoadBar, type Plate } from "./load-bar";
import { ChalkBurst, DumboSays, ScaleStep, StepBar, StepSlide } from "./log-steps";
import { SessionBar } from "./session-bar";
import { Tally } from "./tally";
import { goalDir } from "./tri";

const dDay = new Intl.DateTimeFormat("en", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
const dayName = (d: string) => dDay.format(new Date(`${d}T00:00:00Z`));
const setsIn = (s: Session) => s.exercises.reduce((n, e) => n + bySet(e.sets).length, 0);
const names = (ms: Muscle[]) => ms.map(muscleLabel).join(" + ");
const keepUnit = (u: Unit) => {
  document.cookie = `${UNIT_COOKIE}=${u}; path=/; max-age=31536000; samesite=lax`;
};
const keepGoal = (g: FlowGoal) => {
  document.cookie = `fit_goal=${g}; path=/; max-age=31536000; samesite=lax`;
};
const STEPS = ["Gym", "Weight", "Muscles", "Sets"];
const [GYM, WEIGHT, PLATES, SETS] = [0, 1, 2, 3];
const prOf = (r: Row, unit: Unit, best = 0, timed = false) => best > 0 && r.done && scoreOf(rowKg(r, unit), Number(r.reps), timed) > best;
const idsOf = (r: Row) => r.ids ?? [r.id];
const asSet = (rows: Row[], unit: Unit): DoneSet[] => rows.map((r) => ({ reps: Number(r.reps), kg: rowKg(r, unit) }));

/**
 * The sets still to do, after one was changed: each starts from the same set last time, or from the weight in use now once
 * that differs (`nextFrom`). Sets already ticked, typed in or saved keep what they say.
 */
function carryOn(rows: Row[], last: DoneSet[] | undefined, unit: Unit, saved: ReadonlySet<string>, bodyweight?: boolean, timed?: boolean): Row[] {
  const before = bySet(last ?? []);
  const today: DoneSet[][] = [];
  return bySet(rows).flatMap((set, i) => {
    const [first, ...drops] = set;
    let out = set;
    if (i && today.length === i && first.kg !== undefined && !set.some((r) => r.done || saved.has(r.id))) {
      const from = nextFrom(today, before);
      if (from && from.kg !== first.kg) out = [{ ...first, kg: from.kg, weight: from.kg || !bodyweight ? numText(from.kg, unit) : "" }, ...drops];
    }
    if (!rowGap(out[0], unit, bodyweight, timed)) today.push(asSet(out, unit));
    return out;
  });
}

/**
 * One day in four steps, with Dumbo reacting to each answer: gym or rest, the scale, muscles, then each exercise
 * as a small table (last time, weight, reps, tick). Any step can be tapped at any time. Rows arrive filled in from last time; typing in one ticks it. Only ticked sets are saved, all by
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
  const [weight, setWeight] = useState(() => (draft?.weightTouched && draft.unit === data.unit ? draft.weight : fmtWeight(startKg ?? 70, data.unit)));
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
  // A saved gym day opens on its sets: the rest is answered already.
  const [step, setStep] = useState(saved?.gym && !draft ? SETS : GYM);
  const [dir, setDir] = useState(1);
  const [revealed, setRevealed] = useState(false);
  // Outlives the reveal: the weight stays "done" until it is changed.
  const [weighed, setWeighed] = useState(Boolean(draft ? draft.weighed : saved));
  const [goal, setGoal] = useState(data.goal);
  const [mood, setMood] = useState<Mood>("idle");
  const [tint, setTint] = useState("var(--steel)");
  const [speech, setSpeech] = useState(() => (saved?.gym && !draft ? say("sets", day) : say("gymAsk", day)));
  const moveOn = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => void (moveOn.current && clearTimeout(moveOn.current)), []);

  // Saved sets under the draft, until something here changes them.
  const base = useMemo(() => (sheet ? inUnit(buildBlocks(sheet, draft, draft?.unit ?? data.unit), draft?.unit ?? data.unit, unit) : []), [sheet, draft, data.unit, unit]);
  const blocks = edited ?? base;
  const byKey = useMemo(() => new Map([...EXERCISES, ...toExercises([...(sheet?.custom ?? []), ...mine])].map((e) => [e.key, e])), [sheet, mine]);
  const ticked = blocks.flatMap((b) => b.rows.filter((r) => r.done).map((r) => ({ key: b.key, r })));
  const planned = blocks.reduce((n, b) => n + b.rows.length, 0);
  const onBar = ticked.map(({ key, r }) => ({
    id: r.id,
    day,
    exercise_key: key,
    muscle: byKey.get(key)?.muscle ?? ("chest" as Muscle),
    set_no: 1,
    reps: Number(r.reps),
    weight_kg: rowKg(r, unit),
  }));

  useEffect(() => {
    if (dirty && !done) writeDraft(uid, day, { weight, weighed, weightTouched, unit, gym, muscles, blocks: sheet ? blocks : draft?.blocks ? inUnit(draft.blocks, draft.unit, unit) : null, removed, sent: sheet ? sheet.sets.map((s) => s.id) : draft?.sent });
  }, [dirty, done, uid, day, weight, weighed, weightTouched, unit, gym, muscles, blocks, removed, sheet, draft]);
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
  const stored = useMemo(() => new Set(sheet?.sets.map((s) => s.id)), [sheet]);
  const setRow = (key: string, id: string, fn: (r: Row) => Row) =>
    change((bs) => bs.map((b) => (b.key === key ? { ...b, rows: b.rows.map((r) => (r.id === id ? fn(r) : r)) } : b)));
  /** Keeps saved sets that come off the day, so saving can delete them. */
  const takeOff = (text: string, rows: Row[], next: (bs: Block[]) => Block[]) => {
    setUndo({ text, blocks, removed });
    setRemoved((x) => [...x, ...rows.flatMap(idsOf).filter((id) => stored.has(id))]);
    change(next);
  };

  // ---- Weight
  const parsed = parseWeight(weight, unit);
  const kg = "kg" in parsed ? parsed.kg : null;
  const delta = kg !== null && prev ? Math.round((kg - prev.kg) * 10) / 10 : null;
  const verdict = weightVerdict(delta, goal ?? "maintain");
  const typeWeight = (t: string) => {
    touch();
    setRevealed(false);
    setWeighed(false);
    setWeightTouched(true);
    setWeight(t);
  };
  const turnDial = (v: number) => {
    typeWeight(v.toFixed(1));
    const was = prev ? fromKg(prev.kg, unit) : v;
    react(Math.abs(v - was) < 0.05 ? "idle" : v > was ? "thinking" : "curious");
  };
  const weighIn = () => {
    if (kg === null) {
      setNote("error" in parsed ? parsed.error : null);
      return focusField("body", "weight");
    }
    setNote(null);
    touch();
    setRevealed(true);
    setWeighed(true);
    const key = verdict === "toward" ? (goal === "lose" ? "towardLose" : goal === "gain" ? "towardGain" : "towardMaintain") : verdict;
    const big = verdict === "toward" && delta !== null && Math.abs(delta) >= 0.5;
    react(big ? "flex" : VERDICT_MOOD[verdict], say(key, `${day}${kg}`, { d: delta === null ? "" : `${Math.abs(fromKg(delta, unit)).toFixed(1)} ${unit}` }));
    if (verdict === "toward") navigator.vibrate?.(12);
  };
  const switchUnit = (u: Unit) => {
    if (u === unit) return;
    if (kg !== null) setWeight(fmtWeight(weightTouched ? kg : (startKg ?? kg), u));
    // Until the sheet is here there is nothing to convert, and an empty list would hide the draft's sets.
    if (sheet) setEdited(inUnit(blocks, unit, u));
    setUnit(u);
    keepUnit(u);
  };

  // ---- Steps and Dumbo
  // How much of each step is really filled in; sets count up as they are ticked.
  const fills = [gym === null ? 0 : 1, weighed ? 1 : weightTouched ? 0.5 : 0, muscles.length ? 1 : 0, planned ? ticked.length / planned : 0];
  const steps = STEPS.map((name, i) => ({ name, fill: fills[i] })).slice(0, gym === false ? 2 : 4);
  function react(m: Mood, text?: string, colour?: string) {
    setMood(m);
    if (text) setSpeech(text);
    if (colour) setTint(colour);
  }
  const go = (to: number, quiet = false) => {
    if (moveOn.current) clearTimeout(moveOn.current);
    setDir(to >= step ? 1 : -1);
    setStep(to);
    setNote(null);
    // "quiet" keeps the reaction to the last answer on screen.
    if (quiet) return;
    const date = day === data.today ? "Today" : dayName(day);
    if (to === GYM) react("curious", say("gymAsk", day));
    if (to === WEIGHT) react("curious", saved ? say("dateExisting", day, { date, kg: `${fmtWeight(saved.kg, unit)} ${unit}` }) : say("weighIn", day));
    if (to === PLATES) react("curious", say("muscles", day));
    if (to === SETS) react(ticked.length ? "proud" : "curious", say(blocks.length ? "sets" : "setsNew", day));
  };
  const pickGym = (g: boolean) => {
    if (!g && ticked.length) return rest();
    if (g) {
      touch();
      setGym(true);
      react("flex", say("gymYes", day, { n: data.gymBefore + logs.filter((l) => l.gym && l.day < day).length + 1 }));
    } else {
      rest();
      react("sleepy", say("rest", day), "var(--steel)");
    }
    if (moveOn.current) clearTimeout(moveOn.current);
    moveOn.current = setTimeout(() => go(WEIGHT, true), 550);
  };

  // ---- Gym and muscles
  const rest = () => {
    if (ticked.length) return setNote(`Untick your ${ticked.length} set${ticked.length === 1 ? "" : "s"} first, then mark it a rest day.`);
    touch();
    setGym(false);
    setMuscles([]);
    setAlert(null);
  };
  const toggle = (m: Muscle) => {
    touch();
    const on = muscles.includes(m);
    setGym(true);
    setMuscles(on ? muscles.filter((x) => x !== m) : [...muscles, m]);
    const fill = PLATE[m].fill;
    const found = on ? null : muscleAlert(logs, day, m);
    const warn = found && (found.kind === "twice" || found.kind === "thrice" || found.kind === "yesterday") ? found : null;
    if (on) react("curious", undefined, "var(--steel)");
    else if (warn) react("sore", say("ouch", `${day}${m}`), fill);
    else if (found) react(found.mood, alertLine(found, `${day}${m}`), fill);
    else react("flex", say(`pick_${m}` as const, `${day}${m}`), fill);
    setAlert(warn ? { text: alertLine(warn, `${day}${m}`), tint: PLATE[warn.muscle].fill } : null);
  };

  // ---- Exercises
  const addMuscles = (ms: Muscle[]) => {
    setGym(true);
    setMuscles((cur) => [...cur, ...ms.filter((m) => !cur.includes(m))]);
  };
  const addExercise = (ex: Exercise) => {
    addMuscles([ex.muscle]);
    change((bs) => (bs.some((b) => b.key === ex.key) ? bs : [...bs, { key: ex.key, rows: planRows(sheet?.last[ex.key]?.sets, unit, ex.bodyweight) }]));
  };
  const repeat = (s: Session) => {
    addMuscles(s.muscles);
    change((bs) => [...bs, ...s.exercises.filter((e) => !bs.some((b) => b.key === e.key)).map((e) => ({ key: e.key, rows: planRows(e.sets, unit, byKey.get(e.key)?.bodyweight) }))]);
    go(SETS, true);
    react("happy", say("sets", day));
  };
  const removeBlock = (b: Block) => takeOff(`${byKey.get(b.key)?.name ?? "Exercise"} removed`, b.rows, (bs) => bs.filter((x) => x.key !== b.key));
  const focusField = (id: string, f: "weight" | "reps") => body.current?.querySelector<HTMLInputElement>(`[data-field="${id}-${f}"]`)?.focus();
  const tick = (b: Block, r: Row) => {
    const gap = rowGap(r, unit, byKey.get(b.key)?.bodyweight, byKey.get(b.key)?.timed);
    if (!r.done && gap) {
      setNote(gap === "reps" ? "How many reps? Then tick it." : "How heavy? Then tick it.");
      return focusField(r.id, gap);
    }
    setRow(b.key, r.id, (x) => ({ ...x, done: !x.done }));
    if (r.done) return;
    navigator.vibrate?.(12);
    const pr = prOf({ ...r, done: true }, unit, sheet?.bests[b.key], byKey.get(b.key)?.timed);
    react(pr ? "shocked" : "flex", say(pr ? "pr" : ticked.length + 1 === planned ? "allDone" : "setDone", `${r.id}${ticked.length}`), byKey.get(b.key)?.color);
  };
  const type = (b: Block, r: Row, patch: Partial<Row>) => {
    const { bodyweight, timed } = byKey.get(b.key) ?? {};
    const typed = (x: Row) => {
      const n = { ...x, ...patch };
      return { ...n, done: !rowGap(n, unit, bodyweight, timed) };
    };
    change((bs) => bs.map((x) => (x.key === b.key ? { ...x, rows: carryOn(x.rows.map((y) => (y.id === r.id ? typed(y) : y)), sheet?.last[b.key]?.sets, unit, stored, bodyweight, timed) } : x)));
  };
  const tickAll = (keys: string[]) => {
    react("flex", say("allDone", day));
    change((bs) => bs.map((b) => (keys.includes(b.key) ? { ...b, rows: b.rows.map((r) => ({ ...r, done: r.done || !rowGap(r, unit, byKey.get(b.key)?.bodyweight, byKey.get(b.key)?.timed) })) } : b)));
  };
  const append = (b: Block, row: Row) => change((bs) => bs.map((x) => (x.key === b.key ? { ...x, rows: [...x.rows, row] } : x)));
  /** One more set: from the same set last time, or from the weight in use now. */
  const addRow = (b: Block) => {
    const { bodyweight, timed } = byKey.get(b.key) ?? {};
    const today = bySet(b.rows).filter((set) => !rowGap(set[0], unit, bodyweight, timed)).map((set) => asSet(set, unit));
    const from = nextFrom(today, bySet(sheet?.last[b.key]?.sets ?? []));
    const reps = from?.reps ?? today.at(-1)?.[0].reps;
    append(b, newRow(from && reps ? { kg: from.kg, reps } : null, unit, false, undefined, bodyweight));
  };
  /** The same set carried on lighter: the weight this set dropped to last time, else a lighter one used today, else about a quarter off. */
  const addDrop = (b: Block) => {
    const heavy = rowKg(b.rows[b.rows.length - 1], unit);
    const was = bySet(sheet?.last[b.key]?.sets ?? [])[bySet(b.rows).length - 1]?.find((p) => p.drop && p.kg < heavy);
    const kg = was?.kg ?? Math.max(0, ...b.rows.map((r) => rowKg(r, unit)).filter((k) => k < heavy));
    append(b, { ...newRow(null, unit), ...(kg ? { weight: numText(kg, unit), kg } : { weight: String(lighter(fromKg(heavy, unit), unit)) }), reps: was ? String(was.reps) : "", drop: true });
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
      go(WEIGHT);
      return setNote("error" in parsed ? parsed.error : null);
    }
    const all = new Set([...muscles, ...onBar.map((s) => s.muscle)]);
    const isGym = ticked.length > 0 || gym === true;
    const list = isGym ? MUSCLES.filter((m) => all.has(m)) : [];
    const keep = new Set(ticked.flatMap((t) => setRows({ id: t.r.id, ids: t.r.ids, reps: Number(t.r.reps) }, Boolean(byKey.get(t.key)?.timed)).map((x) => x.id)));
    // A saved set that was unticked comes off the day too.
    const gone = [...new Set([...removed, ...blocks.flatMap((b) => b.rows.flatMap(idsOf)).filter((id) => stored.has(id) && !keep.has(id))])];
    setNote(null);
    react("thinking", say("saving", day));
    start(async () => {
      const r = await saveDay({
        day,
        kg: saved && !weightTouched ? null : weightTouched || startKg === null ? kg : startKg,
        gym: isGym,
        muscles: list,
        sets: ticked.map(({ key, r: x }) => ({ id: x.id, ids: x.ids, drop: x.drop, exercise: key, reps: Number(x.reps), kg: rowKg(x, unit) })),
        removed: gone,
        had: [...stored],
      }).catch(() => ({ error: "No connection. What you typed is kept here: try again in a moment." }));
      if ("error" in r && r.error) {
        react("sad", say("error", day));
        return setNote(r.error);
      }
      writeDraft(uid, day, null);
      setDone({ sets: ticked.length - (("gone" in r && r.gone) || 0), prs: ticked.filter((t) => prOf(t.r, unit, sheet?.bests[t.key], byKey.get(t.key)?.timed)).length, kg, gym: isGym, muscles: list });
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
        uses={sheet.uses}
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

  const again = sheet ? repeatable(sheet.sessions, withArmParts(muscles)).filter((s) => s.exercises.some((e) => !blocks.some((b) => b.key === e.key))) : [];
  const unticked = planned - ticked.length;
  const back: Plate | undefined = step > GYM ? { Icon: ArrowLeft, label: "Back", short: "Back", onPress: () => go(step - 1), disabled: pending } : undefined;
  const add: Plate = { Icon: Plus, label: "Add exercise", short: "Add", onPress: () => setPicking(true), disabled: !sheet || pending };
  const main: { label: string; onPress: () => void; quiet?: boolean; right?: Plate } =
    step === GYM
      ? { label: "Next", onPress: () => go(WEIGHT) }
      : step === WEIGHT && !revealed
        ? { label: "Weigh in", onPress: weighIn }
        : step === WEIGHT && gym !== false
          ? { label: gym === null ? "Next" : "Next: muscles", onPress: () => go(gym === null ? GYM : PLATES) }
          : step === PLATES
            ? { label: muscles.length ? "Next: sets" : "Skip muscles", onPress: () => go(SETS) }
            : step === SETS && !blocks.length && sheet
              ? { label: "Add exercise", onPress: add.onPress, right: { Icon: Save, label: "Save without sets", short: "Save", onPress: save, disabled: pending } }
              : step === SETS
                ? { label: ticked.length ? `Save ${ticked.length} set${ticked.length === 1 ? "" : "s"}` : "Save without sets", onPress: save, quiet: !ticked.length, right: add }
                : { label: "Save rest day", onPress: save };
  const repeats = again.length > 0 && !blocks.length && (
    <div className="flex flex-col gap-2 px-4 pt-3 sm:px-6">
      {again.map((s) => (
        <button
          key={s.day}
          type="button"
          onClick={() => repeat(s)}
          data-repeat={s.day}
          className="flex items-center gap-3 rounded-2xl border border-outline p-3 text-left transition-colors hover:border-ink hover:bg-hover"
        >
          <span className="flex shrink-0 -space-x-4" aria-hidden>
            {s.exercises.slice(0, 3).map((e) => (
              <ExercisePic key={e.key} ex={byKey.get(e.key)!} round className="size-11 ring-2 ring-background" />
            ))}
          </span>
          <span className="flex min-w-0 flex-1 flex-col gap-1">
            <span className="font-display text-xl leading-none font-bold">Repeat {names(s.muscles)}</span>
            <span className="flex flex-wrap items-center gap-x-3 text-sm text-ink-variant tabular-nums">
              {dayName(s.day)}
              <span className="sr-only">
                {s.exercises.length} exercise{s.exercises.length === 1 ? "" : "s"}, {setsIn(s)} sets
              </span>
              <Tally strokes={Array.from({ length: setsIn(s) }, () => ({ full: 1 }))} height={18} />
            </span>
          </span>
          <Repeat2 className="size-5 shrink-0" aria-hidden />
        </button>
      ))}
    </div>
  );
  const heading = "font-display text-2xl leading-none font-bold uppercase";

  return (
    <MotionConfig reducedMotion="user">
      <StepBar steps={steps} at={step} onGo={(i) => go(i)} />
      {/* A sideways phone has no room for him: the step comes first. */}
      <div className="shrink-0 [@media(max-height:480px)]:hidden">
        <DumboSays mood={mood} tint={tint} text={speech} small={step === SETS || step === GYM} />
      </div>
      <div ref={body} className="flex min-h-0 flex-1 flex-col overflow-x-hidden overflow-y-auto overscroll-contain">
        {draft && (
          <p className="flex items-center justify-between gap-3 border-b border-outline-variant px-4 py-1 text-sm text-ink-variant sm:px-6" role="status">
            <span className="inline-flex items-center gap-2">
              <Smartphone className="size-4 shrink-0" aria-hidden /> Not saved yet<span className="sr-only">. Pick up where you left off.</span>
            </span>
            <button type="button" onClick={startOver} className="h-11 shrink-0 font-bold text-ink underline-offset-4 hover:underline">
              Start over
            </button>
          </p>
        )}

        <StepSlide key={step} id={step} dir={dir}>
          {step === GYM && (
            <div className="flex flex-1 flex-col px-4 sm:px-6">
              <h2 className="sr-only">Gym or rest?</h2>
              <GymStep gym={gym} gymDay={data.gymBefore + logs.filter((l) => l.gym && l.day < day).length + 1} week={logs.filter((l) => l.gym && l.day < day && l.day >= weekStart(day)).map((l) => l.muscles).reverse()} onPick={pickGym} />
            </div>
          )}
          {step === WEIGHT && (
            <div className="flex flex-col gap-4 px-4 sm:px-6">
              <h2 className={heading}>Step on the scale</h2>
              <ScaleStep
                text={weight}
                value={Math.round(fromKg(kg ?? startKg ?? 70, unit) * 10) / 10}
                unit={unit}
                {...unitRange(unit)}
                from={prev ? Math.round(fromKg(prev.kg, unit) * 10) / 10 : null}
                revealed={revealed}
                verdict={verdict}
                delta={delta === null ? null : fromKg(delta, unit)}
                since={prev ? dayName(prev.day) : null}
                dir={goalDir(goal)}
                onText={typeWeight}
                onValue={turnDial}
                onUnit={switchUnit}
                onEnter={weighIn}
              />
              {data.goal === null && (
                <div role="radiogroup" aria-label="Your goal" className="grid grid-cols-3 gap-2">
                  {(
                    [
                      ["lose", "Cut"],
                      ["maintain", "Maintain"],
                      ["gain", "Bulk"],
                    ] as const
                  ).map(([g, l]) => (
                    <button
                      key={g}
                      type="button"
                      role="radio"
                      aria-checked={goal === g}
                      onClick={() => {
                        setGoal(g);
                        keepGoal(g);
                        setRevealed(false);
                      }}
                      className={`h-11 rounded-full border text-sm font-bold ${goal === g ? "border-ink bg-primary text-primary-foreground" : "border-outline text-ink-variant hover:bg-hover hover:text-ink"}`}
                    >
                      {l}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
          {step === PLATES && (
            <>
              <div className="flex flex-col gap-3 px-4 sm:px-6">
                <h2 className={heading}>What did you train?</h2>
                <div role="group" aria-label="Muscles trained" className="grid grid-cols-4 gap-x-1 gap-y-2 sm:grid-cols-8">
                  {MUSCLES.map((m) => {
                    const on = muscles.includes(m);
                    const fill = PLATE[m].fill;
                    return (
                      <button
                        key={m}
                        type="button"
                        aria-pressed={on}
                        onClick={() => toggle(m)}
                        className="group flex flex-col items-center gap-1.5 rounded-xl py-1.5 hover:bg-hover"
                      >
                        <motion.span
                          className="relative grid size-14 place-items-center rounded-full border-[5px] transition-colors"
                          style={{ borderColor: fill, background: on ? fill : "transparent", color: EXERCISE_INK }}
                          initial={false}
                          animate={{ rotate: on ? 360 : 0, scale: on ? 1.06 : 1 }}
                          transition={{ type: "spring", stiffness: 260, damping: 20 }}
                          aria-hidden
                        >
                          {on ? <Check className="size-6" strokeWidth={3.5} /> : <span className="size-2.5 rounded-full bg-steel" />}
                        </motion.span>
                        <span className={`text-xs font-bold ${on ? "text-ink" : "text-ink-variant"}`}>{muscleLabel(m)}</span>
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
              </div>
              {repeats}
            </>
          )}
          {step === SETS && (
            <div role="group" aria-label="Sets">
              <div className="flex min-h-11 items-center justify-between gap-4 px-4 sm:px-6">
                <h2 className={heading}>Sets</h2>
                {unticked > 1 && (
                  <button
                    type="button"
                    onClick={() => tickAll(blocks.map((b) => b.key))}
                    className="inline-flex h-11 items-center gap-2 rounded-full border border-outline px-4 text-sm font-bold text-ink-variant hover:bg-hover hover:text-ink"
                  >
                    <Check className="size-4" aria-hidden /> Tick all
                  </button>
                )}
              </div>

              {!sheet && !failed && <div className="mx-4 mt-3 h-24 animate-pulse rounded-2xl border border-outline-variant sm:mx-6" role="status" aria-label="Loading your sets" />}
              {failed && !sheet && (
                <div className="flex items-center justify-between gap-4 px-4 pt-2 sm:px-6">
                  <p className="flex items-center gap-2 text-sm text-ink-variant">
                    <CloudOff className="size-4 shrink-0" aria-hidden /> Sets didn&apos;t load<span className="sr-only">. Your weight can still be saved.</span>
                  </p>
                  <button type="button" onClick={onRetry} className="h-11 shrink-0 rounded-full border border-outline px-4 text-sm font-bold hover:bg-hover">
                    Try again
                  </button>
                </div>
              )}

              {repeats}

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
                      onAddDrop={() => addDrop(b)}
                      onPick={(r) => focusField(r.id, "weight")}
                      onRemoveRow={(r) =>
                        b.rows.length === 1
                          ? removeBlock(b)
                          : takeOff("Set removed", [r], (bs) => bs.map((x) => (x.key === b.key ? { ...x, rows: withoutRow(x.rows, r.id) } : x)))
                      }
                      onRemove={() => removeBlock(b)}
                    />
                  ))}
                </AnimatePresence>
              </ol>
            </div>
          )}
        </StepSlide>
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
        {step === SETS && ticked.length > 0 && (
          <div className="[@media(max-height:600px)]:hidden">
            <SessionBar sets={onBar} byKey={byKey} unit={unit} compact />
          </div>
        )}
        {note && (
          <p role="alert" className="text-sm font-semibold">
            {note}
          </p>
        )}
        <LoadBar label={main.label} onPress={main.onPress} quiet={main.quiet} busy={pending && "Saving…"} disabled={step === GYM && gym === null} left={back} right={main.right} />
        {step === SETS && ticked.length > 0 && unticked > 0 && <p className="text-center text-xs text-ink-variant">{unticked} not ticked won&apos;t be saved</p>}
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
  onAddDrop,
  onPick,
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
  onAddDrop: () => void;
  /** Goes to a set in the table. */
  onPick: (r: Row) => void;
  onRemoveRow: (r: Row) => void;
  onRemove: () => void;
}) {
  const name = ex?.name ?? "Deleted exercise";
  const color = ex?.color ?? "var(--steel)";
  const bw = ex?.bodyweight;
  const grid =
    "grid grid-cols-[2.25rem_minmax(0,1fr)_minmax(0,1fr)_2.75rem_2rem] items-center gap-2 max-[359px]:grid-cols-[2rem_minmax(0,1fr)_minmax(0,1fr)_2.75rem_1.75rem] max-[359px]:gap-1.5";
  const field =
    "h-11 w-full min-w-0 rounded-lg border text-center font-display text-2xl leading-none font-bold tabular-nums outline-none placeholder:text-ink-subtle focus:border-ink";
  const open = block.rows.filter((r) => !r.done).length;
  const sets = bySet(block.rows);
  const before = bySet(last?.sets ?? []);
  const today = sets.map((set) => (set.some((r) => rowGap(r, unit, bw, ex?.timed)) ? null : asSet(set, unit)));
  const repsOf = (set: DoneSet[]) => set.reduce((n, p) => n + p.reps, 0);
  const strokes = sets.flatMap((set, i) => (set.some((r) => r.done) ? [{ full: before[i] && today[i] ? repsOf(today[i]) / repsOf(before[i]) : 1, pr: set.some((r) => prOf(r, unit, best, ex?.timed)) }] : []));
  const lastRow = block.rows[block.rows.length - 1];
  const canDrop = !ex?.timed && sets[sets.length - 1].length < 5 && !rowGap(lastRow, unit, bw) && rowKg(lastRow, unit) > 0;
  return (
    <motion.li
      layout="position"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
      data-exercise={block.key}
      className="flex flex-col gap-2 px-4 py-4 sm:px-6"
    >
      <div className="flex items-center gap-3">
        {ex && (
          <span className="shrink-0 rounded-[0.6rem] p-[2px]" style={{ background: color }} aria-hidden>
            <ExercisePic ex={ex} className="aspect-[3/2] w-14 !rounded-lg" />
          </span>
        )}
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <h3 className="leading-tight font-bold wrap-anywhere">{name}</h3>
          {ex?.like && <span className="text-xs text-ink-variant">Like {ex.like}</span>}
          {strokes.length > 0 && <Tally strokes={strokes} color={color} height={20} />}
        </div>
        {open > 1 && (
          <button
            type="button"
            aria-label={`Tick every set of ${name}`}
            onClick={onTickAll}
            className="h-11 shrink-0 rounded-full px-3 text-sm font-bold text-ink-variant hover:bg-hover hover:text-ink"
          >
            Tick {open}
          </button>
        )}
        <button
          type="button"
          aria-label={`Remove ${name}`}
          onClick={onRemove}
          className="grid size-11 shrink-0 place-items-center rounded-full text-ink-variant hover:bg-hover hover:text-ink"
        >
          <X className="size-4" aria-hidden />
        </button>
      </div>
      {ex && last && before.length > 0 && <LastTime last={{ day: last.day, sets: before }} today={today} at={sets.findIndex((set) => set.some((r) => !r.done))} ex={ex} unit={unit} onPick={(i) => onPick(sets[i][0])} />}
      <div className={`${grid} text-center text-xs font-bold text-ink-variant`} aria-hidden>
        <span className="text-left">Set</span>
        <span>{bw ? `+ ${unit}` : unit}</span>
        <span>{ex?.timed ? "Seconds" : "Reps"}</span>
        <span>Done</span>
        <span />
      </div>
      <ol className="flex flex-col gap-1.5">
        {block.rows.map((r, i) => {
          const no = sets.findIndex((set) => set.includes(r)) + 1;
          const pr = prOf(r, unit, best, ex?.timed);
          const fieldLook = r.done ? "border-outline bg-transparent text-ink" : "border-outline-variant bg-transparent text-ink-variant";
          return (
            <li key={r.id} data-row={i + 1} className={grid}>
              <span className="text-left text-sm text-ink-variant tabular-nums max-[359px]:text-xs">
                {pr ? (
                  <span className="rounded-full px-1.5 py-0.5 text-xs font-bold" style={{ background: color, color: EXERCISE_INK }}>
                    PR
                  </span>
                ) : r.drop ? (
                  <CornerDownRight className="size-4" role="img" aria-label="Then lighter" />
                ) : (
                  <span className="font-display text-xl leading-none font-bold">{no}</span>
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
                aria-label={`${name}, set ${i + 1}: ${ex?.timed ? "seconds" : "reps"}`}
                inputMode="numeric"
                enterKeyHint="next"
                autoComplete="off"
                value={r.reps}
                placeholder="–"
                onFocus={(e) => e.currentTarget.select()}
                onKeyDown={(e) => e.key === "Enter" && onEnter(e.currentTarget)}
                onChange={(e) => onType(r, { reps: e.target.value.replace(/\D/g, "").slice(0, ex?.timed ? 4 : 3) })}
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
              <button
                type="button"
                aria-label={`${name}: remove set ${i + 1}`}
                onClick={() => onRemoveRow(r)}
                className="relative grid h-11 w-full place-items-center rounded-full text-ink-subtle hover:bg-hover hover:text-ink"
              >
                <X className="size-4" aria-hidden />
              </button>
            </li>
          );
        })}
      </ol>
      {block.rows.length < 30 && (
        <div className="flex gap-1">
          <button type="button" aria-label={`Add a set of ${name}`} onClick={onAddRow} className="inline-flex h-11 w-fit items-center gap-2 rounded-full px-3 text-sm font-bold text-ink-variant hover:bg-hover hover:text-ink">
            <Plus className="size-4" aria-hidden /> Set
          </button>
          {canDrop && (
            <button type="button" aria-label={`${name}: carry on lighter in the same set`} onClick={onAddDrop} className="inline-flex h-11 w-fit items-center gap-2 rounded-full px-3 text-sm font-bold text-ink-variant hover:bg-hover hover:text-ink">
              <TrendingDown className="size-4" aria-hidden /> Lighter
            </button>
          )}
        </div>
      )}
    </motion.li>
  );
}

/** The one moment for Dumbo: the week's bar with this day on it. */
function Saved({
  day,
  logs,
  unit,
  done,
  onEdit,
  onClose,
}: {
  day: string;
  logs: FitLog[];
  unit: Unit;
  done: { sets: number; prs: number; kg: number; gym: boolean; muscles: Muscle[] };
  onEdit: () => void;
  onClose: () => void;
}) {
  const week = Array.from({ length: 7 }, (_, i) => addDays(weekStart(day), i)).flatMap((d) => {
    if (d === day) return done.gym ? [{ day: d, muscles: done.muscles, kg: done.kg }] : [];
    const l = logs.find((x) => x.day === d);
    return l?.gym ? [{ day: d, muscles: l.muscles, kg: l.kg }] : [];
  });
  const stats = [[unit, fmtWeight(done.kg, unit)], ...(done.sets ? [["Sets", String(done.sets)]] : []), ...(done.prs ? [[done.prs === 1 ? "PR" : "PRs", String(done.prs)]] : [])];
  return (
    <>
      <div className="relative flex min-h-0 flex-1 flex-col items-center justify-center gap-6 overflow-x-hidden overflow-y-auto px-6 py-6 text-center">
        {done.gym && <ChalkBurst big />}
        <Dumbo mood={done.prs ? "flex" : done.gym ? "proud" : "sleepy"} tint={done.muscles.length ? PLATE[done.muscles[0]].fill : "var(--steel)"} size={190} />
        <div className="flex flex-col gap-2">
          <h2 className="font-display text-4xl leading-none font-bold uppercase">{done.gym ? "Bar loaded" : "Logged"}</h2>
          <p role="status" className="text-ink-variant">
            {done.gym ? say("saved", day) : say("rest", day)}
          </p>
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
