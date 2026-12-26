"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { motion } from "motion/react";
import { ArrowLeft, ArrowRight, Check, ChevronRight, CloudOff, Ellipsis, Keyboard, MessageSquareText, Moon, Plus, Repeat2, Search, Smartphone, Timer } from "lucide-react";
import { saveDay } from "@/app/(fit)/fit/log/sheet-actions";
import { EVERYDAY, EXERCISES, isCustomKey, toExercises, type CustomExerciseRow, type Exercise } from "@/lib/fit-exercises";
import { buildBlocks, bySet, holdText, inUnit, lighter, mostUsed, newRow, nextFrom, numText, readDraft, repeatable, rowGap, rowKg, scoreOf, setRows as dbRows, setText, stepOf, trainedMuscles, withoutRow, writeDraft, type Block, type DaySheet, type DoneSet, type Entry, type Row, type Session, type WebDraft } from "@/lib/fit-sheet";
import { addDays, weekStart, type FitLog } from "@/lib/fit-stats";
import { UNIT_COOKIE, fmtWeight, fromKg, muscleLabel, parseWeight, type Muscle, type Unit } from "@/lib/fit-units";
import { headsUp, muscleAlert } from "@/lib/fit-verdict";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { useStored } from "@/lib/use-stored";
import { BodyMap } from "./body-map";
import { ExercisePic } from "./exercise-pic";
import { ExercisePicker } from "./exercise-picker";
import { FitButton, FitWindow, Pair, WindowRow } from "./fit-window";
import { GymStep } from "./gym-step";
import { LastTime } from "./last-time";
import { LoadBar, type Plate } from "./load-bar";
import { MuscleTabs, NextExercises } from "./log-exercises";
import type { FlowData } from "./log-flow";
import { AIMS, AimWindow, HOLD_CUTS, HoldTimer, SetWindow, Stepper, gapText, mostOf, type Aim, type HoldBar, type HoldHandle } from "./log-set";
import { WeighWindow, WeightBadge } from "./log-weigh";
import { PlateDisc } from "./plate-disc";
import { RepDial, RepPlate } from "./rep-plate";
import { SayWorkout } from "./say-workout";
import { Tally, type Stroke } from "./tally";
import { WeekBarbell, type BarbellDay } from "./week-barbell";

