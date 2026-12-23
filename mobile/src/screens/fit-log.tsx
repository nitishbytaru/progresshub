import React, { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { StatusBar, ActivityIndicator, Animated, AppState, BackHandler, Keyboard, KeyboardAvoidingView, Pressable, ScrollView, Text, TextInput, Vibration, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Exercise } from '../../../src/lib/fit-exercises';
import { buildBlocks, bySet, inUnit, repeatable, rowGap, rowKg, numText, scoreOf, withoutRow, type DaySheet, type Row, type Session } from '../../../src/lib/fit-sheet';
import { muscleAlert, weightVerdict, type FlowGoal } from '../../../src/lib/fit-mascot';
import { addDays, weekStart, type FitLog } from '../../../src/lib/fit-stats';
import { MUSCLES, fmtWeight, fromKg, isMuscle, muscleLabel, overlaps, parseWeight, unitRange, withArmParts, type Muscle, type Unit } from '../../../src/lib/fit-units';
import { MonthPicker } from '../calendar';
import { localToday, useLoad } from '../data';
import { ExercisePicker } from '../exercise-picker';
import { MAX_BACK, keepAim, keepUnit, loadFitProfile, loadSheet, loadWeights, readAim, readUnit, savedSheet, type Aim } from '../fit-data';
import { Big, ExercisePic, LIBRARY, PLATE, SLAM_MS, SectionHead, SessionBar, Slices, Stamp, Tap, WeekBarbell, goalDir, ownExercises, worksOn } from '../fit-kit';
import { AimSheet, HOLD_CUTS, HoldTimer, SetSheet, Stepper, holdText, lighter, setText, stepOf, type HoldHandle } from '../fit-log-set';
import { Ask, GymStep, ScaleStep } from '../fit-log-steps';
import { ArrowLeft, CalendarDays, Check, ChevronLeft, ChevronRight, Moon, Plus, Repeat2, Scale, X } from '../icons';
import { useReduceMotion } from '../motion';
import { MiniPlates, PlateRack, RepDial, RepPlate } from '../rep-plate';
import { supabase } from '../supabase';
import { STEEL, useTheme } from '../theme';
import { Btn, IconBtn, More, Muted, Rule, Sheet, Stat, useLayout } from '../ui';
import { uuid } from '../uuid';
import { isLive, putWorkout, readCarried, readWorkout, rowIds, syncWorkout, trained, type Entry, type Workout } from '../workout';

const dDay = new Intl.DateTimeFormat('en', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
const dayName = (d: string) => dDay.format(new Date(`${d}T00:00:00Z`));
const names = (ms: Muscle[]) => ms.map(muscleLabel).join(' + ');
/** On a button: at most three names, so they stay readable. */
/** The muscle alert in plain words. */
const headsUp = ({ muscle, kind }: NonNullable<ReturnType<typeof muscleAlert>>) => {
  const m = muscleLabel(muscle);
  return { yesterday: `${m} was trained yesterday`, twice: `${m} was already trained this week`, thrice: `${m} was already trained twice this week`, first: `First ${m.toLowerCase()} session`, comeback: `${m}: first time in two weeks or more` }[kind];
};
const brief = (ms: Muscle[]) => (ms.length > 3 ? `${names(ms.slice(0, 2))} + ${ms.length - 2}` : names(ms));
const s = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`;
/** Exercises offered before "All exercises". */
const TILES = 6;

type Base = { logs: FitLog[]; gymBefore: number; goal: FlowGoal | null; /** Coach's muscles for today. */ plan: Muscle[] };

/** The log window: one day at a time, on its own screen above the tabs. */
export function LogDayScreen() {
  const t = useTheme();
  const navigation = useNavigation<any>();
  const wanted = (useRoute().params as { day?: string } | undefined)?.day;
  const insets = useSafeAreaInsets();
  const { rail, short } = useLayout();
  const today = localToday();
  const [day, setDay] = useState(wanted ?? today);
  const [picking, setPicking] = useState(false);
  const { uid, data, stale } = useLoad('log-base', async (id): Promise<Base> => {
    const [w, profile, week] = await Promise.all([loadWeights(id), loadFitProfile(id), supabase.from('coach_week_plans').select('days').eq('user_id', id).eq('week_start', weekStart(today)).maybeSingle()]);
    const days = (week.data?.days ?? []) as { day: string; muscles?: string[] }[];
    return { ...w, goal: profile?.goal ?? null, plan: (days.find(d => d.day === today)?.muscles ?? []).filter(isMuscle) };
  });
  const first = addDays(today, -MAX_BACK);
  const name = day === today ? 'Today' : day === addDays(today, -1) ? 'Yesterday' : dayName(day);
  const go = (d: string) => { Keyboard.dismiss(); setPicking(false); setDay(d); };
  const arrow = (label: string, off: boolean, to: string, Icon: typeof ChevronLeft) => <View style={{ opacity: off ? 0.3 : 1 }}><IconBtn label={label} onPress={() => !off && go(to)}><Icon size={22} color={t.text} /></IconBtn></View>;
  const [badge, setBadge] = useState<Badge | null>(null);
  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: t.bg, paddingTop: insets.top + (short ? 4 : rail ? 8 : 0), paddingLeft: insets.left, paddingRight: insets.right }}>
      <StatusBar hidden={short} />
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: rail && !short ? 12 : 4 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', flexShrink: 1 }}>
          <Pressable accessibilityRole="button" accessibilityLabel={`${name}. Pick another day`} accessibilityState={{ expanded: picking }} onPress={() => { Keyboard.dismiss(); setPicking(true); }} style={{ minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 1, paddingLeft: 12, paddingRight: 4 }}>
            <Stamp size={28} lines={1}>{name}</Stamp>
            <CalendarDays size={20} color={t.muted} />
          </Pressable>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          {/* Wide and short windows put the weigh-in badge on this row. */}
          {badge ? <View style={{ marginRight: 8 }}><WeightBadge {...badge} /></View> : null}
          {arrow('Day before', day <= first, addDays(day, -1), ChevronLeft)}
          {arrow('Day after', day >= today, addDays(day, 1), ChevronRight)}
          <IconBtn label="Close" onPress={() => navigation.goBack()}><X size={22} color={t.text} /></IconBtn>
        </View>
      </View>
      {picking ? <Sheet title="Pick a day" onClose={() => setPicking(false)}><MonthPicker value={day} min={first} max={today} onPick={go} /></Sheet> : null}
      {data ? (
        <DayLoader key={day} onBadge={setBadge} uid={uid} day={day} today={today} base={data} onClose={() => navigation.goBack()} />
      ) : (
        <View style={{ flex: 1, padding: 24, justifyContent: 'center' }}>{stale ? <Muted style={{ textAlign: 'center' }}>Couldn't load your logs. Check your connection, then open this again.</Muted> : <ActivityIndicator color={t.accent} />}</View>
      )}
    </KeyboardAvoidingView>
  );
}

type Badge = { kg: number | null; unit: Unit; onPress: () => void };
type OnBadge = (b: Badge | null) => void;
type LoaderProps = { onBadge: OnBadge; uid: string; day: string; today: string; base: Base; onClose: () => void };
type Start = { w: Workout | null; unit: Unit; aims: Record<Aim, number>; carried: boolean; round: number };
/** Reads the phone's copy first, then the day's sets. With a slow or no signal, what this phone saw last fills in. */
function DayLoader({ onBadge, uid, day, today, base, onClose }: LoaderProps) {
  const [start, setStart] = useState<Start | null>(null);
  const [got, setGot] = useState<{ sheet: DaySheet; /** Its sets are really this day's. */ sure: boolean } | null>(null);
  const [failed, setFailed] = useState(false);
  const [round, setRound] = useState(0);
  // What this screen saved itself, so "Edit" starts from it without another trip.
  const [mine, setMine] = useState<FitLog | null>(null);
  useEffect(() => {
    let live = true;
    setFailed(false);
    Promise.all([readWorkout(uid, day), readUnit(), readAim('reps'), readAim('hold'), readCarried(uid)]).then(([w, unit, reps, hold, carried]) => {
      if (!live) return;
      // A workout left hours ago opens on its list, not in the middle of an exercise.
      const kept = w && { ...w, ...(!isLive(w) && { cur: null }), ...(w.unit !== unit && { unit, blocks: inUnit(w.blocks, w.unit, unit), entries: {} }) };
      setStart({ w: kept, unit, aims: { reps, hold }, carried: carried.includes(day), round });
    });
    const fromPhone = () => savedSheet(uid, day).then(x => live && x && setGot(now => now ?? { sheet: x.sheet, sure: x.sameDay }));
    const slow = setTimeout(fromPhone, 800);
    loadSheet(uid, day).then(sheet => { if (live) setGot({ sheet, sure: true }); }, () => { fromPhone(); if (live) setFailed(true); }).finally(() => clearTimeout(slow));
    return () => {
      live = false;
      clearTimeout(slow);
    };
  }, [uid, day, round]);
  const logs = useMemo(() => (mine ? [mine, ...base.logs.filter(l => l.day !== mine.day)] : base.logs), [mine, base.logs]);
  if (!start) return null;
  return (
    <LogDay
      key={start.round}
      onBadge={onBadge}
      uid={uid}
      day={day}
      today={today}
      logs={logs}
      gymBefore={base.gymBefore}
      goal={base.goal}
      plan={day === today ? base.plan : []}
      start={start}
      sheet={got?.sheet ?? null}
      sure={got?.sure ?? false}
      failed={failed}
      onRetry={() => { setStart(null); setGot(null); setRound(r => r + 1); }}
      onSaved={setMine}
      onClose={onClose}
    />
  );
}

type DayProps = {
  onBadge: OnBadge;
  uid: string; day: string; today: string; logs: FitLog[]; gymBefore: number; goal: FlowGoal | null; plan: Muscle[];
  start: Start; sheet: DaySheet | null; sure: boolean; failed: boolean;
  onRetry: () => void; onSaved: (l: FitLog) => void; onClose: () => void;
};

/**
 * One day, filled in while you train. Gym or rest; rest is saved and closes at once. Then the muscles, and from there one
 * exercise at a time: it stays on the screen, each set is logged as it is done, and the list comes back for the next one.
 * Weight is a badge that can be tapped at any point. Everything is on the phone at once and on the server after each exercise.
 */
function LogDay({ onBadge, uid, day, today, logs, gymBefore, goal, plan, start, sheet, sure, failed, onRetry, onSaved, onClose }: DayProps) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { width: screenW, height: screenH, rail, short, tall, wide } = useLayout();
  const side = short || wide;
  const saved = useMemo(() => logs.find(l => l.day === day) ?? null, [logs, day]);
  const prev = useMemo(() => logs.filter(l => l.day < day).sort((a, b) => b.day.localeCompare(a.day))[0] ?? null, [logs, day]);
  const after = useMemo(() => logs.filter(l => l.day > day).sort((a, b) => a.day.localeCompare(b.day))[0] ?? null, [logs, day]);
  const carry = saved?.kg ?? prev?.kg ?? after?.kg ?? null;

  const [unit, setUnit] = useState(start.unit);
  const [aims, setAims] = useState(start.aims);
  const [w, setW] = useState(start.w);
  const [page, setPage] = useState<'ask' | 'muscles' | 'session'>(() => {
    const gym = start.w?.gym ?? saved?.gym;
    return !gym ? 'ask' : start.w && !start.w.muscles.length && !start.w.blocks.length ? 'muscles' : 'session';
  });
  /** Worth knowing about the muscle just picked: trained yesterday, or often this week. */
  const [heads, setHeads] = useState('');
  const [window, setWindow] = useState<Window | null>(null);
  const [all, setAll] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [offline, setOffline] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [holding, setHolding] = useState(false);
  const [byHand, setByHand] = useState(day !== today);
  const [undo, setUndo] = useState<{ text: string; w: Workout } | null>(null);
  const [done, setDone] = useState<Done | null>(null);
  const hold = useRef<HoldHandle | null>(null);
  const weightField = useRef<React.ComponentRef<typeof TextInput>>(null);
  const repsField = useRef<React.ComponentRef<typeof TextInput>>(null);

  const own = useMemo(() => ownExercises(sheet?.custom ?? w?.own ?? []), [sheet, w?.own]);
  const exercises = useMemo(() => [...LIBRARY, ...own], [own]);
  const byKey = useMemo(() => new Map(exercises.map(e => [e.key, e])), [exercises]);
  const blocks = useMemo(() => (sheet ? buildBlocks(sheet, w, unit) : w?.blocks ?? []).filter(b => b.rows.length), [sheet, w, unit]);
  const muscles = w?.muscles ?? saved?.muscles ?? [];
  // A saved gym day whose sets didn't load must not get new ones next to them: they would be numbered from 1 again.
  const known = sure || !saved?.gym || Boolean(w?.blocks.length);

  // ---- One change at a time, on the phone before anything else
  const latest = useRef(w);
  /** The day as it stands, with everything on screen in it. */
  const current = (): Workout => {
    const x = latest.current;
    const kept = saved?.gym ? saved.muscles : [];
    return x
      ? { ...x, blocks: sheet ? buildBlocks(sheet, x, x.unit).filter(b => b.rows.length) : x.blocks, carry, own: sheet?.custom ?? x.own }
      : { day, at: 0, rev: '', unit, gym: saved?.gym ?? null, muscles: kept, kept, blocks, removed: [], queue: [], kg: null, carry, own: sheet?.custom ?? [], cur: null, entries: {}, short: null, live: day === today, open: true, pending: false };
  };
  const update = (fn: (x: Workout) => Partial<Workout>) => {
    const now = current();
    const next = { ...now, ...fn(now), at: Date.now(), rev: uuid(), pending: true };
    latest.current = next;
    setW(next);
    setNote(null);
    putWorkout(uid, next);
    return next;
  };
  const sync = useCallback(async () => {
    const wrong = await syncWorkout(uid, day);
    setOffline(wrong);
    return wrong;
  }, [uid, day]);
  useEffect(() => {
    const sub = AppState.addEventListener('change', state => { if (state !== 'active') syncWorkout(uid, day); });
    return () => { sub.remove(); syncWorkout(uid, day); };
  }, [uid, day]);
  useEffect(() => {
    if (!undo) return;
    const timer = setTimeout(() => setUndo(null), 7000);
    return () => clearTimeout(timer);
  }, [undo]);

  const ex = page === 'session' && w?.cur ? byKey.get(w.cur) : undefined;
  const block = ex && blocks.find(b => b.key === ex.key);
  const last = ex && sheet?.last[ex.key];
  const best = (ex && sheet?.bests[ex.key]) ?? 0;
  const rowsOf = (key: string) => blocks.find(b => b.key === key)?.rows ?? [];
  const setsOf = (key: string) => bySet(rowsOf(key)).length;
  /** Better than ever before, and than the sets before it today: doing it again isn't another record. */
  const isPr = (key: string, r: Row) => {
    const score = (x: Row) => scoreOf(rowKg(x, unit), Number(x.reps), byKey.get(key)?.timed);
    const rows = rowsOf(key);
    const b = sheet?.bests[key] ?? 0;
    return b > 0 && score(r) > b && rows.slice(0, rows.findIndex(x => x.id === r.id)).every(x => score(x) < score(r));
  };
  const onBar = blocks.flatMap(b => b.rows.map(r => ({ id: r.id, day, exercise_key: b.key, muscle: byKey.get(b.key)?.muscle ?? ('chest' as Muscle), set_no: 1, reps: Number(r.reps), weight_kg: rowKg(r, unit) })));
  const total = blocks.reduce((n, b) => n + bySet(b.rows).length, 0);
  const colorOf = useCallback((key: string) => byKey.get(key)?.color ?? STEEL, [byKey]);

  // ---- Weight
  const weighedKg = w?.kg ?? (saved && !start.carried ? saved.kg : null);
  const switchUnit = (u: Unit) => {
    if (u === unit) return;
    if (latest.current) update(x => ({ unit: u, blocks: inUnit(x.blocks, unit, u), entries: {} }));
    setUnit(u);
    keepUnit(u);
  };

  // ---- Gym or rest
  const gymDay = gymBefore + logs.filter(l => l.gym && l.day < day).length + 1;
  const rest = async (kg?: number) => {
    update(x => ({ gym: false, muscles: [], blocks: [], queue: [], entries: {}, cur: null, short: null, open: false, removed: [...x.removed, ...x.blocks.flatMap(b => b.rows.flatMap(r => rowIds(b.key, r)))], ...(kg !== undefined && { kg }) }));
    setWindow(null);
    setBusy(true);
    // No signal: it is on the phone, and goes out by itself later.
    await Promise.race([sync(), new Promise<void>(ok => setTimeout(ok, 2500))]);
    onClose();
  };
  const pickGym = (g: boolean) => {
    if (g) {
      update(() => ({ gym: true, open: true, live: day === today }));
      return setPage('muscles');
    }
    if (saved && !saved.gym && !w) return onClose();
    // Unseen sets would stay behind on a rest day.
    if (!known) return setNote("Your sets haven't loaded yet. Try again in a moment.");
    if (total) return setWindow({ kind: 'rest' });
    if (carry === null) return setWindow({ kind: 'weight', then: rest });
    rest();
  };

  // ---- Muscles
  const toggle = (m: Muscle) => {
    const on = muscles.includes(m);
    update(() => ({ muscles: on ? muscles.filter(x => x !== m) : [...muscles, m] }));
    const found = on ? null : muscleAlert(m === 'arms' ? logs.map(l => (worksOn(l.muscles, m) ? { ...l, muscles: [...new Set([...l.muscles, m])] } : l)) : logs, day, m);
    setHeads(found ? headsUp(found) : '');
  };
  const withMuscles = (now: Muscle[], add: Muscle[]) => [...now, ...add.filter(m => !overlaps(now, m))];

  // ---- One exercise
  const open = (e: Exercise) => {
    hold.current?.stop();
    Keyboard.dismiss();
    update(x => ({ cur: e.key, gym: true, muscles: withMuscles(x.muscles, [e.muscle]), short: x.short?.key === e.key ? x.short : null }));
    setAll(false);
    setUndo(null);
    setPage('session');
  };
  /** What the next set starts from: the weight you just used, or last time's first; the reps you aim for. */
  const planned = (e: Exercise): Entry => {
    // The heavier part of the last set, not the lighter reps that finished it.
    const before = bySet(rowsOf(e.key)).at(-1)?.[0];
    const was = sheet?.last[e.key]?.sets[0];
    return { reps: String(e.timed ? aims.hold : aims.reps), ...(before ? { weight: before.weight, kg: before.kg } : was?.kg ? { weight: numText(was.kg, unit), kg: was.kg } : { weight: '' }) };
  };
  const entry = ex ? w?.entries[ex.key] ?? planned(ex) : null;
  const setEntry = (patch: Partial<Entry> | null) => ex && update(x => {
    const { [ex.key]: now, ...others } = x.entries;
    return { entries: patch ? { ...others, [ex.key]: { ...(now ?? planned(ex)), ...patch } } : others };
  });
  const logSet = (sec?: number): boolean => {
    if (!ex || !entry) return false;
    const row: Row = { ...entry, ...(sec !== undefined && { reps: String(sec) }), id: uuid(), done: true };
    const gap = rowGap(row, unit, ex.bodyweight, ex.timed);
    if (gap) {
      setNote(gap === 'weight' ? 'How heavy?' : ex.timed ? 'How many seconds?' : 'Reps must be 1 to 100.');
      (gap === 'weight' ? weightField : repsField).current?.focus();
      return false;
    }
    Keyboard.dismiss();
    update(x => {
      const rows = [...(x.blocks.find(b => b.key === ex.key)?.rows ?? []), row];
      const entries = { ...x.entries };
      delete entries[ex.key];
      const did = bySet(rows).at(-1)!.reduce((n, r) => n + Number(r.reps), 0);
      const left = aims.reps - did;
      return {
        blocks: x.blocks.some(b => b.key === ex.key) ? x.blocks.map(b => (b.key === ex.key ? { ...b, rows } : b)) : [...x.blocks, { key: ex.key, rows }],
        entries,
        queue: x.queue.filter(k => k !== ex.key),
        short: !ex.timed && left > 0 && rowKg(row, unit) > 0 ? { key: ex.key, left } : null,
      };
    });
    setUndo(null);
    return true;
  };
  const drop = () => {
    const from = ex && rowsOf(ex.key).at(-1);
    if (from && w?.short) setEntry({ weight: String(lighter(fromKg(rowKg(from, unit), unit), unit)), kg: undefined, reps: String(w.short.left), drop: true });
  };
  /** Rows taken off or shortened: their database rows go too. Rows still there are never deleted (syncWorkout). */
  const setRows = (key: string, fn: (rows: Row[]) => Row[]) => update(x => ({
    blocks: x.blocks.map(b => (b.key === key ? { ...b, rows: fn(b.rows) } : b)).filter(b => b.rows.length),
    removed: [...x.removed, ...(x.blocks.find(b => b.key === key)?.rows ?? []).flatMap(r => rowIds(key, r))],
    short: null,
  }));
  const takeOff = (text: string, key: string, fn: (rows: Row[]) => Row[]) => {
    const before = current();
    setRows(key, fn);
    setWindow(null);
    setUndo({ text, w: before });
  };
  /** Away from the exercise. Numbers typed but not logged are asked about, never dropped in silence. */
  const leave = () => {
    hold.current?.stop();
    Keyboard.dismiss();
    if (ex && entry && latest.current?.entries[ex.key]) return setWindow({ kind: 'unlogged' });
    update(() => ({ cur: null, short: null }));
    setUndo(null);
    sync();
  };

  // Android's back button walks out the way you came in; the workout itself stays open.
  const back = useRef<() => boolean>(() => false);
  back.current = () => {
    if (all) setAll(false);
    else if (ex) leave();
    else if (page === 'muscles' && !done) setPage(total ? 'session' : 'ask');
    else return false;
    return true;
  };
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => back.current());
    return () => sub.remove();
  }, []);

  // ---- The whole workout
  const repeat = (x: Session) => update(now => ({ muscles: withMuscles(now.muscles, x.muscles), queue: x.exercises.map(e => e.key).filter(k => !now.blocks.some(b => b.key === k)) }));
  const finish = async (keep?: { kept?: Muscle[]; muscles?: Muscle[] }) => {
    setWindow(null);
    const now = { ...current(), ...(keep?.kept && { kept: keep.kept }), ...(keep?.muscles && { muscles: keep.muscles }) };
    if (now.kg === null && carry === null) return setWindow({ kind: 'weight', then: kg => { update(() => ({ kg })); finish(keep); } });
    const { list, empty } = trained(now);
    if (empty.length) return setWindow({ kind: 'empty', muscles: empty });
    update(() => ({ ...now, gym: true, muscles: list, open: false, cur: null, queue: [], entries: {}, short: null }));
    const kg = now.kg ?? weighedKg;
    onSaved({ day, kg: now.kg ?? carry ?? 0, gym: true, muscles: list });
    setDone({ sets: onBar, count: total, prs: blocks.reduce((n, b) => n + b.rows.filter(r => isPr(b.key, r)).length, 0), kg, gym: true, muscles: list });
    sync();
  };

  // ---- What is on the screen
  const inHead = rail && !done && !all && (page !== 'ask' || (w?.gym ?? saved?.gym ?? null) !== null);
  useEffect(() => {
    onBadge(inHead ? { kg: weighedKg, unit, onPress: () => { Keyboard.dismiss(); setWindow({ kind: 'weight' }); } } : null);
    return () => onBadge(null);
  }, [inHead, weighedKg, unit, onBadge]);
  const badge = <WeightBadge kg={weighedKg} unit={unit} onPress={() => { Keyboard.dismiss(); setWindow({ kind: 'weight' }); }} />;
  /** Buttons, with an undo or a problem above them. A bar at the foot of a phone; inside the page (`inline`) where there is room. */
  const bottom = (children: ReactNode, inline = rail) => (
    <View style={inline ? { gap: 8, width: '100%', maxWidth: 440, alignSelf: 'center' } : { gap: 8, paddingHorizontal: 16, paddingTop: 10, paddingBottom: 12 + insets.bottom, borderTopWidth: 1, borderColor: t.line }}>
      {undo ? (
        <View accessibilityLiveRegion="polite" style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View style={{ flex: 1 }}><Muted>{undo.text}</Muted></View>
          <Link label="Undo" onPress={() => { const was = undo.w; update(() => ({ blocks: was.blocks, removed: was.removed, entries: was.entries, short: was.short })); setUndo(null); }} />
        </View>
      ) : null}
      {note ? <Text accessibilityRole="alert" accessibilityLiveRegion="assertive" style={{ color: t.text, fontFamily: t.bold, fontSize: 14, lineHeight: 20 }}>{note}</Text> : null}
      {children}
    </View>
  );
  const windows = (
    <Windows
      window={window} unit={unit} ex={ex} entry={entry} carry={carry} prev={prev} goal={goal} weighedKg={weighedKg} aims={aims} total={total}
      last={last} best={best} hasSets={Boolean(block)}
      onUnit={switchUnit}
      onClose={() => setWindow(null)}
      onWeigh={kg => { const then = window?.kind === 'weight' ? window.then : undefined; setWindow(null); if (then) return then(kg); update(() => ({ kg })); sync(); }}
      onAim={(a, n) => { setAims(x => ({ ...x, [a]: n })); keepAim(a, n); if (ex && latest.current?.entries[ex.key] && !entry?.drop) setEntry({ reps: String(n) }); }}
      onRest={() => (carry === null ? setWindow({ kind: 'weight', then: rest }) : rest())}
      onSaveSet={rows => { if (window?.kind !== 'set' || !ex) return; const ids = new Set(window.rows.map(r => r.id)); setRows(ex.key, all0 => all0.flatMap(r => (r.id === window.rows[0].id ? rows : ids.has(r.id) ? [] : [r]))); setWindow(null); }}
      onRemoveSet={() => { if (window?.kind === 'set' && ex) { const ids = window.rows.map(r => r.id); takeOff('Set removed', ex.key, rows => ids.reduceRight((rs, id) => withoutRow(rs, id), rows)); } }}
      onRemoveExercise={() => ex && takeOff(`${ex.name} removed`, ex.key, () => [])}
      onLogIt={() => { setWindow(null); if (logSet()) leave(); }}
      onLeaveIt={() => { setEntry(null); setWindow(null); leave(); }}
      onEmpty={did => { if (window?.kind !== 'empty') return; const now = current(); if (did) finish({ kept: [...now.kept, ...window.muscles] }); else finish({ muscles: now.muscles.filter(m => !window.muscles.includes(m)) }); }}
    />
  );

  const pad = rail && !short ? 24 : 16;
  if (done) return <Saved day={day} today={today} logs={logs} unit={unit} done={done} offline={offline} onRetry={sync} onEdit={onRetry} onClose={onClose} />;

  if (all) {
    return <ExercisePicker all={exercises} unit={unit} muscles={muscles} last={sheet?.last ?? {}} sets={new Map(blocks.map(b => [b.key, setsOf(b.key)]))} onPick={open} onDone={() => setAll(false)} bottom={insets.bottom} />;
  }

  if (page === 'ask') {
    const answered = w?.gym ?? saved?.gym ?? null;
    return (
      <View key="ask" style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ flexGrow: 1, gap: short ? 12 : 20, justifyContent: rail && !short ? 'center' : 'flex-start', width: '100%', maxWidth: 1000, alignSelf: 'center', padding: pad, paddingTop: short ? 4 : pad, paddingBottom: 24 + insets.bottom }}>
          <Ask title={day === today ? 'Gym or rest today?' : 'Gym or rest?'} />
          <GymStep gym={answered} gymDay={gymDay} onPick={g => !busy && pickGym(g)} />
          {busy ? <ActivityIndicator accessibilityLabel="Saving" color={t.accent} /> : answered !== null && !rail ? <View style={{ alignItems: 'center' }}>{badge}</View> : null}
        </ScrollView>
        {windows}
      </View>
    );
  }

  if (page === 'muscles') {
    const disc = short ? 62 : rail ? 120 : 66;
    const coach = plan.length && !plan.every(m => muscles.includes(m)) ? plan : null;
    const go = <Btn kind={muscles.length ? 'primary' : 'outline'} label={muscles.length ? (total ? 'Done' : 'Start') : 'Skip'} accessibilityLabel={muscles.length ? 'Start with these muscles' : 'Skip muscles'} onPress={() => setPage('session')} />;
    return (
      <View key="muscles" style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ flexGrow: 1, gap: short ? 12 : rail ? 32 : 16, justifyContent: rail && !short ? 'center' : 'flex-start', paddingBottom: 16 + (rail ? insets.bottom : 0), width: '100%', maxWidth: 960, alignSelf: 'center' }}>
          {rail ? null : <View style={{ paddingHorizontal: 16, alignItems: 'flex-end' }}>{badge}</View>}
          <View style={{ paddingHorizontal: 16 }}><Ask title="What are you training?" line={heads || 'Pick all that apply'} /></View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 10, paddingHorizontal: 16 }}>
            {MUSCLES.map(m => {
              const on = muscles.includes(m);
              const fill = PLATE[m].fill;
              return (
                <Tap key={m} role="checkbox" on={on} label={muscleLabel(m)} onPress={() => toggle(m)} style={{ width: short ? '12.5%' : '25%', minHeight: disc + 34 }}>
                  <View style={{ alignItems: 'center', gap: 7, paddingVertical: rail && !short ? 14 : 6 }}>
                    <View style={{ width: disc, height: disc, borderRadius: disc / 2, borderWidth: Math.round(disc / 11), alignItems: 'center', justifyContent: 'center', borderColor: fill, backgroundColor: on ? fill : 'transparent' }}>{on ? <Check size={28} color={PLATE[m].ink} strokeWidth={3.5} /> : <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: STEEL }} />}</View>
                    <Text maxFontSizeMultiplier={1.2} style={{ color: on ? t.text : t.muted, fontFamily: t.bold, fontSize: rail && !short ? 17 : 13 }}>{muscleLabel(m)}</Text>
                  </View>
                </Tap>
              );
            })}
          </View>
          {coach ? (
            <View style={{ paddingHorizontal: 16 }}>
              <RowCard label={`Coach's plan for today: ${names(coach)}`} onPress={() => update(() => ({ muscles: withMuscles(muscles, coach) }))} left={<Slices muscles={coach} size={40} />} title={brief(coach)} line="Coach's plan" right={<Plus size={20} color={t.text} />} />
            </View>
          ) : null}
          {rail ? <View style={{ paddingHorizontal: 16 }}>{bottom(go)}</View> : null}
        </ScrollView>
        {rail ? null : bottom(go)}
        {windows}
      </View>
    );
  }

  if (ex && entry) {
    const sets = bySet(block?.rows ?? []);
    const no = entry.drop ? sets.length : sets.length + 1;
    const aim = ex.timed ? aims.hold : aims.reps;
    // As large as the screen allows, so the thumb has room to turn it.
    const dial = short ? Math.round(Math.max(150, Math.min(250, screenH * 0.58))) : rail ? Math.round(Math.min(380, screenW * 0.42, screenH * 0.42)) : Math.round(Math.max(170, Math.min(250, screenW * 0.6, screenH * 0.27)));
    const others = [...blocks.map(b => b.key), ...(w?.queue ?? [])].filter((k, i, a) => k !== ex.key && a.indexOf(k) === i && byKey.has(k));
    const weighted = !ex.bodyweight || entry.weight !== '';
    const timer = ex.timed && !byHand;
    const reps = Number(entry.reps) || 0;
    const aside = { pointerEvents: holding ? ('none' as const) : ('auto' as const), importantForAccessibility: holding ? ('no-hide-descendants' as const) : ('auto' as const) };
    const small = sets.length > 0 || timer;
    const addWeight = () => setEntry({ weight: numText(Math.max(...(last?.sets ?? []).map(x => x.kg), 0), unit) === '0' ? String(unit === 'lb' ? 10 : 5) : numText(Math.max(...(last?.sets ?? []).map(x => x.kg)), unit), kg: undefined });
    const weight = <Stepper inputRef={weightField} label={`${ex.bodyweight ? 'Added weight' : 'Weight'} in ${unit}`} text={entry.weight} step={stepOf(unit)} max={unit === 'lb' ? 1320 : 600} decimal empty={ex.bodyweight ? 'BW' : '–'} under={<Muted>{ex.bodyweight ? `+ ${unit}` : unit}</Muted>} onText={v => setEntry({ weight: v, kg: undefined })} />;
    const photo = short ? 96 : rail ? (small ? 200 : 260) : small ? 108 : 156;
    const actions = (
      <View style={{ flexDirection: rail ? 'column-reverse' : 'row', gap: 8 }}>
        <View style={{ flex: rail ? undefined : 1 }}><Btn kind={timer && sets.length ? 'primary' : 'outline'} label={sets.length ? 'Next exercise' : 'Other exercise'} onPress={leave} /></View>
        {timer || sets.length >= 30 ? null : <View style={{ flex: rail ? undefined : 1 }}><Btn label={entry.drop ? 'Log lighter reps' : `Log set ${no}`} onPress={() => { if (logSet()) Vibration.vibrate(12); }} /></View>}
      </View>
    );
    // Three pieces: the exercise with its rack, the plate you turn, and the weight with the buttons. Under each other on a
    // phone, beside each other when there is width. The pieces stay the same ones, so a running hold survives a rotation.
    return (
      <View key="set" style={{ flex: 1 }}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1, flexDirection: side ? 'row' : 'column', alignItems: side ? 'center' : 'stretch', gap: side ? 0 : 14, paddingBottom: rail ? 12 + insets.bottom : 14, justifyContent: side || tall ? 'center' : 'flex-start' }}>
          <View style={{ width: short ? '34%' : wide ? '40%' : '100%', gap: rail && !short ? 24 : 14, alignSelf: side ? 'flex-start' : 'center', maxWidth: rail ? 640 : undefined }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 4, paddingRight: 16 }}>
            <IconBtn label="Back to the workout" onPress={leave}><ArrowLeft size={22} color={t.text} /></IconBtn>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }} style={{ flex: 1 }}>
              {others.map(k => (
                <Pressable key={k} accessibilityRole="button" accessibilityLabel={`Switch to ${byKey.get(k)!.name}, ${s(setsOf(k), 'set')} done`} onPress={() => open(byKey.get(k)!)} style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }}>
                  <View style={{ borderRadius: 23, borderWidth: 2, borderColor: setsOf(k) ? colorOf(k) : t.line }}><ExercisePic ex={byKey.get(k)!} width={40} height={40} round /></View>
                </Pressable>
              ))}
            </ScrollView>
            {rail ? null : badge}
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel={`${ex.name}. ${last ? `Last time ${last.sets.map(x => setText(x, unit, ex.timed)).join(', ')}. ` : ''}Show how it moves and your best`} onPress={() => { Keyboard.dismiss(); setWindow({ kind: 'about' }); }} android_ripple={{ color: t.soft }} style={{ marginHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            {/* Larger until the first set is in, then the rack needs the room. */}
            <View style={{ alignSelf: 'flex-start', padding: 3, borderRadius: 11, backgroundColor: ex.color }}><ExercisePic ex={ex} width={photo} height={Math.round(photo / 1.5)} move /></View>
            <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center' }}><View style={{ flex: 1, gap: 4 }}>
              <Stamp header size={rail && !short ? 36 : 26} lines={2}>{ex.name}</Stamp>
              {last ? <Muted lines={1}>{`Last ${setText(last.sets[0], unit, ex.timed)}`}</Muted> : null}
            </View>
            <More /></View>
          </Pressable>
          {sets.length ? (
            <PlateRack
              of={aim} cuts={ex.timed ? HOLD_CUTS : undefined} color={ex.color}
              sets={sets.map((rows, k) => {
                const parts = rows.map(x => ({ reps: Number(x.reps), kg: rowKg(x, unit) }));
                const lines = parts.map(x => setText(x, unit, ex.timed));
                const pr = rows.some(x => isPr(ex.key, x));
                return { id: rows[0].id, parts, lines, pr, label: `${ex.name}, set ${k + 1}: ${lines.join(' + ')}${pr ? ', new record' : ''}. Change it`, onPress: () => { Keyboard.dismiss(); setWindow({ kind: 'set', no: k + 1, rows }); } };
              })}
              offer={w?.short?.key === ex.key && !entry.drop ? { label: `Finish ${w.short.left} ${w.short.left === 1 ? 'rep' : 'reps'} lighter`, onPress: drop } : undefined}
            />
          ) : null}
          </View>
          <View style={{ width: short ? '66%' : wide ? '55%' : '100%', maxWidth: wide ? 560 : tall ? 640 : undefined, alignSelf: short ? 'flex-start' : 'center', marginTop: rail ? 0 : 'auto', marginBottom: timer && !rail ? 'auto' : 0, gap: rail && !short ? 20 : 8, paddingLeft: short ? 8 : 16, paddingRight: 16, flexDirection: short ? 'row' : 'column', alignItems: short ? 'center' : 'stretch', justifyContent: 'center' }}>
          <View style={{ gap: 8, width: short ? '62%' : '100%' }}>
            {timer ? (
              <>
                {weighted && !rail ? <View style={{ alignSelf: 'center', width: 230 }}>{weight}</View> : null}
                <HoldTimer target={Math.max(1, reps)} color={ex.color} handle={hold} onRun={setHolding} onLog={sec => { logSet(sec); }} onLonger={sec => setRows(ex.key, rows => rows.map((r, i) => (i === rows.length - 1 ? { ...r, reps: String(sec) } : r)))} onTarget={() => setWindow({ kind: 'aim', aim: 'hold' })} />
              </>
            ) : (
              <>
                <View style={{ minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                  <Stamp size={28}>{entry.drop ? `Set ${no}, lighter` : `Set ${no}`}</Stamp>
                  {entry.drop ? <Link label="Skip" onPress={() => setEntry(null)} /> : ex.timed ? null : (
                    <Pressable accessibilityRole="button" accessibilityLabel={`${aims.reps} reps per set. Change it for every exercise`} onPress={() => { Keyboard.dismiss(); setWindow({ kind: 'aim', aim: 'reps' }); }} style={{ minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 2 }}>
                      <Muted>{`of ${aims.reps} reps`}</Muted><ChevronRight size={16} color={t.muted} />
                    </Pressable>
                  )}
                </View>
                {ex.timed ? (
                  <Stepper inputRef={repsField} label="Seconds" text={entry.reps} step={5} max={3600} onText={v => setEntry({ reps: v })} under={<Muted>seconds</Muted>} />
                ) : (
                  <RepDial key={`${ex.key}-${no}-${entry.drop ? 'drop' : ''}`} inputRef={repsField} size={dial} color={ex.color} aim={aims.reps} before={entry.drop ? (sets.at(-1) ?? []).map(x => ({ reps: Number(x.reps), kg: rowKg(x, unit) })) : []} kg={rowKg(entry, unit)} label="Reps" print={rowKg(entry, unit) > 0 ? `${numText(rowKg(entry, unit), unit)} ${unit}`.toUpperCase() : undefined} text={entry.reps} onText={v => setEntry({ reps: v })} />
                )}
                {weighted && !rail ? <View style={{ alignSelf: 'center', width: 250 }}>{weight}</View> : null}
              </>
            )}
          </View>
          <View style={{ gap: 8, width: short ? '38%' : '100%', paddingLeft: short ? 12 : 0 }}>
            {weighted && rail ? <View {...aside} style={{ alignSelf: 'center', width: '100%', maxWidth: 250, opacity: holding ? 0 : 1 }}>{weight}</View> : null}
            {/* Out of sight during a hold, but still taking its room, so the ring stays where it is. */}
            {ex.bodyweight ? (
              <View {...aside} style={{ minHeight: 48, flexDirection: 'row', justifyContent: 'center', gap: 8, opacity: holding ? 0 : 1 }}>
                {ex.bodyweight && !weighted ? <Link label="Add weight" onPress={addWeight} /> : null}
                {ex.timed ? <Link label={byHand ? 'Use the timer' : 'Type it in'} onPress={() => setByHand(x => !x)} /> : null}
              </View>
            ) : null}
            {rail ? <View {...aside} style={{ opacity: holding ? 0 : 1 }}>{bottom(actions)}</View> : null}
          </View>
          </View>
        </ScrollView>
        {rail ? null : <View {...aside} style={{ opacity: holding ? 0 : 1 }}>{bottom(actions)}</View>}
        {windows}
      </View>
    );
  }

  // ---- The workout: what is done, and what comes next
  const queue = (w?.queue ?? []).flatMap(k => byKey.get(k) ?? []);
  const lastDay = (e: Exercise) => sheet?.last[e.key]?.day ?? '';
  const pool = exercises.filter(e => !blocks.some(b => b.key === e.key) && !queue.includes(e) && (!muscles.length || withArmParts(muscles).includes(e.muscle)));
  const fresh = [...pool].sort((a, b) => lastDay(b).localeCompare(lastDay(a)));
  const next = [...queue, ...(muscles.length > 1 ? spread(fresh, muscles) : fresh)].slice(0, Math.max(TILES, queue.length));
  const again = sheet && !blocks.length && !queue.length ? repeatable(sheet.sessions, withArmParts(muscles), 1)[0] : undefined;
  const finishBar = bottom(
    <>
          {offline && w?.pending !== false ? <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}><View style={{ flex: 1 }}><Muted>{carry === null && w?.kg == null ? 'Weigh in to save this' : 'No signal. Kept on this phone.'}</Muted></View>{carry === null && w?.kg == null ? null : <Link label="Try again" onPress={sync} />}</View> : null}
          <Btn kind={total ? 'primary' : 'outline'} label={total ? 'Finish workout' : 'Save without sets'} onPress={() => finish()} />
        </>,
  );
  return (
    <View key="session" style={{ flex: 1 }}>
      {/* With width to spare, today's workout stands on the left and what to do next on the right. */}
      <ScrollView contentContainerStyle={{ flexGrow: 1, flexDirection: side ? 'row' : 'column', gap: side ? 0 : 18, paddingHorizontal: side ? pad - 12 : pad, paddingBottom: 18 + (rail ? insets.bottom : 0) }}>
        <View style={{ gap: 18, width: short ? '40%' : side ? '36%' : '100%', paddingHorizontal: side ? 12 : 0 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <Pressable accessibilityRole="button" accessibilityLabel={`${names(muscles) || 'No muscles picked'}. Change muscles`} onPress={() => { setHeads(''); setPage('muscles'); }} android_ripple={{ color: t.soft }} style={{ flexShrink: 1, minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Slices muscles={muscles} size={34} />
            <View style={{ flexShrink: 1 }}><Stamp size={22} lines={1}>{muscles.length > 2 ? `${muscleLabel(muscles[0])} + ${muscles.length - 1}` : names(muscles) || 'Muscles'}</Stamp></View>
            <More />
          </Pressable>
          {rail ? null : badge}
        </View>
        {total ? (
          <View style={{ gap: 6 }}>
            <SessionBar sets={onBar} colorOf={colorOf} />
            {blocks.map(b => {
              const e = byKey.get(b.key);
              const sets = bySet(b.rows);
              return (
                <Pressable key={b.key} accessibilityRole="button" accessibilityLabel={`${e?.name ?? 'Deleted exercise'}, ${s(sets.length, 'set')}. Open it`} disabled={!e} onPress={() => e && open(e)} android_ripple={{ color: t.soft }} style={{ minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  {e ? <View style={{ padding: 2, borderRadius: 10, backgroundColor: e.color }}><ExercisePic ex={e} width={60} height={40} /></View> : null}
                  <View style={{ flex: 1 }}><Text numberOfLines={2} style={{ color: t.text, fontFamily: t.bold, fontSize: 15, lineHeight: 19 }}>{e?.name ?? 'Deleted exercise'}</Text></View>
                  <MiniPlates sets={sets.map(x => x.map(r => ({ reps: Number(r.reps), kg: rowKg(r, unit) })))} of={e?.timed ? aims.hold : aims.reps} cuts={e?.timed ? HOLD_CUTS : undefined} color={e?.color} />
                  <More />
                </Pressable>
              );
            })}
          </View>
        ) : null}
        {side ? finishBar : null}
        </View>
        <View style={{ gap: 18, width: short ? '60%' : side ? '64%' : '100%', paddingHorizontal: side ? 12 : 0 }}>
        {!known ? (
          failed ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><View style={{ flex: 1 }}><Muted>Your sets didn't load.</Muted></View><Link label="Try again" onPress={onRetry} /></View>
          ) : <ActivityIndicator accessibilityLabel="Loading your sets" color={t.accent} style={{ margin: 24 }} />
        ) : (
          <View style={{ gap: 12 }}>
            <SectionHead title={total ? 'Next exercise' : 'Pick an exercise'} />
            {again ? (
              <RowCard label={`Repeat ${names(again.muscles)} from ${dayName(again.day)}`} onPress={() => repeat(again)} title={`Repeat ${brief(again.muscles)}`} line={`${dayName(again.day)}, ${s(again.exercises.length, 'exercise')}`} right={<Repeat2 size={20} color={t.text} />}
                left={<View style={{ flexDirection: 'row' }}>{again.exercises.slice(0, 3).map((e, i) => <View key={e.key} style={{ marginLeft: i ? -16 : 0, borderRadius: 24, borderWidth: 2, borderColor: t.bg }}><ExercisePic ex={byKey.get(e.key)!} width={44} height={44} round /></View>)}</View>} />
            ) : null}
            <Tiles list={next} unit={unit} last={sheet?.last ?? {}} onPick={open} />
            <Pressable accessibilityRole="button" onPress={() => setAll(true)} android_ripple={{ color: t.soft }} style={{ minHeight: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 16, borderWidth: 1, borderColor: t.line, overflow: 'hidden' }}>
              <Text style={{ color: t.text, fontFamily: t.bold, fontSize: 16 }}>All exercises</Text>
              <More />
            </Pressable>
          </View>
        )}
        <View style={{ alignItems: 'center' }}><Link label="Make it a rest day" onPress={() => pickGym(false)} /></View>
        {tall ? finishBar : null}
        </View>
      </ScrollView>
      {side || tall ? null : finishBar}
      {windows}
    </View>
  );
}

/** Takes turns between the picked muscles, so chest and triceps both show among the first few. */
function spread(list: Exercise[], muscles: Muscle[]): Exercise[] {
  const lanes = muscles.map(m => list.filter(e => withArmParts([m]).includes(e.muscle)));
  const out = new Set<Exercise>();
  for (let i = 0; i < Math.max(0, ...lanes.map(l => l.length)); i++) lanes.forEach(l => l[i] && out.add(l[i]));
  return [...out];
}

function Link({ label, onPress }: { label: string; onPress: () => void }) {
  const t = useTheme();
  return (
    <Pressable accessibilityRole="button" onPress={onPress} hitSlop={4} style={{ minHeight: 48, justifyContent: 'center', paddingHorizontal: 12 }}>
      <Text style={{ color: t.text, fontFamily: t.bold, fontSize: 15, textDecorationLine: 'underline' }}>{label}</Text>
    </Pressable>
  );
}

/** The day's weight. Dashed until you weigh in: before, between or after exercises, it never gets in the way. */
function WeightBadge({ kg, unit, onPress }: { kg: number | null; unit: Unit; onPress: () => void }) {
  const t = useTheme();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={kg === null ? 'Weigh in. Not done yet' : `Weight ${fmtWeight(kg, unit)} ${unit}. Change it`} onPress={onPress} android_ripple={{ color: t.soft }} style={{ minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, borderRadius: 24, borderWidth: 1, borderStyle: kg === null ? 'dashed' : 'solid', borderColor: kg === null ? t.accent : t.line, overflow: 'hidden' }}>
      <Scale size={18} color={t.text} />
      {kg === null ? <Text maxFontSizeMultiplier={1.2} style={{ color: t.text, fontFamily: t.bold, fontSize: 14 }}>Weigh in</Text> : <Big size={20} unit={unit}>{fmtWeight(kg, unit)}</Big>}
    </Pressable>
  );
}

function RowCard({ label, title, line, left, right, onPress }: { label: string; title: string; line: string; left: ReactNode; right: ReactNode; onPress: () => void }) {
  const t = useTheme();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} android_ripple={{ color: t.soft }} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 16, borderWidth: 1, borderColor: t.line, overflow: 'hidden' }}>
      {left}
      <View style={{ flex: 1 }}><Big size={20}>{title}</Big><Muted lines={1}>{line}</Muted></View>
      {right}
    </Pressable>
  );
}

/** Exercises as photos, two across on a phone and three on anything wider, with the weight used last time. */
function Tiles({ list, unit, last, onPick }: { list: Exercise[]; unit: Unit; last: DaySheet['last']; onPick: (e: Exercise) => void }) {
  const t = useTheme();
  const [width, setWidth] = useState(0);
  const { rail } = useLayout();
  const across = rail ? 3 : 2;
  const w = Math.floor((width - 12 * (across - 1)) / across);
  return (
    <View onLayout={e => setWidth(e.nativeEvent.layout.width)} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
      {list.map(e => {
        const was = last[e.key]?.sets[0];
        return (
          <Pressable key={e.key} accessibilityRole="button" accessibilityLabel={`${e.name}${was ? `, last time ${setText(was, unit, e.timed)}` : ''}`} onPress={() => onPick(e)} android_ripple={{ color: 'rgba(127,127,127,0.35)', foreground: true }} style={{ width: width ? w : '47%', borderRadius: 14, borderWidth: 1, borderColor: t.line, overflow: 'hidden' }}>
            {width ? <ExercisePic ex={e} width={w} height={Math.round(w * 0.62)} /> : null}
            <View style={{ flex: 1, gap: 2, padding: 10, borderTopWidth: 3, borderColor: PLATE[e.muscle].fill }}>
              <Text numberOfLines={2} style={{ color: t.text, fontFamily: t.bold, fontSize: 14, lineHeight: 18 }}>{e.name}</Text>
              {was ? <Big size={18} color={t.muted}>{setText(was, unit, e.timed)}</Big> : null}
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

type Window =
  | { kind: 'weight'; then?: (kg: number) => void }
  | { kind: 'aim'; aim: Aim }
  | { kind: 'set'; no: number; rows: Row[] }
  | { kind: 'about' | 'unlogged' | 'rest' }
  | { kind: 'empty'; muscles: Muscle[] };
type WindowsProps = {
  window: Window | null; unit: Unit; ex?: Exercise; entry: Entry | null; carry: number | null; prev: FitLog | null; goal: FlowGoal | null; weighedKg: number | null; aims: Record<Aim, number>; total: number;
  last?: DaySheet['last'][string]; best: number; hasSets: boolean;
  onUnit: (u: Unit) => void; onClose: () => void; onWeigh: (kg: number) => void; onAim: (a: Aim, n: number) => void; onRest: () => void; onSaveSet: (rows: Row[]) => void; onRemoveSet: () => void; onRemoveExercise: () => void; onLogIt: () => void; onLeaveIt: () => void; onEmpty: (did: boolean) => void;
};
/** Everything that opens over the page. */
function Windows({ window, unit, ex, entry, carry, prev, goal, weighedKg, aims, total, last, best, hasSets, onUnit, onClose, onWeigh, onAim, onRest, onSaveSet, onRemoveSet, onRemoveExercise, onLogIt, onLeaveIt, onEmpty }: WindowsProps) {
  switch (window?.kind) {
    case 'weight':
      return <WeighSheet start={weighedKg ?? carry} unit={unit} prev={prev} goal={goal} onUnit={onUnit} onWeigh={onWeigh} onClose={onClose} />;
    case 'aim':
      return <AimSheet aim={window.aim} color={ex?.color} value={window.aim === 'hold' ? Number(entry?.reps) || aims.hold : aims.reps} onPick={n => onAim(window.aim, n)} onClose={onClose} />;
    case 'set':
      return <SetSheet title={`Set ${window.no}`} ex={ex} aim={ex?.timed ? aims.hold : aims.reps} rows={window.rows} unit={unit} onSave={onSaveSet} onRemove={onRemoveSet} onClose={onClose} />;
    case 'about':
      return ex ? <AboutSheet ex={ex} aim={ex.timed ? aims.hold : aims.reps} unit={unit} last={last} best={best} onRemove={hasSets ? onRemoveExercise : undefined} onClose={onClose} /> : null;
    case 'unlogged':
      return entry ? (
        <Sheet title="Not logged yet" onClose={onClose}>
          <View style={{ alignItems: 'center', gap: 10 }}><RepPlate size={130} parts={[{ reps: Number(entry.reps) || 0, kg: 0 }]} of={ex?.timed ? aims.hold : aims.reps} cuts={ex?.timed ? HOLD_CUTS : undefined} color={ex?.color ?? STEEL} /><Big size={48}>{setText({ kg: rowKg(entry, unit), reps: Number(entry.reps) || 0 }, unit, ex?.timed)}</Big></View>
          <Btn label="Log it" onPress={onLogIt} />
          <Btn kind="outline" label="Leave it out" onPress={onLeaveIt} />
        </Sheet>
      ) : null;
    case 'rest':
      return (
        <Sheet title="Rest day?" onClose={onClose}>
          <Muted>{`This removes the ${s(total, 'set')} logged for this day.`}</Muted>
          <Btn kind="danger" label={`Remove ${s(total, 'set')}`} onPress={onRest} />
          <Btn kind="outline" label="Keep them" onPress={onClose} />
        </Sheet>
      );
    case 'empty':
      return (
        <Sheet title={`No sets for ${names(window.muscles)}`} onClose={onClose}>
          <View style={{ alignItems: 'center', paddingVertical: 8 }}><Slices muscles={window.muscles} size={84} ring /></View>
          <Btn label="Leave out" onPress={() => onEmpty(false)} />
          <Btn kind="outline" label="I trained it" onPress={() => onEmpty(true)} />
        </Sheet>
      );
    default:
      return null;
  }
}

/** The scale. The change since the last weigh-in shows as the dial turns. */
function WeighSheet({ start, unit, prev, goal, onUnit, onWeigh, onClose }: { start: number | null; unit: Unit; prev: FitLog | null; goal: FlowGoal | null; onUnit: (u: Unit) => void; onWeigh: (kg: number) => void; onClose: () => void }) {
  const t = useTheme();
  const [text, setText0] = useState(() => fmtWeight(start ?? 70, unit));
  const [touched, setTouched] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const parsed = parseWeight(text, unit);
  const kg = 'kg' in parsed ? parsed.kg : null;
  const delta = kg !== null && prev ? Math.round((kg - prev.kg) * 10) / 10 : null;
  const { min, max } = unitRange(unit);
  const type = (v: string) => { setNote(null); setTouched(true); setText0(v); };
  // Untouched, the exact weight counts, not its rounded text.
  const save = () => (kg === null ? setNote('error' in parsed ? parsed.error : null) : onWeigh(!touched && start !== null ? start : kg));
  return (
    <Sheet title="Weigh in" onClose={onClose}>
      <ScaleStep text={text} value={kg === null ? fromKg(start ?? 70, unit) : fromKg(kg, unit)} unit={unit} min={min} max={max} revealed={touched} verdict={weightVerdict(delta, goal ?? 'maintain')} delta={delta === null ? null : fromKg(delta, unit)} since={prev ? dayName(prev.day) : null} dir={goalDir(goal)} onText={type} onValue={v => type(v.toFixed(1))} onUnit={u => { if (kg !== null) setText0(fmtWeight(kg, u)); onUnit(u); }} onEnter={save} />
      {note ? <Text accessibilityRole="alert" style={{ color: t.text, fontFamily: t.bold, fontSize: 14 }}>{note}</Text> : null}
      <Btn label="Weigh in" onPress={save} />
    </Sheet>
  );
}

/** Behind an exercise's name: how it moves, last time, and the best so far. */
function AboutSheet({ ex, aim, unit, last, best, onRemove, onClose }: { ex: Exercise; aim: number; unit: Unit; last?: DaySheet['last'][string]; best: number; onRemove?: () => void; onClose: () => void }) {
  const [width, setWidth] = useState(0);
  return (
    <Sheet title={ex.name} onClose={onClose}>
      <View onLayout={e => setWidth(e.nativeEvent.layout.width)} style={{ height: 190, alignItems: 'center' }}>{width ? <ExercisePic ex={ex} width={Math.min(width, 285)} height={190} move /> : null}</View>
      <Stat label="Last time" value={last ? dayName(last.day) : 'Never'}>
        {last ? (
          <View accessible accessibilityLabel={last.sets.map(x => setText(x, unit, ex.timed)).join(', ')} style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 16, rowGap: 10 }}>
            {bySet(last.sets).map((x, i) => (
              <View key={i} style={{ alignItems: 'center', justifyContent: 'flex-end', gap: 4 }}>
                <RepPlate size={48} parts={x} of={aim} cuts={ex.timed ? HOLD_CUTS : undefined} color={ex.color} />
                <Big size={18}>{x.map(p => setText(p, unit, ex.timed)).join(' + ')}</Big>
              </View>
            ))}
          </View>
        ) : null}
      </Stat>
      {best ? <><Rule /><Stat main label={ex.timed ? 'Longest hold' : 'Best, for one rep'} value={ex.timed ? holdText(best) : `${numText(best, unit)} ${unit}`} /></> : null}
      {onRemove ? <Btn kind="outline" label="Remove today's sets" accessibilityLabel={`Remove today's sets of ${ex.name}`} onPress={onRemove} /> : null}
    </Sheet>
  );
}

type Done = { sets: React.ComponentProps<typeof SessionBar>['sets']; count: number; prs: number; /** Null: nobody weighed in. */ kg: number | null; gym: boolean; muscles: Muscle[] };
/** The payoff: today's plate slams onto the week's bar, and the day's numbers. */
function Saved({ day, today, logs, unit, done, offline, onRetry, onEdit, onClose }: { day: string; today: string; logs: FitLog[]; unit: Unit; done: Done; offline: string | null; onRetry: () => void; onEdit: () => void; onClose: () => void }) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const reduce = useReduceMotion();
  const { rail, short } = useLayout();
  const [jolt] = useState(() => new Animated.Value(0));
  // The bar dips and the phone buzzes as the plate lands.
  useEffect(() => {
    if (!done.gym || reduce) return;
    const hit = setTimeout(() => {
      Vibration.vibrate(35);
      Animated.sequence([Animated.timing(jolt, { toValue: 9, duration: 60, useNativeDriver: true }), Animated.spring(jolt, { toValue: 0, stiffness: 320, damping: 9, useNativeDriver: true })]).start();
    }, SLAM_MS + 130);
    return () => clearTimeout(hit);
  }, [done.gym, reduce, jolt]);
  const week = Array.from({ length: 7 }, (_, i) => addDays(weekStart(day), i)).map(d => {
    const l = logs.find(x => x.day === d);
    return { day: d, muscles: l?.muscles ?? [], state: l?.gym ? ('done' as const) : l ? ('rest' as const) : ('future' as const), isToday: d === today, text: `${dayName(d)}: ${l?.gym ? names(l.muscles) || 'gym' : l ? 'rest day' : 'not logged'}` };
  });
  const stats: [string, string, string?][] = [...(done.count ? [['Sets', String(done.count)] as [string, string]] : []), ...(done.prs ? [[done.prs === 1 ? 'PR' : 'PRs', String(done.prs)] as [string, string]] : []), ...(done.kg === null ? [] : [['Body weight', fmtWeight(done.kg, unit), unit] as [string, string, string]])];
  const buttons = (
    <View style={{ flexDirection: 'row', gap: 8 }}>
      <View style={{ flex: 1 }}><Btn kind="outline" label="Edit" onPress={onEdit} /></View>
      <View style={{ flex: 1 }}><Btn label="Done" onPress={onClose} /></View>
    </View>
  );
  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ flexGrow: 1, flexDirection: short ? 'row' : 'column', alignItems: 'center', justifyContent: 'center', gap: short ? 0 : rail ? 40 : 24, padding: 20 }}>
        {done.gym ? <Animated.View pointerEvents="none" style={{ width: short ? '55%' : '100%', maxWidth: 640, transform: [{ translateY: jolt }] }}><WeekBarbell days={week} slam={day} onDay={() => undefined} /></Animated.View> : <Moon size={72} color={STEEL} />}
        <View style={{ width: short ? '45%' : '100%', alignItems: 'center', gap: short ? 12 : 24 }}>
        <View accessibilityLiveRegion="polite" style={{ alignItems: 'center', gap: 6 }}>
          <Stamp header size={40}>{done.gym ? 'Bar loaded' : 'Logged'}</Stamp>
          {offline ? <View style={{ flexDirection: 'row', alignItems: 'center' }}><Muted>No signal. Kept on this phone.</Muted><Link label="Try again" onPress={onRetry} /></View> : null}
        </View>
        <View style={{ flexDirection: 'row', gap: 32 }}>
          {stats.map(([label, v, of]) => (
            <View key={label} accessible style={{ alignItems: 'center' }}>
              <Big size={46} unit={of}>{v}</Big>
              <Muted>{label}</Muted>
            </View>
          ))}
        </View>
        {rail ? <View style={{ width: '90%', maxWidth: 440 }}>{buttons}</View> : null}
        </View>
      </ScrollView>
      {rail ? null : <View style={{ padding: 16, paddingTop: 12, paddingBottom: 12 + insets.bottom, borderTopWidth: 1, borderColor: t.line }}>{buttons}</View>}
    </View>
  );
}