const dDay = new Intl.DateTimeFormat("en", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
const dayName = (d: string) => dDay.format(new Date(`${d}T00:00:00Z`));
const names = (ms: Muscle[]) => ms.map(muscleLabel).join(" + ");
const count = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;
const keepUnit = (u: Unit) => {
  document.cookie = `${UNIT_COOKIE}=${u}; path=/; max-age=31536000; samesite=lax`;
};
const COMMON = new Set(EVERYDAY);
/** Cards to swipe on a phone: room for all the everyday ones of a muscle. */
const CARDS = 16;
/** Left longer than this, a workout opens on its list, not in the middle of an exercise. */
const LIVE_MS = 3 * 3_600_000;
const with_ = (now: Muscle[], add: Muscle[]) => [...now, ...add.filter((m) => !now.includes(m))];

/** The day as it stands on this screen. */
type Day = {
  unit: Unit;
  gym: boolean | null;
  /** Weighed here. Null when it wasn't. */
  kg: number | null;
  muscles: Muscle[];
  /** Muscles that stay on the day without a set of their own. */
  kept: Muscle[];
  /** Null until something here changed: then the saved sets count. */
  blocks: Block[] | null;
  removed: string[];
  /** Exercises still to do, from a workout that is repeated. */
  queue: string[];
  cur: string | null;
  /** Numbers set but not logged yet, per exercise. */
  entries: Record<string, Entry>;
  /** The last set fell this many reps short: it can be finished lighter. */
  short: { key: string; left: number } | null;
};

function startFrom(d: WebDraft | null, saved: FitLog | null, unit: Unit, now: number): Day {
  const kept = saved?.gym ? saved.muscles : [];
  const fresh: Day = { unit, gym: saved?.gym ?? null, kg: null, muscles: kept, kept, blocks: null, removed: [], queue: [], cur: null, entries: {}, short: null };
  if (!d) return fresh;
  const all = d.blocks && inUnit(d.blocks, d.unit, unit);
  // A draft from before the one-exercise-at-a-time page has rows that were never ticked: those exercises are still to do.
  const blocks = all?.map((b) => ({ ...b, rows: b.rows.filter((r) => r.done) })).filter((b) => b.rows.length) ?? null;
  const parsed = d.weightTouched ? parseWeight(d.weight, d.unit) : null;
  return {
    ...fresh,
    gym: d.gym,
    kg: parsed && "kg" in parsed ? parsed.kg : null,
    muscles: d.muscles,
    kept: d.kept ?? kept,
    blocks,
    removed: d.removed,
    queue: d.queue ?? all?.map((b) => b.key).filter((k) => !blocks?.some((b) => b.key === k)) ?? [],
    cur: now - d.at < LIVE_MS ? (d.cur ?? null) : null,
    entries: d.unit === unit ? (d.entries ?? {}) : {},
  };
}

type Win =
  | { kind: "weight"; then?: (kg: number) => void }
  | { kind: "aim"; aim: Aim }
  | { kind: "set"; no: number; rows: Row[] }
  | { kind: "about" | "unlogged" | "rest" | "more" }
  | { kind: "empty"; muscles: Muscle[] };

/**
 * One day, filled in while you train, as on the app (`mobile/src/screens/fit-log.tsx`). Gym or rest; rest is saved and closes
 * at once. Then the muscles, and from there one exercise at a time: it stays on the screen, each set is logged as it is done,
 * and the list comes back for the next one. Weight is a badge that can be pressed at any point. Everything is in this browser at
 * once, and on the server after each exercise.
 */
export function LogDay({ day, data, saved, sheet, failed, picker, onRetry, onEdit, onClose }: {
  day: string;
  data: FlowData;
  saved: FitLog | null;
  /** Null while it loads. */
  sheet: DaySheet | null;
  failed: boolean;
  /** The day's name, which opens the calendar. */
  picker: ReactNode;
  onRetry: () => void;
  onEdit: () => void;
  onClose: () => void;
}) {
  const { logs, uid, today, goal } = data;
  const [draft] = useState(() => readDraft(uid, day));
  /** As it was when this opened: what is saved along the way comes back through `saved`. */
  const [before] = useState(saved);
  const prev = useMemo(() => logs.filter((l) => l.day < day).sort((a, b) => b.day.localeCompare(a.day))[0] ?? null, [logs, day]);
  const after = useMemo(() => logs.filter((l) => l.day > day).sort((a, b) => a.day.localeCompare(b.day))[0] ?? null, [logs, day]);
  const carry = before?.kg ?? prev?.kg ?? after?.kg ?? null;

  const [w, setW] = useState(() => startFrom(draft, saved, data.unit, Date.now()));
  const latest = useRef(w);
  const { unit, muscles } = w;
  const [page, setPage] = useState<"ask" | "muscles" | "session">(() => (!w.gym ? "ask" : draft && !w.muscles.length && !w.blocks?.length ? "muscles" : "session"));
  const [win, setWin] = useState<Win | null>(null);
  const [all, setAll] = useState(false);
  const [saying, setSaying] = useState(false);
  /** Worth knowing about the muscle just picked: trained yesterday, or often this week. */
  const [heads, setHeads] = useState("");
  /** Only this muscle's exercises on the workout page. A way to look, so it is never saved. */
  const [only0, setOnly] = useState<Muscle | null>(null);
  /** Which exercise the big card shows. */
  const [shown, setShown] = useState(0);
  const [note, setNote] = useState<string | null>(null);
  const [offline, setOffline] = useState(false);
  const [busy, setBusy] = useState(false);
  const [holding, setHolding] = useState<HoldBar | null>(null);
  const [byHand, setByHand] = useState(day !== today);
  /** The bodyweight exercise whose weight field is open: emptying it to type another number must not close it. */
  const [adding, setAdding] = useState<string | null>(null);
  const [undo, setUndo] = useState<{ text: string; was: Day } | null>(null);
  const [mine, setMine] = useState<CustomExerciseRow[]>([]);
  const [done, setDone] = useState<Done | null>(null);
  const [repsAim, keepReps] = useStored(AIMS.reps.key);
  const [holdAim, keepHold] = useStored(AIMS.hold.key);
  const aimOf = (v: string | null, a: Aim) => (Number.isInteger(Number(v)) && Number(v) >= 1 && Number(v) <= AIMS[a].max ? Number(v) : AIMS[a].start);
  const aims: Record<Aim, number> = { reps: aimOf(repsAim, "reps"), hold: aimOf(holdAim, "hold") };
  const hold = useRef<HoldHandle | null>(null);
  const loggedAt = useRef(0);
  const weightField = useRef<HTMLInputElement>(null);
  const repsField = useRef<HTMLInputElement>(null);

  const custom = useMemo(() => [...(sheet?.custom ?? []), ...mine], [sheet, mine]);
  const exercises = useMemo(() => [...EXERCISES, ...toExercises(custom)], [custom]);
  const byKey = useMemo(() => new Map(exercises.map((e) => [e.key, e])), [exercises]);
  const full = (x: Day) => (sheet ? buildBlocks(sheet, { blocks: x.blocks, removed: x.removed, sent: draft?.sent }, x.unit) : (x.blocks ?? [])).filter((b) => b.rows.length);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- `full` reads only the sheet and the draft, which never changes.
  const blocks = useMemo(() => full(w), [w, sheet]);
  // A saved gym day whose sets didn't load must not get new ones next to them: they would be numbered from 1 again.
  const known = Boolean(sheet) || !before?.gym || Boolean(w.blocks?.length);

  // ---- One change at a time, in this browser before anything else
  /** Set rows the server has for this day, as far as this page knows. */
  const stored = useRef<Set<string> | null>(null);
  const rev = useRef(0);
  const sentRev = useRef(0);
  const keep = (x: Day) =>
    writeDraft(uid, day, {
      weight: x.kg === null ? "" : fmtWeight(x.kg, x.unit),
      weightTouched: x.kg !== null,
      weighed: x.kg !== null,
      unit: x.unit,
      gym: x.gym,
      muscles: x.muscles,
      kept: x.kept,
      blocks: x.blocks,
      removed: x.removed,
      queue: x.queue,
      cur: x.cur,
      entries: x.entries,
      sent: [...(stored.current ?? sheet?.sets.map((s) => s.id) ?? draft?.sent ?? [])],
    });
  const update = (fn: (x: Day & { blocks: Block[] }) => Partial<Day>) => {
    const now = { ...latest.current, blocks: full(latest.current) };
    const next: Day = { ...now, ...fn(now) };
    latest.current = next;
    rev.current++;
    setW(next);
    setNote(null);
    keep(next);
    return next;
  };

  const rowIds = (key: string, r: Row) => dbRows({ id: r.id, ids: r.ids, reps: Number(r.reps) }, Boolean(byKey.get(key)?.timed)).map((x) => x.id);
  const muscleOf = (key: string) => byKey.get(key)?.muscle;
  const trained = (x: Day) => trainedMuscles(full(x).flatMap((b) => muscleOf(b.key) ?? []), x.muscles, x.kept);
  const sending = useRef<Promise<unknown>>(Promise.resolve());
  const hasRow = useRef(Boolean(saved));
  /** Sends the day as it stands. One at a time, so a slow save never lands on top of a newer one. Returns what went wrong. */
  const send = (x: Day): Promise<string | null> => {
    const at = rev.current;
    const run = async () => {
      const sets = full(x).flatMap((b) => b.rows.map((r) => ({ id: r.id, ids: r.ids, drop: r.drop, exercise: b.key, reps: Number(r.reps), kg: rowKg(r, x.unit) })));
      const ids = new Set(full(x).flatMap((b) => b.rows.flatMap((r) => rowIds(b.key, r))));
      const removed = [...new Set(x.removed)].filter((id) => !ids.has(id));
      const had = stored.current ?? new Set(sheet?.sets.map((s) => s.id));
      const r = await saveDay({ day, kg: x.kg ?? (hasRow.current ? null : carry), gym: x.gym === true, muscles: x.gym ? trained(x).list : [], sets, removed, had: [...had] }).catch(() => ({ error: "No connection. What you did is kept here: try again in a moment." }));
      if ("error" in r && r.error) return r.error;
      hasRow.current = true;
      stored.current = new Set([...had, ...ids].filter((id) => !removed.includes(id)));
      sentRev.current = Math.max(sentRev.current, at);
      return null;
    };
    const job = sending.current.then(run, run);
    sending.current = job;
    return job;
  };
  /** After an exercise: what is done goes to the server. Quietly, unless it can't. */
  const sync = async (x = latest.current) => {
    if (x.kg === null && !hasRow.current && carry === null) return;
    const wrong = await send(x);
    setOffline(Boolean(wrong));
    if (!wrong && !doneRef.current) keep(latest.current);
  };
  const doneRef = useRef(false);
  const leaveSync = useRef<() => void>(() => {});
  useEffect(() => {
    leaveSync.current = () => {
      if (!doneRef.current && rev.current > sentRev.current && full(latest.current).length) void sync();
    };
  });
  useEffect(() => () => leaveSync.current(), []);
  useEffect(() => {
    if (!undo) return;
    const t = setTimeout(() => setUndo(null), 7000);
    return () => clearTimeout(t);
  }, [undo]);

  // ---- What the sets say
  const ex = page === "session" && w.cur ? byKey.get(w.cur) : undefined;
  const last = ex && sheet?.last[ex.key];
  const rowsOf = (key: string) => blocks.find((b) => b.key === key)?.rows ?? [];
  const setsOf = (key: string) => bySet(rowsOf(key)).length;
  const total = blocks.reduce((n, b) => n + bySet(b.rows).length, 0);
  /** Better than ever before, and than the sets before it today: doing it again isn't another record. */
  const isPr = (key: string, r: Row) => {
    const score = (x: Row) => scoreOf(rowKg(x, unit), Number(x.reps), byKey.get(key)?.timed);
    const rows = rowsOf(key);
    const best = sheet?.bests[key] ?? 0;
    return best > 0 && score(r) > best && rows.slice(0, rows.findIndex((x) => x.id === r.id)).every((x) => score(x) < score(r));
  };
  /** An exercise's sets today, as chalk marks. */
  const strokesOf = (key: string): Stroke[] => {
    const aim = byKey.get(key)?.timed ? aims.hold : aims.reps;
    return bySet(rowsOf(key)).map((rows) => ({ full: rows.reduce((n, r) => n + Number(r.reps), 0) / Math.max(1, aim), pr: rows.some((r) => isPr(key, r)) }));
  };
  const piecesOf = (rows: (Row | Entry)[]): DoneSet[] => rows.map((r) => ({ kg: rowKg(r, unit), reps: Number(r.reps) || 0, ...(r.drop && { drop: true }) }));

  // ---- Weight
  const weighedKg = w.kg ?? before?.kg ?? null;
  const switchUnit = (u: Unit) => {
    if (u === unit) return;
    update((x) => ({ unit: u, blocks: inUnit(x.blocks, unit, u), entries: {} }));
    keepUnit(u);
  };
  const weigh = (kg: number) => {
    const then = win?.kind === "weight" ? win.then : undefined;
    setWin(null);
    const next = update(() => ({ kg }));
    if (then) then(kg);
    else if (next.gym && total) void sync(next);
  };

  // ---- Gym or rest
  const finishWith = async (x: Day, end: () => void) => {
    setBusy(true);
    const wrong = await send(x);
    setBusy(false);
    if (wrong) return setNote(wrong);
    doneRef.current = true;
    writeDraft(uid, day, null);
    end();
  };
  const rest = () => {
    setWin(null);
    const next = update((x) => ({ gym: false, muscles: [], kept: [], blocks: [], queue: [], entries: {}, cur: null, short: null, removed: [...x.removed, ...x.blocks.flatMap((b) => b.rows.flatMap((r) => rowIds(b.key, r)))] }));
    void finishWith(next, onClose);
  };
  const pickGym = (g: boolean) => {
    if (busy) return;
    if (g) {
      update(() => ({ gym: true }));
      return setPage("muscles");
    }
    if (before && !before.gym && !draft && rev.current === 0) return onClose();
    // Unseen sets would stay behind on a rest day.
    if (!known) return setNote("Your sets haven't loaded yet. Try again in a moment.");
    if (total) return setWin({ kind: "rest" });
    if (carry === null && w.kg === null) return setWin({ kind: "weight", then: rest });
    rest();
  };

  // ---- Muscles
  const toggle = (m: Muscle) => {
    const on = muscles.includes(m);
    update(() => ({ muscles: on ? muscles.filter((x) => x !== m) : [...muscles, m] }));
    const found = on ? null : muscleAlert(logs, day, m);
    setHeads(found ? headsUp(found) : "");
  };

  // ---- One exercise
  const open = (e: Exercise) => {
    hold.current?.stop();
    update((x) => ({ cur: e.key, gym: true, muscles: with_(x.muscles, [e.muscle]), short: x.short?.key === e.key ? x.short : null }));
    setAll(false);
    setAdding(null);
    setUndo(null);
    setPage("session");
  };
  /** What the next set starts from: the same set last time, so beating it is one turn of the dial (nextFrom). */
  const planned = (e: Exercise): Entry => {
    const did = bySet(rowsOf(e.key));
    const from = nextFrom(did.map(piecesOf), bySet(sheet?.last[e.key]?.sets ?? []));
    // Typed text stays as it was typed: 135 lb never comes back as 134.9.
    const lastRow = did.at(-1)?.[0];
    const text = from && lastRow && rowKg(lastRow, unit) === from.kg ? { weight: lastRow.weight, kg: lastRow.kg } : from && (from.kg || !e.bodyweight) ? { weight: numText(from.kg, unit), kg: from.kg } : { weight: "" };
    return { reps: String(e.timed ? aims.hold : (from?.reps ?? aims.reps)), ...text };
  };
  const entry = ex ? (w.entries[ex.key] ?? planned(ex)) : null;
  const setEntry = (patch: Partial<Entry> | null) => {
    if (!ex) return;
    update((x) => {
      const { [ex.key]: now, ...others } = x.entries;
      return { entries: patch ? { ...others, [ex.key]: { ...(now ?? planned(ex)), ...patch } } : others };
    });
  };
  /** Says what a set still needs before it can be saved, and goes to that field. */
  const missing = (row: Entry): boolean => {
    const gap = ex && rowGap(row, unit, ex.bodyweight, ex.timed);
    if (!gap) return false;
    setNote(gapText(gap, row, unit, ex.timed));
    (gap === "weight" ? weightField : repsField).current?.focus();
    return true;
  };
  const logSet = (sec?: number): boolean => {
    if (!ex || !entry) return false;
    // The button for the next set is in the same place: a double press is one set.
    if (Date.now() - loggedAt.current < 600) return false;
    if (!entry.drop && setsOf(ex.key) >= 30) return false;
    const row: Row = { ...newRow(null, unit, true), ...entry, ...(sec !== undefined && { reps: String(sec) }) };
    if (missing(row)) return false;
    loggedAt.current = Date.now();
    navigator.vibrate?.(12);
    update((x) => {
      const rows = [...(x.blocks.find((b) => b.key === ex.key)?.rows ?? []), row];
      const entries = { ...x.entries };
      delete entries[ex.key];
      const left = aims.reps - bySet(rows).at(-1)!.reduce((n, r) => n + Number(r.reps), 0);
      return {
        blocks: x.blocks.some((b) => b.key === ex.key) ? x.blocks.map((b) => (b.key === ex.key ? { ...b, rows } : b)) : [...x.blocks, { key: ex.key, rows }],
        entries,
        queue: x.queue.filter((k) => k !== ex.key),
        short: !ex.timed && left > 0 && rowKg(row, unit) > 0 ? { key: ex.key, left } : null,
      };
    });
    setUndo(null);
    return true;
  };
  /** Carries on lighter: the weight this set dropped to last time, or a lighter one already used today, as those dumbbells are at hand. */
  const drop = () => {
    const from = ex && rowsOf(ex.key).at(-1);
    if (!ex || !from || !w.short) return;
    const heavy = rowKg(from, unit);
    const was = bySet(last ? last.sets : [])[setsOf(ex.key) - 1]?.find((p) => p.drop && p.kg < heavy)?.kg ?? Math.max(0, ...rowsOf(ex.key).map((r) => rowKg(r, unit)).filter((kg) => kg < heavy));
    setEntry({ ...(was ? { weight: numText(was, unit), kg: was } : { weight: String(lighter(fromKg(heavy, unit), unit)), kg: undefined }), reps: String(w.short.left), drop: true });
  };
  /** Rows taken off or shortened: their database rows go too. Rows still there are never deleted (`send`). */
  const changeRows = (key: string, fn: (rows: Row[]) => Row[]) =>
    update((x) => ({
      blocks: x.blocks.map((b) => (b.key === key ? { ...b, rows: fn(b.rows) } : b)).filter((b) => b.rows.length),
      removed: [...x.removed, ...(x.blocks.find((b) => b.key === key)?.rows ?? []).flatMap((r) => rowIds(key, r))],
      short: null,
    }));
  const takeOff = (text: string, key: string, fn: (rows: Row[]) => Row[]) => {
    const was = { ...latest.current, blocks: full(latest.current) };
    changeRows(key, fn);
    setWin(null);
    setUndo({ text, was });
  };
  /** Away from the exercise. Numbers set but not logged are asked about, never dropped in silence. */
  const leave = () => {
    hold.current?.stop();
    if (ex && latest.current.entries[ex.key]) return setWin({ kind: "unlogged" });
    const next = update(() => ({ cur: null, short: null }));
    setUndo(null);
    if (full(next).length) void sync(next);
  };

  // ---- The whole workout
  const repeat = (s: Session) => update((x) => ({ muscles: with_(x.muscles, s.muscles), queue: s.exercises.map((e) => e.key).filter((k) => !x.blocks.some((b) => b.key === k)) }));
  /** Sets from a said or pasted workout, already checked and whole. They follow the ones an exercise has. */
  const addSaid = (said: Block[]) => {
    const next = update((x) => ({
      gym: true,
      muscles: with_(x.muscles, said.flatMap((b) => muscleOf(b.key) ?? [])),
      blocks: said.reduce((now, b) => (now.some((y) => y.key === b.key) ? now.map((y) => (y.key === b.key ? { ...y, rows: [...y.rows, ...b.rows] } : y)) : [...now, b]), x.blocks),
      queue: x.queue.filter((k) => !said.some((b) => b.key === k)),
    }));
    setSaying(false);
    void sync(next);
  };
  const finish = (fix?: Partial<Pick<Day, "kept" | "muscles" | "kg">>) => {
    setWin(null);
    const now: Day = { ...latest.current, ...fix };
    if (now.kg === null && carry === null) return setWin({ kind: "weight", then: (kg) => finish({ ...fix, kg }) });
    const { list, empty } = trained(now);
    if (empty.length) return setWin({ kind: "empty", muscles: empty });
    const next = update(() => ({ ...fix, gym: true, muscles: list, cur: null, queue: [], entries: {}, short: null }));
    void finishWith(next, () => {
      setDone({ sets: total, prs: blocks.reduce((n, b) => n + b.rows.filter((r) => isPr(b.key, r)).length, 0), kg: next.kg ?? before?.kg ?? null, muscles: list });
      navigator.vibrate?.([15, 30, 40]);
    });
  };

  // ---- What is on the screen
  const back = () => {
    if (ex) leave();
    else if (page === "muscles") setPage(total ? "session" : "ask");
    else onClose();
  };
  const aimNow = ex?.timed ? aims.hold : aims.reps;
  const windows = win && (
    <>
      {win.kind === "weight" && <WeighWindow start={weighedKg ?? carry} unit={unit} prev={prev} prevDay={prev ? dayName(prev.day) : ""} goal={goal} onUnit={switchUnit} onWeigh={weigh} onClose={() => setWin(null)} />}
      {win.kind === "aim" && (
        <AimWindow
          aim={win.aim}
          value={win.aim === "hold" ? Number(entry?.reps) || aims.hold : aims.reps}
          color={ex?.color ?? "var(--chalk)"}
          onPick={(n) => {
            (win.aim === "reps" ? keepReps : keepHold)(String(n));
            if (ex && latest.current.entries[ex.key] && !entry?.drop) setEntry({ reps: String(n) });
            setWin(null);
          }}
          onClose={() => setWin(null)}
        />
      )}
      {win.kind === "set" && ex && (
        <SetWindow
          title={`Set ${win.no}`}
          ex={ex}
          aim={aimNow}
          rows={win.rows}
          unit={unit}
          onSave={(rows) => {
            const ids = new Set(win.rows.map((r) => r.id));
            changeRows(ex.key, (now) => now.flatMap((r) => (r.id === win.rows[0].id ? rows : ids.has(r.id) ? [] : [r])));
            setWin(null);
          }}
          onRemove={() => takeOff("Set removed", ex.key, (rows) => win.rows.map((r) => r.id).reduceRight((rs, id) => withoutRow(rs, id), rows))}
          onClose={() => setWin(null)}
        />
      )}
      {win.kind === "about" && ex && (
        <AboutWindow ex={ex} aim={aimNow} unit={unit} last={last} best={sheet?.bests[ex.key] ?? 0} onReps={ex.timed ? undefined : () => setWin({ kind: "aim", aim: "reps" })} onRemove={rowsOf(ex.key).length ? () => takeOff(`${ex.name} removed`, ex.key, () => []) : undefined} onClose={() => setWin(null)} />
      )}
      {win.kind === "unlogged" && ex && entry && (
        <FitWindow title="Not logged yet" onClose={() => setWin(null)}>
          <div className="flex flex-col items-center gap-2.5">
            <RepPlate parts={[{ reps: Number(entry.reps) || 0, kg: 0 }]} of={aimNow} cuts={ex.timed ? HOLD_CUTS : undefined} color={ex.color} className="size-32" />
            <p className="font-display text-5xl leading-none font-bold tabular-nums">{!ex.bodyweight && entry.kg === undefined && !entry.weight.trim() ? `–×${entry.reps}` : setText({ kg: rowKg(entry, unit), reps: Number(entry.reps) || 0 }, unit, ex)}</p>
          </div>
          <Pair>
            <FitButton
              kind="outline"
              label="Leave it out"
              onPress={() => {
                setEntry(null);
                setWin(null);
                leave();
              }}
            />
            <FitButton
              label="Log it"
              onPress={() => {
                setWin(null);
                if (logSet()) leave();
              }}
            />
          </Pair>
        </FitWindow>
      )}
      {win.kind === "rest" && (
        <FitWindow title="Rest day?" onClose={() => setWin(null)}>
          <Pair>
            <FitButton kind="outline" label="Keep them" onPress={() => setWin(null)} />
            <FitButton kind="danger" label={`Remove ${count(total, "set")}`} onPress={() => (carry === null && w.kg === null ? setWin({ kind: "weight", then: rest }) : rest())} />
          </Pair>
        </FitWindow>
      )}
      {win.kind === "empty" && (
        <FitWindow title={`No sets for ${names(win.muscles)}`} onClose={() => setWin(null)}>
          <PlateDisc muscles={win.muscles} className="mx-auto size-24" />
          <Pair>
            <FitButton kind="outline" label="I trained it" onPress={() => finish({ kept: [...latest.current.kept, ...win.muscles] })} />
            <FitButton label="Leave out" onPress={() => finish({ muscles: latest.current.muscles.filter((m) => !win.muscles.includes(m)) })} />
          </Pair>
        </FitWindow>
      )}
    </>
  );

  if (done) return <Saved day={day} today={today} logs={logs} unit={unit} done={done} onEdit={onEdit} onClose={onClose} />;
  if (saying) return <SayWorkout unit={unit} all={exercises} onClose={() => setSaying(false)} onAdd={addSaid} />;
  if (all)
    return (
      <ExercisePicker
        unit={unit}
        muscles={muscles}
        start={only0 && muscles.length > 1 && muscles.includes(only0) ? only0 : null}
        custom={custom}
        last={sheet?.last ?? {}}
        uses={sheet?.uses}
        sets={new Map(blocks.map((b) => [b.key, setsOf(b.key)]))}
        onPick={open}
        onCreated={(row) => setMine((m) => [...m, row])}
        onDone={() => setAll(false)}
      />
    );

  const badge = page !== "ask" || w.gym !== null ? <WeightBadge kg={weighedKg} unit={unit} onPress={() => setWin({ kind: "weight" })} /> : null;
  /** Back in the left corner, the weigh-in in the right one, the day between them. On a phone an exercise takes their place. */
  const top = (
    <header className="flex min-h-16 shrink-0 items-center gap-2 px-2 pt-[max(0.25rem,env(safe-area-inset-top))] pb-1 sm:px-4">
      <div className={ex ? "md:flex-1" : "flex-1"}>
        <button type="button" aria-label={ex || page === "muscles" ? "Back" : "Close"} onClick={back} className="grid size-12 place-items-center rounded-full hover:bg-hover">
          <ArrowLeft className="size-6" aria-hidden />
        </button>
      </div>
      {ex && (
        <button type="button" aria-label={`${ex.name}. Show how it moves, last time and your best`} onClick={() => setWin({ kind: "about" })} className="flex min-w-0 flex-1 items-center gap-3 pr-2 text-left md:hidden">
          <span className="min-w-0 flex-1 font-display text-[1.75rem] leading-none font-bold uppercase">{ex.name}</span>
          <span className="shrink-0 rounded-[0.8rem] p-[3px]" style={{ background: ex.color }}>
            <ExercisePic ex={ex} move className="h-13 w-[4.875rem] !rounded-[0.6rem]" />
          </span>
        </button>
      )}
      <div className={ex ? "max-md:hidden" : ""}>{picker}</div>
      <div className={`flex-1 justify-end pr-2 ${ex ? "hidden md:flex" : "flex"}`}>{badge}</div>
    </header>
  );
  const problem = (undo || note) && (
    <>
      {undo && !holding && (
        <p role="status" className="flex items-center justify-between gap-3 text-sm text-ink-variant">
          {undo.text}
          <button
            type="button"
            onClick={() => {
              const { was } = undo;
              update(() => ({ blocks: was.blocks, removed: was.removed, entries: was.entries, short: was.short }));
              setUndo(null);
            }}
            className="h-11 px-2 font-bold text-ink underline underline-offset-4"
          >
            Undo
          </button>
        </p>
      )}
      {note && (
        <p role="alert" className="text-center text-sm font-bold">
          {note}
        </p>
      )}
    </>
  );
  /** The bar with the buttons: at the foot of a phone, inside the page where there is room. */
  const foot = "sticky bottom-0 z-10 flex flex-col gap-2 border-t border-outline-variant bg-background px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] max-md:-mx-4 md:border-0 md:px-0 md:[@media(min-height:561px)]:static md:[@media(min-height:561px)]:p-0";
  const scroll = "min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain [scrollbar-width:none]";

  if (page === "ask")
    return (
      <>
        {top}
        <div className={scroll}>
          <div className="mx-auto flex min-h-full w-full max-w-[1000px] flex-col justify-center gap-4 px-4 pb-8 sm:px-8">
            <h2 className="sr-only">Gym or rest?</h2>
            <GymStep gym={w.gym} gymDay={data.gymBefore + logs.filter((l) => l.gym && l.day < day).length + 1} week={logs.filter((l) => l.gym && l.day < day && l.day >= weekStart(day)).map((l) => l.muscles).reverse()} onPick={pickGym} />
            {busy && <p role="status" className="text-center text-sm font-bold text-ink-variant">Saving…</p>}
            {problem}
          </div>
        </div>
        {windows}
      </>
    );

  if (page === "muscles")
    return (
      <>
        {top}
        <div className={scroll}>
          <div className="mx-auto flex min-h-full w-full max-w-[960px] flex-col items-center justify-center gap-4 px-4">
            {/* One quiet line with a set height, so the body stays put when a warning takes its place. */}
            <h2 className="sr-only">What are you training?</h2>
            <p role="status" className={`grid min-h-10 place-items-center text-center text-[0.9375rem] ${heads ? "" : "text-ink-variant"}`}>
              {heads || (muscles.length ? "" : "Tap what you train")}
            </p>
            <BodyMap picked={muscles} coach={data.plan} onToggle={toggle} />
            <div className={`${foot} w-full max-md:w-[calc(100%+2rem)] max-md:mt-auto md:max-w-md md:pb-8`}>
              {/* Going on without a muscle is the rare way, so it is only a quiet word, as tall as the button that replaces it. */}
              {muscles.length ? (
                <button type="button" onClick={() => setPage("session")} className="h-14 rounded-full bg-primary text-lg font-bold text-primary-foreground hover:bg-primary-hover">
                  {total ? "Done" : "Start"}
                </button>
              ) : (
                <button type="button" onClick={() => setPage("session")} className="mx-auto flex h-14 items-center gap-1.5 px-6 text-sm text-ink-variant hover:text-ink">
                  Pick later <ArrowRight className="size-4" aria-hidden />
                </button>
              )}
            </div>
          </div>
        </div>
        {windows}
      </>
    );

  if (ex && entry) {
    const sets = bySet(rowsOf(ex.key));
    const no = entry.drop ? sets.length : sets.length + 1;
    const others = [...blocks.map((b) => b.key), ...w.queue].filter((k, i, a) => k !== ex.key && a.indexOf(k) === i && byKey.has(k));
    const weighted = !ex.bodyweight || entry.weight !== "" || adding === ex.key;
    const timer = Boolean(ex.timed) && !byHand;
    const reps = Number(entry.reps) || 0;
    const offer = w.short?.key === ex.key && !entry.drop ? w.short.left : 0;
    /** As many sets as a day can hold. */
    const most = sets.length >= 30 && !entry.drop;
    const addWeight = () => {
      const heavy = Math.max(0, ...(last?.sets ?? []).map((x) => x.kg));
      setEntry({ weight: heavy ? numText(heavy, unit) : unit === "lb" ? "10" : "5", kg: undefined });
    };
    const link = "h-12 px-3 text-[0.9375rem] font-bold underline underline-offset-4";
    const log = () => void logSet();
    const next: Plate = { Icon: ArrowRight, label: sets.length ? "Next exercise" : "Other exercise", short: sets.length ? "Next" : "Other", onPress: leave };
    return (
      <>
        {top}
        <div className={scroll}>
          {/* The exercise with its sets, the plate you turn, the weight and the buttons: under each other on a phone, beside each other with width. */}
          <div className="mx-auto flex min-h-full w-full max-w-[1100px] flex-col justify-between gap-4 px-4 md:grid md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] md:content-center md:items-center md:gap-10 md:px-8 md:pb-8">
            <div className={`flex flex-col gap-6 pt-2 ${holding ? "max-md:opacity-40" : ""}`}>
              {others.length > 0 && (
                <div role="group" aria-label="Other exercises today" className="flex gap-1.5 overflow-x-auto [scrollbar-width:none] max-md:hidden">
                  {others.map((k) => {
                    const o = byKey.get(k)!;
                    return (
                      <button key={k} type="button" title={o.name} aria-label={`Switch to ${o.name}, ${count(setsOf(k), "set")} done`} onClick={() => open(o)} className="shrink-0 rounded-full border-2 p-0.5 transition-opacity hover:opacity-80" style={{ borderColor: setsOf(k) ? o.color : "var(--outline)" }}>
                        <ExercisePic ex={o} round className="size-10" />
                      </button>
                    );
                  })}
                </div>
              )}
              <button type="button" aria-label={`${ex.name}. Show how it moves, last time and your best`} onClick={() => setWin({ kind: "about" })} className="group hidden flex-col gap-3 text-left md:flex">
                <span className="w-full rounded-2xl p-1" style={{ background: ex.color }}>
                  <ExercisePic ex={ex} move sizes="420px" className="aspect-[3/2] max-h-[34dvh] w-full" />
                </span>
                <span className="flex items-center gap-2">
                  <span className="font-display text-4xl leading-none font-bold uppercase">{ex.name}</span>
                  <ChevronRight className="size-6 shrink-0 text-ink-subtle group-hover:text-ink" aria-hidden />
                </span>
              </button>
              {(last || sets.length > 0) && (
                <LastTime
                  key={ex.key}
                  ex={ex}
                  unit={unit}
                  last={last ? bySet(last.sets) : []}
                  done={sets.map(piecesOf)}
                  at={no - 1}
                  live={most ? null : [...(entry.drop ? piecesOf(sets.at(-1) ?? []) : []), ...piecesOf([entry])]}
                  onSet={(i) => !holding && setWin({ kind: "set", no: i + 1, rows: sets[i] })}
                />
              )}
            </div>
            <div className="flex flex-col items-center gap-4 md:gap-6">
              {most ? (
                <p className="py-8 text-center text-ink-variant">30 sets is the most</p>
              ) : (
                <>
                  {entry.drop ? (
                    <div className="flex min-h-12 items-center gap-4">
                      <h2 className="font-display text-[1.75rem] leading-none font-bold uppercase">Set {no}, lighter</h2>
                      <button type="button" onClick={() => setEntry(null)} className={link}>
                        Skip
                      </button>
                    </div>
                  ) : offer ? (
                    <button type="button" onClick={drop} className="h-12 rounded-full border-2 border-ink px-5 text-sm font-bold hover:bg-hover">
                      Finish {count(offer, "rep")} lighter
                    </button>
                  ) : ex.timed && !weighted && !holding ? (
                    <button type="button" onClick={addWeight} className={link}>
                      Add weight
                    </button>
                  ) : null}
                  {timer ? (
                    <HoldTimer
                      target={Math.max(1, reps)}
                      color={ex.color}
                      handle={hold}
                      ready={() => !missing({ ...entry, reps: String(Math.max(1, reps)) })}
                      onRun={setHolding}
                      onLog={(sec) => logSet(sec)}
                      onLonger={(sec) => changeRows(ex.key, (rows) => rows.map((r, i) => (i === rows.length - 1 ? { ...r, reps: String(sec) } : r)))}
                      onTarget={() => setWin({ kind: "aim", aim: "hold" })}
                    />
                  ) : ex.timed ? (
                    <div className="w-full max-w-72">
                      <Stepper inputRef={repsField} label="Seconds" text={entry.reps} step={5} max={3600} under="seconds" onText={(v) => setEntry({ reps: v })} onEnter={log} />
                    </div>
                  ) : (
                    <RepDial
                      key={`${ex.key}-${no}-${entry.drop ? "drop" : ""}`}
                      inputRef={repsField}
                      color={ex.color}
                      aim={aims.reps}
                      before={entry.drop ? piecesOf(sets.at(-1) ?? []) : []}
                      kg={rowKg(entry, unit)}
                      print="REPS"
                      text={entry.reps}
                      onText={(v) => setEntry({ reps: v })}
                      onEnter={log}
                      className="size-[max(9rem,min(20rem,calc(100vw-10rem),33dvh))] md:size-[min(23rem,42dvh,calc(60vw-14.5rem))]"
                    />
                  )}
                  {weighted && (
                    <div inert={Boolean(holding)} className={`w-64 ${holding ? "opacity-0" : ""}`}>
                      <Stepper
                        inputRef={weightField}
                        label={`${ex.bodyweight ? "Added weight" : "Weight"} in ${unit}`}
                        text={entry.weight}
                        step={stepOf(unit)}
                        max={mostOf(unit)}
                        decimal
                        zero={!ex.bodyweight}
                        empty={ex.bodyweight ? "BW" : "–"}
                        under={ex.bodyweight ? `+ ${unit}` : unit}
                        onText={(v) => {
                          setAdding(ex.key);
                          setEntry({ weight: v, kg: undefined });
                        }}
                        onEnter={() => (repsField.current ? repsField.current.focus() : log())}
                      />
                    </div>
                  )}
                </>
              )}
              <div className={`${foot} max-md:w-[calc(100%+2rem)] md:w-full`}>
                {problem}
                {holding ? (
                  <LoadBar label={holding.label} quiet={holding.label !== "Done"} onPress={() => hold.current?.stop()} left={holding.extra ? { Icon: Plus, label: `Add ${holding.extra} s`, short: `${holding.extra} s`, onPress: () => hold.current?.longer() } : undefined} />
                ) : most ? (
                  <LoadBar label={next.label} onPress={leave} />
                ) : (
                  <LoadBar
                    label={timer ? "Start the timer" : entry.drop ? "Log lighter reps" : `Log set ${no}`}
                    onPress={() => (timer ? hold.current?.start() : log())}
                    left={
                      ex.timed
                        ? { Icon: byHand ? Timer : Keyboard, label: byHand ? "Use the timer" : "Type it in", short: byHand ? "Timer" : "Type", onPress: () => setByHand((x) => !x) }
                        : ex.bodyweight && !weighted
                          ? { Icon: Plus, label: "Add weight", short: unit, onPress: addWeight }
                          : undefined
                    }
                    right={next}
                  />
                )}
              </div>
            </div>
          </div>
        </div>
        {windows}
      </>
    );
  }

  // ---- The workout: what is done, and what comes next
  const queue = w.queue.flatMap((k) => byKey.get(k) ?? []);
  const several = muscles.length > 1;
  const only = only0 && several && muscles.includes(only0) ? only0 : null;
  const seen = (e?: Exercise) => !only || e?.muscle === only;
  const doneSeen = blocks.filter((b) => seen(byKey.get(b.key)));
  // The everyday ones, yours and what you have done, the ones you do most first; the rest is behind "All exercises".
  const fresh = exercises
    .filter((e) => seen(e) && !blocks.some((b) => b.key === e.key) && !queue.includes(e) && (!muscles.length || muscles.includes(e.muscle)))
    .filter((e) => COMMON.has(e.name) || isCustomKey(e.key) || sheet?.last[e.key])
    .sort(mostUsed(sheet));
  const side = doneSeen.length > 0;
  const queued = queue.filter(seen);
  const list = [...queued, ...(several && !only ? spread(fresh, muscles) : fresh)].slice(0, Math.max(CARDS, queued.length));
  const again = sheet && !blocks.length && !queue.length ? repeatable(sheet.sessions, muscles, 1)[0] : undefined;
  const at = Math.min(shown, list.length - 1);
  const card = list[at] as Exercise | undefined;
  // One thing to do next: the exercise on the card, then, once there are sets, finishing.
  const main = total
    ? { label: "Finish workout", onPress: () => finish() }
    : !known
      ? { label: failed ? "Save without sets" : "Start", quiet: true, disabled: !failed, onPress: () => finish() }
      : card
        ? { label: "Start", onPress: () => open(card) }
        : { label: "All exercises", onPress: () => setAll(true) };
  const from = (fn: () => void) => () => {
    setWin(null);
    fn();
  };
  return (
    <>
      {top}
      <div className={scroll}>
        {/* With width to spare, today's workout stands on the left (once there is one) and what to do next on the right. On a phone the two sides fall apart into one column. */}
        <div className={`mx-auto flex min-h-full w-full flex-col justify-between gap-4 px-4 md:px-8 md:pt-4 md:pb-10 ${side ? "max-w-[1240px] md:flex-row md:items-start md:justify-start md:gap-10" : "max-w-[960px] md:justify-start md:gap-6"}`}>
          <div className={`contents ${side ? "md:sticky md:top-4 md:flex md:w-[40%] lg:w-[36%] md:shrink-0 md:flex-col md:gap-6" : ""}`}>
            {doneSeen.length > 0 && (
              <ul aria-label="Done today" className="-mx-4 flex shrink-0 gap-3 overflow-x-auto px-4 [scrollbar-width:none] max-md:order-2 md:mx-0 md:flex-col md:gap-1 md:px-0">
                {doneSeen.map((b) => {
                  const e = byKey.get(b.key);
                  const color = e?.color ?? "var(--steel)";
                  return (
                    <li key={b.key} className="shrink-0">
                      <button type="button" disabled={!e} aria-label={`${e?.name ?? "Deleted exercise"}, ${count(setsOf(b.key), "set")}. Open it`} onClick={() => e && open(e)} className="flex w-24 flex-col items-center gap-1.5 rounded-xl transition-colors md:min-h-16 md:w-full md:flex-row md:gap-3 md:px-2 md:text-left md:hover:bg-hover">
                        <span className="shrink-0 rounded-full p-[3px] md:rounded-xl md:p-0.5" style={{ background: color }}>
                          {e ? <ExercisePic ex={e} className="size-17 !rounded-full md:h-11 md:w-16 md:!rounded-[0.6rem]" /> : <span className="block size-17 md:h-11 md:w-16" />}
                        </span>
                        <span className="w-full truncate text-center text-[0.8125rem] font-bold text-ink-variant md:flex-1 md:text-left md:text-[0.9375rem] md:leading-tight md:whitespace-normal md:text-ink">{e?.name ?? "Deleted exercise"}</span>
                        <Tally strokes={strokesOf(b.key)} color={color} height={22} most={10} />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
            <div className={`${foot} ${side ? "max-md:order-4" : "order-4"}`}>
              {problem}
              {offline && (
                <p role="status" className="flex items-center justify-between gap-3 text-sm text-ink-variant">
                  <span className="flex items-center gap-2">
                    <Smartphone className="size-4" aria-hidden /> In this browser only
                  </span>
                  <button type="button" onClick={() => void sync()} className="h-11 px-2 font-bold text-ink underline underline-offset-4">
                    Try again
                  </button>
                </p>
              )}
              <LoadBar {...main} busy={busy && "Saving…"} left={{ Icon: Ellipsis, label: "More: muscles, repeat, say it, rest day", short: "More", onPress: () => setWin({ kind: "more" }) }} right={known ? { Icon: Search, label: "All exercises", short: "All", onPress: () => setAll(true) } : undefined} />
            </div>
          </div>
          <div className={`contents min-w-0 ${side ? "md:flex md:flex-1 md:flex-col md:gap-4" : ""}`}>
            {several && (
              <div className="max-md:order-1">
                <MuscleTabs
                  muscles={muscles}
                  only={only}
                  onPick={(m) => {
                    setOnly(m);
                    setShown(0);
                  }}
                />
              </div>
            )}
            <div className="min-w-0 max-md:order-3">
              {known ? (
                <NextExercises key={`${only}${list.map((e) => e.key).join()}`} list={list} at={at} unit={unit} last={sheet?.last ?? {}} onShow={setShown} onPick={open} />
              ) : failed ? (
                <p className="flex items-center justify-between gap-3 text-sm text-ink-variant">
                  <span className="flex items-center gap-2">
                    <CloudOff className="size-4" aria-hidden /> Sets didn&apos;t load
                  </span>
                  <button type="button" onClick={onRetry} className="h-11 px-2 font-bold text-ink underline underline-offset-4">
                    Try again
                  </button>
                </p>
              ) : (
                <div role="status" aria-label="Loading your sets" className="h-72 animate-pulse rounded-2xl border border-outline-variant" />
              )}
            </div>
          </div>
        </div>
      </div>
      {win?.kind === "more" && (
        <FitWindow title="Workout" onClose={() => setWin(null)}>
          <div className="flex flex-col">
            <WindowRow
              say={`${names(muscles) || "No muscles picked"}. Change muscles`}
              title={muscles.length > 2 ? `${muscleLabel(muscles[0])} + ${muscles.length - 1}` : names(muscles) || "Muscles"}
              left={<PlateDisc muscles={muscles} className="size-9" />}
              onPress={from(() => {
                setHeads("");
                setPage("muscles");
              })}
            />
            {again && <WindowRow say={`Repeat ${names(again.muscles)} from ${dayName(again.day)}`} title={`Repeat ${dayName(again.day)}`} left={<Repeat2 className="size-6" />} onPress={from(() => repeat(again))} />}
            {known && <WindowRow say="Say or paste a workout" title="Say or paste it" left={<MessageSquareText className="size-6" />} onPress={from(() => setSaying(true))} />}
            <WindowRow say="Make it a rest day" title="Rest day" left={<Moon className="size-6" />} onPress={from(() => pickGym(false))} />
            {!total && <WindowRow say="Save without sets" title="Save without sets" left={<Check className="size-6" />} onPress={from(() => finish())} />}
          </div>
        </FitWindow>
      )}
      {windows}
    </>
  );
}

/** Takes turns between the picked muscles, so chest and triceps both show among the first few. */
function spread(list: Exercise[], muscles: Muscle[]): Exercise[] {
  const lanes = muscles.map((m) => list.filter((e) => e.muscle === m));
  const out = new Set<Exercise>();
  for (let i = 0; i < Math.max(0, ...lanes.map((l) => l.length)); i++) lanes.forEach((l) => l[i] && out.add(l[i]));
  return [...out];
}

/** Behind an exercise's name: how it moves, last time, and the best so far. */
function AboutWindow({ ex, aim, unit, last, best, onReps, onRemove, onClose }: { ex: Exercise; aim: number; unit: Unit; last?: DaySheet["last"][string]; best: number; /** Opens the reps a full set has. Not for holds. */ onReps?: () => void; onRemove?: () => void; onClose: () => void }) {
  const row = "flex items-baseline justify-between gap-4 text-sm text-ink-variant";
  const big = "font-display leading-none font-bold text-ink tabular-nums";
  return (
    <FitWindow title={ex.name} onClose={onClose}>
      <ExercisePic ex={ex} move sizes="420px" className="aspect-[3/2] w-full" />
      {ex.like && <p className="text-center text-sm text-ink-variant">Like {ex.like}</p>}
      <div className="flex flex-col gap-3">
        <p className={row}>
          Last time <span className={`${big} text-xl`}>{last ? dayName(last.day) : "Never"}</span>
        </p>
        {last && (
          <ul className="flex flex-wrap gap-x-4 gap-y-2.5">
            {bySet(last.sets).map((x, i) => (
              <li key={i} className="flex flex-col items-center gap-1">
                <RepPlate small parts={x} of={aim} color={ex.color} className="size-12" />
                <span className={`${big} text-lg`}>{x.map((p) => setText(p, unit, ex)).join(" + ")}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
      {best > 0 && (
        <p className={`${row} border-t border-outline-variant pt-4`}>
          {ex.timed ? "Longest hold" : "Best, for one rep"} <span className={`${big} text-3xl`}>{ex.timed ? holdText(best) : `${numText(best, unit)} ${unit}`}</span>
        </p>
      )}
      {onReps && (
        <button type="button" aria-label={`${aim} reps per set. Change it for every exercise`} onClick={onReps} className="flex min-h-12 items-center gap-1.5 border-t border-outline-variant pt-3 text-left text-sm text-ink-variant hover:text-ink">
          <span className="flex-1">Reps per set</span> <span className={`${big} text-[1.375rem]`}>{aim}</span> <ChevronRight className="size-5" aria-hidden />
        </button>
      )}
      {onRemove && <FitButton kind="outline" label="Remove today's sets" say={`Remove today's sets of ${ex.name}`} onPress={onRemove} />}
    </FitWindow>
  );
}

type Done = { sets: number; prs: number; /** Null: nobody weighed in. */ kg: number | null; muscles: Muscle[] };
/** The payoff: today's plate slams onto the week's bar, and the day's numbers. */
function Saved({ day, today, logs, unit, done, onEdit, onClose }: { day: string; today: string; logs: FitLog[]; unit: Unit; done: Done; onEdit: () => void; onClose: () => void }) {
  const reduce = useReducedMotion();
  const week: BarbellDay[] = Array.from({ length: 7 }, (_, i) => addDays(weekStart(day), i)).map((d) => {
    const l = d === day ? { gym: true, muscles: done.muscles } : logs.find((x) => x.day === d);
    return { day: d, muscles: l?.muscles ?? [], state: l?.gym ? "done" : l ? "rest" : "future", isToday: d === today, text: `${dayName(d)}: ${l?.gym ? names(l.muscles) || "gym" : l ? "rest day" : "not logged"}` };
  });
  const land = 0.25 + (week.filter((d) => d.state === "done").length + 2) * 0.11 + 0.5;
  const stats: [string, string, string?][] = [
    ...(done.sets ? [[done.sets === 1 ? "Set" : "Sets", String(done.sets)] as [string, string]] : []),
    ...(done.prs ? [[done.prs === 1 ? "PR" : "PRs", String(done.prs)] as [string, string]] : []),
    ...(done.kg === null ? [] : [["Body weight", fmtWeight(done.kg, unit), unit] as [string, string, string]]),
  ];
  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-x-hidden overflow-y-auto">
      <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center gap-8 px-5 py-8 md:gap-10">
        {/* The bar dips as the plate lands. */}
        <motion.div inert className="w-full max-md:mt-auto" animate={reduce ? undefined : { y: [0, 9, -2, 0] }} transition={{ delay: land, duration: 0.32 }}>
          <WeekBarbell days={week} slam={day} />
        </motion.div>
        <h2 role="status" className="text-center font-display text-5xl leading-none font-bold uppercase">
          Workout saved
        </h2>
        <dl className="flex gap-8">
          {stats.map(([label, v, of]) => (
            <div key={label} className="flex flex-col-reverse items-center gap-1">
              <dt className="text-sm text-ink-variant">{label}</dt>
              <dd className="font-display text-5xl leading-none font-bold tabular-nums">
                {v}
                {of && <span className="ml-1 text-xl text-ink-variant">{of}</span>}
              </dd>
            </div>
          ))}
        </dl>
        <div className="w-full max-w-md max-md:mt-auto">
          <Pair>
            <FitButton kind="outline" label="Edit" onPress={onEdit} />
            <FitButton label="Done" onPress={onClose} />
          </Pair>
        </div>
      </div>
    </div>
  );
}
