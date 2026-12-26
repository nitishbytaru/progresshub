import React, { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { StatusBar, ActivityIndicator, Animated, AppState, BackHandler, Keyboard, KeyboardAvoidingView, Pressable, ScrollView, Text, TextInput, Vibration, View } from 'react-native';
import { useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { EVERYDAY, isCustomKey, type Exercise } from '../../../src/lib/fit-exercises';
import { buildBlocks, bySet, inUnit, mostUsed, repeatable, rowGap, rowKg, numText, scoreOf, withoutRow, type DaySheet, type Block, type Row, type Session, nextFrom, type DoneSet } from '../../../src/lib/fit-sheet';
import { LastTime, SetWords } from '../last-time';
import { LoadBar, type Plate } from '../load-bar';
import { headsUp, muscleAlert, weightVerdict, type FlowGoal } from '../../../src/lib/fit-verdict';
import { addDays, weekStart, type FitLog } from '../../../src/lib/fit-stats';
import { fmtWeight, fromKg, isMuscle, muscleLabel, overlaps, parseWeight, unitRange, withArmParts, type Muscle, type Unit } from '../../../src/lib/fit-units';
import { BodyMap } from '../body-map';
import { MonthPicker } from '../calendar';
import { localToday, useLoad } from '../data';
import { ExercisePicker } from '../exercise-picker';
import { MAX_BACK, keepAim, keepUnit, loadFitProfile, loadSheet, loadWeights, readAim, readUnit, savedSheet, type Aim } from '../fit-data';
import { Big, ExercisePic, LIBRARY, PLATE, SLAM_MS, SessionBar, Slices, Stamp, WeekBarbell, goalDir, ownExercises, worksOn } from '../fit-kit';
import { AimSheet, HOLD_CUTS, HoldTimer, SetSheet, Stepper, gapText, holdText, lighter, setText, stepOf, type HoldBar, type HoldHandle } from '../fit-log-set';
import { ScaleStep } from '../fit-log-steps';
import { GymStep } from '../gym-step';
import { Check, Ellipsis, MessageSquareText, ArrowLeft, ArrowRight, Keyboard as KeyboardIcon, Search, Timer, CalendarDays, ChevronLeft, ChevronRight, Moon, Plus, Repeat2, Scale, WifiOff, Smartphone } from '../icons';
import { useReduceMotion } from '../motion';
import { RepDial, RepPlate } from '../rep-plate';
import { SaySheet } from '../say-sheet';
import { supabase } from '../supabase';
import { Tally, type Stroke } from '../tally';
import { STEEL, useTheme } from '../theme';
import { Btn, Pair, IconBtn, More, Muted, Rule, Sheet, Stat, useClose, useLayout, useTyping } from '../ui';
import { uuid } from '../uuid';
import { isLive, putWorkout, readCarried, readWorkout, rowIds, syncWorkout, trained, type Entry, type Workout, forgetWorkout, sentIds, withoutGone } from '../workout';
import { Empty, Tag } from '../visual';

const dDay = new Intl.DateTimeFormat('en', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
const dayName = (d: string) => `${dDay.format(new Date(`${d}T00:00:00Z`))}${d.slice(0, 4) === localToday().slice(0, 4) ? '' : ` ${d.slice(0, 4)}`}`;
const names = (ms: Muscle[]) => ms.map(muscleLabel).join(' + ');
const s = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`;
/** Exercises offered before "All exercises". */
const TILES = 6;
/** On a phone they are cards to swipe, so there is room for all the everyday ones of a muscle. */
const CARDS = 16;
const COMMON = new Set(EVERYDAY);

type Base = { logs: FitLog[]; gymBefore: number; goal: FlowGoal | null; /** Coach's muscles for today. */ plan: Muscle[] };

/** The log window: one day at a time, on its own screen above the tabs. */
export function LogDayScreen() {
  const t = useTheme();
  const close = useClose();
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
  const doing = rail ? undefined : badge?.ex;
  /** One step back inside the day. False when there is none left, and the page itself closes. */
  const stepBack = useRef<() => boolean>(() => false);
  const pick = () => { Keyboard.dismiss(); setPicking(true); };
  const earlier = arrow('Day before', day <= first, addDays(day, -1), ChevronLeft);
  const later = arrow('Day after', day >= today, addDays(day, 1), ChevronRight);
  // Days saved in this window. They outlive the day on screen, so going to another day and back shows them as saved.
  const [mine, setMine] = useState<FitLog[]>([]);
  const base = useMemo(() => data && { ...data, logs: [...mine, ...data.logs.filter(l => !mine.some(m => m.day === l.day))].sort((a, b) => b.day.localeCompare(a.day)) }, [data, mine]);
  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: t.bg, paddingTop: insets.top + (short ? 4 : rail ? 8 : 0), paddingLeft: insets.left, paddingRight: insets.right }}>
      <StatusBar hidden={short} />
      {/* Back in the left corner, the weigh-in in the right one, the day between them. The day's arrows need a wide window; on a phone the calendar does their job.
          During an exercise a phone shows only its name and moving photo: one tap for how it goes, last time and the best. */}
      <View key={doing ? 'exercise' : 'day'} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 56, paddingLeft: rail && !short ? 12 : 4, paddingRight: rail && !short ? 24 : 16 }}>
        <View style={doing ? { width: 48 } : { flex: 1, alignItems: 'flex-start' }}>
          <IconBtn label="Go back" onPress={() => { if (!stepBack.current()) close(); }}><ArrowLeft size={24} color={t.text} /></IconBtn>
        </View>
        {doing ? (
          <Pressable accessibilityRole="button" accessibilityLabel={`${doing.it.name}. Show how it moves, last time and your best`} onPress={doing.onPress} style={({ pressed }) => ({ flexGrow: 100, flexShrink: 1, flexBasis: 0, minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 12, opacity: pressed ? 0.7 : 1 })}>
            <View style={{ flex: 1 }}><Stamp header size={28} lines={2}>{doing.it.name}</Stamp></View>
            <View style={{ padding: 3, borderRadius: 13, backgroundColor: doing.it.color }}><ExercisePic ex={doing.it} width={78} height={52} move /></View>
          </Pressable>
        ) : (
          <>
        <View style={{ flexDirection: 'row', alignItems: 'center', flexShrink: 1 }}>
          {rail ? earlier : null}
          <Pressable accessibilityRole="button" accessibilityLabel={`${name}. Pick another day`} accessibilityState={{ expanded: picking }} onPress={pick} style={{ minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 1, paddingHorizontal: 4 }}>
            <Stamp size={26} lines={1}>{name}</Stamp>
            <CalendarDays size={20} color={t.muted} />
          </Pressable>
          {rail ? later : null}
        </View>
        <View style={{ flex: 1, alignItems: 'flex-end' }}>{badge ? <WeightBadge kg={badge.kg} unit={badge.unit} onPress={badge.onPress} /> : null}</View>
          </>
        )}
      </View>
      {picking ? <Sheet title="Pick a day" onClose={() => setPicking(false)}><MonthPicker value={day} min={first} max={today} onPick={go} /></Sheet> : null}
      {base ? (
        <DayLoader key={day} stepBack={stepBack} onBadge={setBadge} uid={uid} day={day} today={today} base={base} onSaved={l => setMine(all => [l, ...all.filter(m => m.day !== l.day)])} onClose={close} />
      ) : (
        <View style={{ flex: 1, padding: 24, justifyContent: 'center' }}>{stale ? <Empty Icon={WifiOff} title="Couldn't load" say="Couldn't load your logs. Check your connection, then open this again." /> : <ActivityIndicator color={t.accent} />}</View>
      )}
    </KeyboardAvoidingView>
  );
}

type Badge = { kg: number | null; unit: Unit; onPress: () => void; /** The exercise being done. On a phone it takes the place of the day and the weight. */ ex?: { it: Exercise; onPress: () => void } };
type OnBadge = (b: Badge | null) => void;
type StepBack = React.RefObject<() => boolean>;
type LoaderProps = { stepBack: StepBack; onBadge: OnBadge; uid: string; day: string; today: string; base: Base; onSaved: (l: FitLog) => void; onClose: () => void };
type Start = { w: Workout | null; unit: Unit; aims: Record<Aim, number>; carried: boolean; round: number };
/** Reads the phone's copy first, then the day's sets. With a slow or no signal, what this phone saw last fills in. */
function DayLoader({ stepBack, onBadge, uid, day, today, base, onSaved, onClose }: LoaderProps) {
  const [start, setStart] = useState<Start | null>(null);
  const [got, setGot] = useState<{ sheet: DaySheet; /** Its sets are really this day's. */ sure: boolean; /** Sets deleted on another device. */ gone?: ReadonlySet<string> } | null>(null);
  const [failed, setFailed] = useState(false);
  const [round, setRound] = useState(0);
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
    // What was sent is read before the server is asked, so a set saved meanwhile never looks deleted.
    readWorkout(uid, day).then(async w => {
      const sent = w ? sentIds(w) : [];
      const sheet = await loadSheet(uid, day);
      const there = new Set(sheet.sets.map(x => x.id));
      return { sheet, sure: true, gone: new Set(sent.filter(id => !there.has(id))) };
    }).then(x => { if (live) setGot(x); }, () => { fromPhone(); if (live) setFailed(true); }).finally(() => clearTimeout(slow));
    return () => {
      live = false;
      clearTimeout(slow);
    };
  }, [uid, day, round]);
  if (!start) return null;
  return (
    <LogDay
      key={start.round}
      stepBack={stepBack}
      onBadge={onBadge}
      uid={uid}
      day={day}
      today={today}
      logs={base.logs}
      gymBefore={base.gymBefore}
      goal={base.goal}
      plan={day === today ? base.plan : []}
      start={start}
      sheet={got?.sheet ?? null}
      sure={got?.sure ?? false}
      gone={got?.gone}
      failed={failed}
      onRetry={() => { setStart(null); setGot(null); setRound(r => r + 1); }}
      onSaved={onSaved}
      onClose={onClose}
    />
  );
}

type DayProps = {
  stepBack: StepBack;
  onBadge: OnBadge;
  uid: string; day: string; today: string; logs: FitLog[]; gymBefore: number; goal: FlowGoal | null; plan: Muscle[];
  start: Start; sheet: DaySheet | null; sure: boolean; gone?: ReadonlySet<string>; failed: boolean;
  onRetry: () => void; onSaved: (l: FitLog) => void; onClose: () => void;
};

/**
 * One day, filled in while you train. Gym or rest; rest is saved and closes at once. Then the muscles, and from there one
 * exercise at a time: it stays on the screen, each set is logged as it is done, and the list comes back for the next one.
 * Weight is a badge that can be tapped at any point. Everything is on the phone at once and on the server after each exercise.
 */
function LogDay({ stepBack, onBadge, uid, day, today, logs, gymBefore, goal, plan, start, sheet, sure, gone, failed, onRetry, onSaved, onClose }: DayProps) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { width: screenW, height: screenH, rail, short, tall, wide } = useLayout();
  const side = short || wide;
  const typing = useTyping();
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
  const [saying, setSaying] = useState(false);
  const [more, setMore] = useState(false);
  /** Only this muscle's exercises on the workout page. A way to look, so it is never saved. */
  const [only0, setOnly] = useState<Muscle | null>(null);
  /** Which exercise the big card shows. */
  const [shown, setShown] = useState(0);
  const [note, setNote] = useState<string | null>(null);
  const [offline, setOffline] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [holding, setHolding] = useState<HoldBar | null>(null);
  const [byHand, setByHand] = useState(day !== today);
  /** The bodyweight exercise whose weight field is open: emptying it to type another number must not close it. */
  const [adding, setAdding] = useState<string | null>(null);
  const [undo, setUndo] = useState<{ text: string; w: Workout } | null>(null);
  const [done, setDone] = useState<Done | null>(null);
  const hold = useRef<HoldHandle | null>(null);
  const loggedAt = useRef(0);
  const weightField = useRef<React.ComponentRef<typeof TextInput>>(null);
  const repsField = useRef<React.ComponentRef<typeof TextInput>>(null);

  const own = useMemo(() => ownExercises(sheet?.custom ?? w?.own ?? []), [sheet, w?.own]);
  const exercises = useMemo(() => [...LIBRARY, ...own], [own]);
  const byKey = useMemo(() => new Map(exercises.map(e => [e.key, e])), [exercises]);
  const blocks = useMemo(() => (sheet ? buildBlocks(sheet, w, unit) : w?.blocks ?? []).filter(b => b.rows.length), [sheet, w, unit]);
  /** Muscles another device saved for this day after this phone's last change. Its sets are added by buildBlocks. */
  const joined = (x: Workout): Workout => {
    const more = saved?.gym && (saved.at ?? 0) > x.at ? saved.muscles.filter(m => !x.muscles.includes(m)) : [];
    return more.length ? { ...x, muscles: [...x.muscles, ...more], kept: [...x.kept, ...more] } : x;
  };
  const muscles = (w && joined(w).muscles) ?? saved?.muscles ?? [];
  // A saved gym day whose sets didn't load must not get new ones next to them: they would be numbered from 1 again.
  const known = sure || !saved?.gym || Boolean(w?.blocks.length);

  // ---- One change at a time, on the phone before anything else
  const latest = useRef(w);
  useEffect(() => {
    const x = latest.current;
    if (!x || !gone?.size || !x.blocks.some(b => b.rows.some(r => gone.has(r.id)))) return;
    const pruned = withoutGone(x, gone);
    const left = pruned && { ...pruned, rev: uuid() };
    latest.current = left;
    setW(left);
    if (left) return putWorkout(uid, left);
    forgetWorkout(uid, day);
    setPage(saved?.gym ? 'session' : 'ask');
  }, [gone, uid, day, saved?.gym]);
  /** The day as it stands, with everything on screen in it. */
  const current = (): Workout => {
    const x = latest.current;
    const kept = saved?.gym ? saved.muscles : [];
    return x
      ? { ...joined(x), blocks: sheet ? buildBlocks(sheet, x, x.unit).filter(b => b.rows.length) : x.blocks, carry, own: sheet?.custom ?? x.own }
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
  /** An exercise's sets today, as chalk marks. */
  const strokesOf = (key: string): Stroke[] => {
    const aim = byKey.get(key)?.timed ? aims.hold : aims.reps;
    return bySet(rowsOf(key)).map(rows => ({ full: rows.reduce((n, r) => n + Number(r.reps), 0) / Math.max(1, aim), pr: rows.some(r => isPr(key, r)) }));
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
    setAdding(null);
    setUndo(null);
    setPage('session');
  };
  const piecesOf = (rows: Row[]): DoneSet[] => rows.map(r => ({ kg: rowKg(r, unit), reps: Number(r.reps) || 0, ...(r.drop && { drop: true }) }));
  /** What the next set starts from: the same set last time, so beating it is one turn of the dial (nextFrom). */
  const planned = (e: Exercise): Entry => {
    const did = bySet(rowsOf(e.key));
    const from = nextFrom(did.map(piecesOf), bySet(sheet?.last[e.key]?.sets ?? []));
    // Typed text stays as it was typed: 135 lb never comes back as 134.9.
    const before = did.at(-1)?.[0];
    const text = from && before && rowKg(before, unit) === from.kg ? { weight: before.weight, kg: before.kg } : from && (from.kg || !e.bodyweight) ? { weight: numText(from.kg, unit), kg: from.kg } : { weight: '' };
    return { reps: String(e.timed ? aims.hold : from?.reps ?? aims.reps), ...text };
  };
  const entry = ex ? w?.entries[ex.key] ?? planned(ex) : null;
  const setEntry = (patch: Partial<Entry> | null) => ex && update(x => {
    const { [ex.key]: now, ...others } = x.entries;
    return { entries: patch ? { ...others, [ex.key]: { ...(now ?? planned(ex)), ...patch } } : others };
  });
  /** Says what a set still needs before it can be saved, and opens that field. */
  const missing = (row: Entry): boolean => {
    const gap = ex && rowGap(row, unit, ex.bodyweight, ex.timed);
    if (!gap) return false;
    setNote(gapText(gap, row, unit, ex.timed));
    (gap === 'weight' ? weightField : repsField).current?.focus();
    return true;
  };
  const logSet = (sec?: number): boolean => {
    if (!ex || !entry) return false;
    // The button for the next set is under the same thumb: a double tap is one set.
    if (Date.now() - loggedAt.current < 600) return false;
    if (!entry.drop && setsOf(ex.key) >= 30) {
      setNote('30 sets is the most');
      return false;
    }
    const row: Row = { ...entry, ...(sec !== undefined && { reps: String(sec) }), id: uuid(), done: true };
    if (missing(row)) return false;
    loggedAt.current = Date.now();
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
    if (!ex || !from || !w?.short) return;
    // The weight this set dropped to last time, or a lighter one already used today: those dumbbells are at hand.
    const heavy = rowKg(from, unit);
    const was = bySet(last ? last.sets : [])[setsOf(ex.key) - 1]?.find(p => p.drop && p.kg < heavy)?.kg ?? Math.max(0, ...rowsOf(ex.key).map(r => rowKg(r, unit)).filter(kg => kg < heavy));
    setEntry({ ...(was ? { weight: numText(was, unit), kg: was } : { weight: String(lighter(fromKg(heavy, unit), unit)), kg: undefined }), reps: String(w.short.left), drop: true });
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

  // The arrow and Android's back button both walk out the way you came in; the workout itself stays open.
  useEffect(() => {
    stepBack.current = () => {
      if (all) setAll(false);
      else if (ex) leave();
      else if (page === 'muscles' && !done) setPage(total ? 'session' : 'ask');
      else return false;
      return true;
    };
    return () => { stepBack.current = () => false; };
  });
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => stepBack.current());
    return () => sub.remove();
  }, [stepBack]);

  // ---- The whole workout
  const repeat = (x: Session) => update(now => ({ muscles: withMuscles(now.muscles, x.muscles), queue: x.exercises.map(e => e.key).filter(k => !now.blocks.some(b => b.key === k)) }));
  /** Sets from a said or pasted workout, already checked. They follow the ones an exercise has. */
  const addSaid = (said: Block[]) => {
    update(x => ({
      gym: true,
      muscles: withMuscles(x.muscles, said.flatMap(b => byKey.get(b.key)?.muscle ?? [])),
      blocks: said.reduce((now, b) => (now.some(y => y.key === b.key) ? now.map(y => (y.key === b.key ? { ...y, rows: [...y.rows, ...b.rows] } : y)) : [...now, b]), x.blocks),
      queue: x.queue.filter(k => !said.some(b => b.key === k)),
    }));
    setSaying(false);
    sync();
  };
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
  const inHead = !done && !all && (page !== 'ask' || (w?.gym ?? saved?.gym ?? null) !== null);
  useEffect(() => {
    onBadge(inHead ? { kg: weighedKg, unit, onPress: () => { Keyboard.dismiss(); setWindow({ kind: 'weight' }); }, ex: ex && { it: ex, onPress: () => { Keyboard.dismiss(); setWindow({ kind: 'about' }); } } } : null);
    return () => onBadge(null);
  }, [inHead, weighedKg, unit, onBadge, ex]);
  /** Buttons, with an undo or a problem above them. A bar at the foot of a phone; inside the page (`inline`) where there is room. */
  const bottom = (children: ReactNode, inline = rail, line = true) => (
    <View style={inline ? { gap: 8, width: '100%', maxWidth: 440, alignSelf: 'center' } : { gap: 8, paddingHorizontal: 16, paddingTop: 10, paddingBottom: 12 + insets.bottom, borderTopWidth: 1, borderColor: line ? t.line : 'transparent' }}>
      {undo && !holding ? (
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
      onReps={() => setWindow({ kind: 'aim', aim: 'reps' })}
      onLogIt={() => { setWindow(null); if (logSet()) leave(); }}
      onLeaveIt={() => { setEntry(null); setWindow(null); leave(); }}
      onEmpty={did => { if (window?.kind !== 'empty') return; const now = current(); if (did) finish({ kept: [...now.kept, ...window.muscles] }); else finish({ muscles: now.muscles.filter(m => !window.muscles.includes(m)) }); }}
    />
  );

  const pad = rail && !short ? 24 : 16;
  if (done) return <Saved day={day} today={today} logs={logs} unit={unit} done={done} offline={offline} onRetry={sync} onEdit={onRetry} onClose={onClose} />;

  if (all) {
    return <ExercisePicker all={exercises} unit={unit} muscles={muscles} start={only0 && muscles.length > 1 && muscles.includes(only0) ? only0 : null} last={sheet?.last ?? {}} order={mostUsed(sheet)} sets={new Map(blocks.map(b => [b.key, setsOf(b.key)]))} onPick={open} onDone={() => setAll(false)} bottom={insets.bottom} />;
  }

  if (page === 'ask') {
    const answered = w?.gym ?? saved?.gym ?? null;
    return (
      <View key="ask" style={{ flex: 1 }}>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ flexGrow: 1, gap: short ? 12 : 20, justifyContent: rail && !short ? 'center' : 'flex-start', width: '100%', maxWidth: 1000, alignSelf: 'center', padding: pad, paddingTop: short ? 4 : pad, paddingBottom: 24 + insets.bottom }}>
          <GymStep gym={answered} gymDay={gymDay} week={logs.filter(l => l.gym && l.day >= weekStart(day) && l.day < day).sort((a, b) => a.day.localeCompare(b.day)).map(l => l.muscles)} onPick={g => !busy && pickGym(g)} />
          {busy ? <ActivityIndicator accessibilityLabel="Saving" color={t.accent} /> : null}
        </ScrollView>
        {windows}
      </View>
    );
  }

  if (page === 'muscles') {
    const wideMap = Math.min(screenW - insets.left - insets.right, 560);
    // Going on without a muscle is the rare way, so it is only a quiet word, as tall as the button that replaces it.
    const go = muscles.length ? <Btn label={total ? 'Done' : 'Start'} accessibilityLabel="Start with these muscles" onPress={() => setPage('session')} /> : (
      <Pressable accessibilityRole="button" onPress={() => setPage('session')} style={({ pressed }) => ({ alignSelf: 'center', minHeight: 50, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 24, opacity: pressed ? 0.5 : 1 })}>
        <Muted>Pick later</Muted>
        <ArrowRight size={16} color={t.muted} />
      </Pressable>
    );
    return (
      <View key="muscles" style={{ flex: 1 }}>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ flexGrow: 1, gap: short ? 4 : 20, justifyContent: short ? 'flex-start' : 'center', paddingBottom: 16 + (rail ? insets.bottom : 0), width: '100%', maxWidth: 960, alignSelf: 'center' }}>
          {/* One quiet line with a set height, so the body stays put when a warning takes its place. */}
          <View accessibilityLiveRegion="polite" style={{ minHeight: 40, paddingHorizontal: 24, justifyContent: 'center' }}>
            <Text accessibilityRole="header" accessibilityLabel={heads || 'What are you training?'} maxFontSizeMultiplier={1.3} style={{ color: heads ? t.text : t.muted, fontFamily: t.body, fontSize: 15, lineHeight: 20, textAlign: 'center' }}>{heads || (muscles.length ? '' : 'Tap what you train')}</Text>
          </View>
          <View style={{ alignSelf: 'center' }}>
            <BodyMap picked={muscles} coach={plan} width={wideMap} height={screenH - insets.top - insets.bottom - (short ? 160 : 230)} onToggle={toggle} />
          </View>
          {rail ? <View style={{ paddingHorizontal: 16 }}>{bottom(go)}</View> : null}
        </ScrollView>
        {rail ? null : bottom(go, false, muscles.length > 0)}
        {windows}
      </View>
    );
  }

  if (ex && entry) {
    const sets = bySet(block?.rows ?? []);
    const no = entry.drop ? sets.length : sets.length + 1;
    // As large as the screen allows, so the thumb has room to turn it.
    const dial = short ? Math.round(Math.max(150, Math.min(250, screenH * 0.58))) : rail ? Math.round(Math.min(380, screenW * 0.42, screenH * 0.42)) : screenH >= 760 ? Math.round(Math.min(330, screenW - 32 - 124, screenH * 0.36)) : Math.round(Math.max(170, Math.min(250, screenW * 0.6, screenH * 0.27)));
    const others = [...blocks.map(b => b.key), ...(w?.queue ?? [])].filter((k, i, a) => k !== ex.key && a.indexOf(k) === i && byKey.has(k));
    const weighted = !ex.bodyweight || entry.weight !== '' || adding === ex.key;
    const timer = ex.timed && !byHand;
    const reps = Number(entry.reps) || 0;
    const offer = w?.short?.key === ex.key && !entry.drop ? { label: `Finish ${w.short.left} ${w.short.left === 1 ? 'rep' : 'reps'} lighter`, onPress: drop } : undefined;
    const aside = { pointerEvents: holding ? ('none' as const) : ('auto' as const), importantForAccessibility: holding ? ('no-hide-descendants' as const) : ('auto' as const) };
    const small = sets.length > 0 || timer;
    const roomy = !rail && screenH >= 760;
    /** As many sets as a day can hold. */
    const full = sets.length >= 30 && !entry.drop;
    const addWeight = () => setEntry({ weight: numText(Math.max(...(last?.sets ?? []).map(x => x.kg), 0), unit) === '0' ? String(unit === 'lb' ? 10 : 5) : numText(Math.max(...(last?.sets ?? []).map(x => x.kg)), unit), kg: undefined });
    const weight = <Stepper inputRef={weightField} label={`${ex.bodyweight ? 'Added weight' : 'Weight'} in ${unit}`} text={entry.weight} step={stepOf(unit)} max={unit === 'lb' ? 1320 : 600} decimal zero={!ex.bodyweight} empty={ex.bodyweight ? 'BW' : '–'} under={<Muted>{ex.bodyweight ? `+ ${unit}` : unit}</Muted>} onText={v => { setAdding(ex.key); setEntry({ weight: v, kg: undefined }); }} />;
    const photo = short ? 96 : small ? 200 : 260;
    const next: Plate = { Icon: ArrowRight, label: sets.length ? 'Next exercise' : 'Other exercise', short: sets.length ? 'Next' : 'Other', onPress: leave };
    const actions = holding ? (
      <LoadBar label={holding.label} quiet={holding.label !== 'Done'} onPress={() => hold.current?.stop()} left={holding.extra ? { Icon: Plus, label: `Add ${holding.extra} s`, short: `${holding.extra} s`, onPress: () => hold.current?.longer() } : undefined} />
    ) : full ? <LoadBar label={next.label} onPress={leave} /> : (
      <LoadBar
        label={timer ? 'Start the timer' : entry.drop ? 'Log lighter reps' : `Log set ${no}`}
        onPress={() => { if (timer) hold.current?.start(); else if (logSet()) Vibration.vibrate(12); }}
        left={ex.timed ? { Icon: byHand ? Timer : KeyboardIcon, label: byHand ? 'Use the timer' : 'Type it in', short: byHand ? 'Timer' : 'Type', onPress: () => setByHand(x => !x) } : ex.bodyweight && !weighted ? { Icon: Plus, label: 'Add weight', short: unit, onPress: addWeight } : undefined}
        right={next}
      />
    );
    // Three pieces: the exercise with its rack, the plate you turn, and the weight with the buttons. Under each other on a
    // phone, beside each other when there is width. The pieces stay the same ones, so a running hold survives a rotation.
    return (
      <View key="set" style={{ flex: 1 }}>
        <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1, flexDirection: side ? 'row' : 'column', alignItems: side ? 'center' : 'stretch', gap: side ? 0 : 14, paddingBottom: rail ? 12 + insets.bottom : 14, justifyContent: roomy ? 'space-evenly' : 'center' }}>
          <View style={{ width: short ? '34%' : wide ? '40%' : '100%', gap: rail && !short ? 24 : 14, alignSelf: side ? 'flex-start' : 'center', maxWidth: rail ? 640 : undefined }}>
          {/* On a phone the name and photo are in the top row, and the other exercises one step back. */}
          {rail && others.length ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, paddingHorizontal: 16 }} style={{ flexGrow: 0 }}>
              {others.map(k => (
                <Pressable key={k} accessibilityRole="button" accessibilityLabel={`Switch to ${byKey.get(k)!.name}, ${s(setsOf(k), 'set')} done`} onPress={() => open(byKey.get(k)!)} style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }}>
                  <View style={{ borderRadius: 23, borderWidth: 2, borderColor: setsOf(k) ? colorOf(k) : t.line }}><ExercisePic ex={byKey.get(k)!} width={40} height={40} round /></View>
                </Pressable>
              ))}
            </ScrollView>
          ) : null}
          {rail ? (
            <Pressable accessibilityRole="button" accessibilityLabel={`${ex.name}. ${last ? `Last time ${last.sets.map(x => setText(x, unit, ex)).join(', ')}. ` : ''}Show how it moves and your best`} onPress={() => { Keyboard.dismiss(); setWindow({ kind: 'about' }); }} android_ripple={{ color: t.soft }} style={{ marginHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
              {/* Larger until the first set is in, then the marks need the room. */}
              <View style={{ alignSelf: 'flex-start', padding: 3, borderRadius: 11, backgroundColor: ex.color }}><ExercisePic ex={ex} width={photo} height={Math.round(photo / 1.5)} move /></View>
              <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center' }}><View style={{ flex: 1, gap: 4 }}>
                <Stamp header size={rail && !short ? 36 : 26} lines={2}>{ex.name}</Stamp>
              </View>
              <More /></View>
            </Pressable>
          ) : null}
          {last || sets.length ? (
            <LastTime
              key={`last-${ex.key}`} ex={ex} unit={unit} last={last ? bySet(last.sets) : []} done={sets.map(piecesOf)} at={no - 1}
              live={full ? null : [...(entry.drop ? piecesOf(sets.at(-1) ?? []) : []), ...piecesOf([{ ...entry, id: '', done: false }])]}
              onSet={i => { Keyboard.dismiss(); setWindow({ kind: 'set', no: i + 1, rows: sets[i] }); }}
            />
          ) : null}
          </View>
          <View style={{ width: short ? '66%' : wide ? '55%' : '100%', maxWidth: wide ? 560 : tall ? 640 : undefined, alignSelf: short ? 'flex-start' : 'center', gap: rail && !short ? 20 : 8, paddingLeft: short ? 8 : 16, paddingRight: 16, flexDirection: short ? 'row' : 'column', alignItems: short ? 'center' : 'stretch', justifyContent: 'center' }}>
          <View style={{ gap: roomy ? 32 : 8, width: short ? '62%' : '100%' }}>
            {full ? <Muted style={{ textAlign: 'center', paddingVertical: 32 }}>30 sets is the most</Muted> : timer ? (
              <>
                {weighted && !rail ? <View {...aside} style={{ alignSelf: 'center', width: 230, opacity: holding ? 0 : 1 }}>{weight}</View> : !weighted ? <View {...aside} style={{ alignItems: 'center', opacity: holding ? 0 : 1 }}><Link label="Add weight" onPress={addWeight} /></View> : null}
                <HoldTimer small={typing && !rail} target={Math.max(1, reps)} color={ex.color} handle={hold} ready={() => !missing({ ...entry, reps: String(Math.max(1, reps)) })} onRun={setHolding} onLog={sec => { logSet(sec); }} onLonger={sec => setRows(ex.key, rows => rows.map((r, i) => (i === rows.length - 1 ? { ...r, reps: String(sec) } : r)))} onTarget={() => setWindow({ kind: 'aim', aim: 'hold' })} />
              </>
            ) : (
              <>
                {/* The button already says which set this is, so there is a line here only when there is a choice to make. */}
                {entry.drop ? (
                  <View style={{ minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}><Stamp size={28}>{`Set ${no}, lighter`}</Stamp><Link label="Skip" onPress={() => setEntry(null)} /></View>
                ) : offer ? <View style={{ alignItems: 'center' }}><Offer {...offer} /></View> : ex.timed && !weighted ? <View style={{ alignItems: 'center' }}><Link label="Add weight" onPress={addWeight} /></View> : null}
                {ex.timed ? (
                  <Stepper inputRef={repsField} label="Seconds" text={entry.reps} step={5} max={3600} onText={v => setEntry({ reps: v })} under={<Muted>seconds</Muted>} />
                ) : (
                  <RepDial key={`${ex.key}-${no}-${entry.drop ? 'drop' : ''}`} inputRef={repsField} size={dial} color={ex.color} aim={aims.reps} before={entry.drop ? (sets.at(-1) ?? []).map(x => ({ reps: Number(x.reps), kg: rowKg(x, unit) })) : []} kg={rowKg(entry, unit)} label="Reps" print="REPS" text={entry.reps} onText={v => setEntry({ reps: v })} />
                )}
                {weighted && !rail ? <View style={{ alignSelf: 'center', width: 250 }}>{weight}</View> : null}
              </>
            )}
          </View>
          <View style={{ gap: 8, width: short ? '38%' : '100%', paddingLeft: short ? 12 : 0 }}>
            {weighted && rail && !full ? <View {...aside} style={{ alignSelf: 'center', width: '100%', maxWidth: 250, opacity: holding ? 0 : 1 }}>{weight}</View> : null}
            {rail ? bottom(actions) : null}
          </View>
          </View>
        </ScrollView>
        {rail ? null : bottom(actions)}
        {windows}
      </View>
    );
  }

  // ---- The workout: what is done, and what comes next
  const queue = (w?.queue ?? []).flatMap(k => byKey.get(k) ?? []);
  const only = only0 && muscles.length > 1 && muscles.includes(only0) ? only0 : null;
  const seen = (e?: Exercise) => !only || (e !== undefined && withArmParts([only]).includes(e.muscle));
  const doneSeen = blocks.filter(b => seen(byKey.get(b.key)));
  const pool = exercises.filter(e => seen(e) && !blocks.some(b => b.key === e.key) && !queue.includes(e) && (!muscles.length || withArmParts(muscles).includes(e.muscle)));
  // The ones you do most, first.
  const ranked = [...pool].sort(mostUsed(sheet));
  // The cards are the everyday ones, yours and what you have done; the rest is behind "All exercises".
  const fresh = rail ? ranked : ranked.filter(e => COMMON.has(e.name) || isCustomKey(e.key) || sheet?.last[e.key]);
  const queued = queue.filter(seen);
  const next = [...queued, ...(muscles.length > 1 && !only ? spread(fresh, muscles) : fresh)].slice(0, Math.max(rail ? TILES : CARDS, queued.length));
  const again = sheet && !blocks.length && !queue.length ? repeatable(sheet.sessions, withArmParts(muscles), 1)[0] : undefined;
  const card = next[Math.min(shown, next.length - 1)] as Exercise | undefined;
  // One thing to do next: the exercise on the card, then, once there are sets, finishing.
  const main = total ? { label: 'Finish workout', onPress: () => finish() }
    : !known ? { label: failed ? 'Save without sets' : 'Start', quiet: true, busy: !failed, onPress: () => finish() }
    : card ? { label: 'Start', onPress: () => open(card) }
    : { label: 'All exercises', onPress: () => setAll(true) };
  const short3 = muscles.length > 2 ? `${muscleLabel(muscles[0])} + ${muscles.length - 1}` : names(muscles) || 'Muscles';
  const from = (fn: () => void) => () => { setMore(false); fn(); };
  // One muscle at a time, once there are several: their names above everything they sort.
  const several = muscles.length > 1;
  const tabs = several ? <MuscleTabs muscles={muscles} only={only} onPick={setOnly} /> : null;
  const finishBar = bottom(
    <>
          {offline && w?.pending !== false ? <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}><View style={{ flex: 1 }}>{carry === null && w?.kg == null ? <Tag Icon={Scale} label="Weigh in to save" say="Weigh in to save this" /> : <Tag Icon={Smartphone} label="On this phone" say="No signal. Kept on this phone." />}</View>{carry === null && w?.kg == null ? null : <Link label="Try again" onPress={sync} />}</View> : null}
          <LoadBar
            {...main}
            left={{ Icon: Ellipsis, label: 'More: muscles, repeat, say it, rest day', short: 'More', onPress: () => setMore(true) }}
            right={known ? { Icon: Search, label: 'All exercises', short: 'All', onPress: () => setAll(true) } : undefined}
          />
        </>,
    side,
  );
  return (
    <View key="session" style={{ flex: 1 }}>
      {/* With width to spare, today's workout stands on the left and what to do next on the right. */}
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ flexGrow: 1, flexDirection: side ? 'row' : 'column', justifyContent: rail ? 'flex-start' : 'space-evenly', gap: side ? 0 : 16, paddingTop: rail ? 0 : 12, paddingHorizontal: side ? pad - 12 : pad, paddingBottom: 18 + (side ? insets.bottom : 0) }}>
        {side ? null : tabs}
        {side || doneSeen.length ? <View style={{ gap: 18, width: short ? '40%' : side ? '36%' : '100%', paddingHorizontal: side ? 12 : 0 }}>
        {doneSeen.length ? (
          <View style={{ gap: 6 }}>
            {rail ? doneSeen.map(b => {
              const e = byKey.get(b.key);
              return (
                <Pressable key={b.key} accessibilityRole="button" accessibilityLabel={`${e?.name ?? 'Deleted exercise'}, ${s(setsOf(b.key), 'set')}. Open it`} disabled={!e} onPress={() => e && open(e)} android_ripple={{ color: t.soft }} style={{ minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  {e ? <View style={{ padding: 2, borderRadius: 10, backgroundColor: e.color }}><ExercisePic ex={e} width={60} height={40} /></View> : null}
                  <View style={{ flex: 1 }}><Text numberOfLines={2} style={{ color: t.text, fontFamily: t.bold, fontSize: 15, lineHeight: 19 }}>{e?.name ?? 'Deleted exercise'}</Text></View>
                  <Tally strokes={strokesOf(b.key)} color={e?.color ?? STEEL} height={26} most={10} />
                  <More />
                </Pressable>
              );
            }) : (
              // One row on a phone, however long the workout gets.
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -pad }} contentContainerStyle={{ gap: 12, paddingHorizontal: pad - 4 }}>
                {doneSeen.map(b => {
                  const e = byKey.get(b.key);
                  return (
                    <Pressable key={b.key} accessibilityRole="button" accessibilityLabel={`${e?.name ?? 'Deleted exercise'}, ${s(setsOf(b.key), 'set')}. Open it`} disabled={!e} onPress={() => e && open(e)} style={({ pressed }) => ({ minWidth: 80, alignItems: 'center', gap: 5, opacity: pressed ? 0.7 : 1 })}>
                      <View style={{ padding: 3, borderRadius: 38, backgroundColor: e?.color ?? STEEL }}>{e ? <ExercisePic ex={e} width={70} height={70} round /> : <View style={{ width: 70, height: 70 }} />}</View>
                      <Text numberOfLines={1} maxFontSizeMultiplier={1.2} style={{ maxWidth: 92, color: t.muted, fontFamily: t.bold, fontSize: 13 }}>{e?.name ?? 'Deleted'}</Text>
                      <Tally strokes={strokesOf(b.key)} color={e?.color ?? STEEL} height={20} most={10} />
                    </Pressable>
                  );
                })}
              </ScrollView>
            )}
          </View>
        ) : null}
        {side ? finishBar : null}
        </View> : null}
        <View style={{ gap: 18, width: short ? '60%' : side ? '64%' : '100%', paddingHorizontal: side ? 12 : 0 }}>
        {side ? tabs : null}
        {!known ? (
          failed ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><View style={{ flex: 1 }}><Muted>Your sets didn't load.</Muted></View><Link label="Try again" onPress={onRetry} /></View>
          ) : <ActivityIndicator accessibilityLabel="Loading your sets" color={t.accent} style={{ margin: 24 }} />
        ) : (
          rail ? <Tiles list={next} unit={unit} last={sheet?.last ?? {}} onPick={open} />
            : <Deck key={next.map(e => e.key).join()} list={next} at={shown} unit={unit} last={sheet?.last ?? {}} tall={screenH - insets.top - insets.bottom - (doneSeen.length ? 410 : 290) - (several ? 50 : 0)} onShow={setShown} onPick={open} />
        )}
        </View>
      </ScrollView>
      {side ? null : finishBar}
      {more ? (
        <Sheet title="Workout" onClose={() => setMore(false)}>
          <View>
            <MoreRow label={`${names(muscles) || 'No muscles picked'}. Change muscles`} title={short3} left={<Slices muscles={muscles} size={34} />} onPress={from(() => { setHeads(''); setPage('muscles'); })} />
            {again ? <MoreRow label={`Repeat ${names(again.muscles)} from ${dayName(again.day)}`} title={`Repeat ${dayName(again.day)}`} left={<Repeat2 size={24} color={t.text} />} onPress={from(() => repeat(again))} /> : null}
            {known ? <MoreRow label="Say or paste a workout" title="Say or paste it" left={<MessageSquareText size={24} color={t.text} />} onPress={from(() => setSaying(true))} /> : null}
            <MoreRow label="Make it a rest day" title="Rest day" left={<Moon size={24} color={t.text} />} onPress={from(() => pickGym(false))} />
            {total ? null : <MoreRow label="Save without sets" title="Save without sets" left={<Check size={24} color={t.text} />} onPress={from(() => finish())} />}
          </View>
        </Sheet>
      ) : null}
      {saying ? <SaySheet unit={unit} all={exercises} onAdd={addSaid} onClose={() => setSaying(false)} /> : null}
      {windows}
    </View>
  );
}

/** Carry on with less weight. */
function Offer({ label, onPress }: { label: string; onPress: () => void }) {
  const t = useTheme();
  return (
    <Pressable accessibilityRole="button" onPress={onPress} android_ripple={{ color: 'rgba(127,127,127,0.35)' }} style={{ height: 48, justifyContent: 'center', paddingHorizontal: 18, borderRadius: 24, borderWidth: 2, borderColor: t.accent, overflow: 'hidden' }}>
      <Text maxFontSizeMultiplier={1.2} style={{ color: t.text, fontFamily: t.bold, fontSize: 14 }}>{label}</Text>
    </Pressable>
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
    <Pressable accessibilityRole="button" accessibilityLabel={kg === null ? 'Weigh in. Not done yet' : `Weight ${fmtWeight(kg, unit)} ${unit}. Change it`} onPress={onPress} android_ripple={{ color: t.soft }} style={{ minHeight: 48, minWidth: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: kg === null ? 0 : 14, borderRadius: 24, borderWidth: 1, borderStyle: kg === null ? 'dashed' : 'solid', borderColor: kg === null ? t.accent : t.line, overflow: 'hidden' }}>
      <Scale size={kg === null ? 22 : 18} color={t.text} />
      {kg === null ? null : <Big size={20} unit={unit}>{fmtWeight(kg, unit)}</Big>}
    </Pressable>
  );
}

/** The day's muscles by name, to show the exercises of one of them. The picked one is chalk, over a line in its plate's colour. */
function MuscleTabs({ muscles, only, onPick }: { muscles: Muscle[]; only: Muscle | null; onPick: (m: Muscle | null) => void }) {
  const t = useTheme();
  const tab = (m: Muscle | null) => {
    const on = only === m;
    return (
      <Pressable key={m ?? 'all'} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={m ? `Show ${muscleLabel(m)} only` : 'Show all muscles'} hitSlop={{ left: 10, right: 10 }} onPress={() => onPick(m)} style={({ pressed }) => ({ minHeight: 48, justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}>
        <View style={{ alignSelf: 'flex-start', gap: 5 }}>
          <Stamp size={22} color={on ? t.text : t.muted}>{m ? muscleLabel(m) : 'All'}</Stamp>
          <View style={{ height: 3, borderRadius: 2, backgroundColor: on ? (m ? PLATE[m].fill : t.text) : 'transparent' }} />
        </View>
      </Pressable>
    );
  };
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} accessibilityRole="radiogroup" style={{ flexGrow: 0, marginHorizontal: -16 }} contentContainerStyle={{ gap: 20, paddingHorizontal: 16 }}>
      {tab(null)}
      {muscles.map(tab)}
    </ScrollView>
  );
}

/** One choice in the More window: its picture and a few words. */
function MoreRow({ label, title, left, onPress }: { label: string; title: string; left: ReactNode; onPress: () => void }) {
  const t = useTheme();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} android_ripple={{ color: t.soft }} style={{ minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 16 }}>
      <View style={{ width: 40, alignItems: 'center' }}>{left}</View>
      <View style={{ flex: 1 }}><Big size={22}>{title}</Big></View>
      <More />
    </Pressable>
  );
}

/** What to do next, one exercise at a time: its photo, its name, last time's set. The next one looks round the edge; swipe to it. */
function Deck({ list, at, unit, last, tall, onShow, onPick }: { list: Exercise[]; /** The one in front. Only its name shows. */ at: number; unit: Unit; last: DaySheet['last']; /** Room for the photo and the words. */ tall: number; onShow: (i: number) => void; onPick: (e: Exercise) => void }) {
  const t = useTheme();
  const { width } = useLayout();
  const w = width - 32 - (list.length > 1 ? 36 : 0);
  const step = w + 14;
  const photo = Math.round(Math.max(150, Math.min(w, tall - 100)));
  useEffect(() => onShow(0), [onShow]);
  return (
    <ScrollView
      horizontal showsHorizontalScrollIndicator={false} snapToInterval={step} decelerationRate="fast" disableIntervalMomentum
      scrollEventThrottle={32} onScroll={e => onShow(Math.max(0, Math.min(list.length - 1, Math.round(e.nativeEvent.contentOffset.x / step))))}
      style={{ flexGrow: 0, marginHorizontal: -16 }} contentContainerStyle={{ gap: 14, paddingHorizontal: 16 }}>
      {list.map((e, i) => {
        const was = last[e.key]?.sets[0];
        return (
          <Pressable key={e.key} accessibilityRole="button" accessibilityLabel={`${e.name}${was ? `, last time ${setText(was, unit, e)}` : ''}`} onPress={() => onPick(e)} style={({ pressed }) => ({ width: w, opacity: pressed ? 0.8 : 1 })}>
            <View style={{ borderRadius: 20, overflow: 'hidden' }}>
              <ExercisePic ex={e} width={w} height={photo} move={i === at} />
              <View style={{ height: 6, backgroundColor: PLATE[e.muscle].fill }} />
            </View>
            {/* Always room for a name of two lines, so the page stays put when the cards change. */}
            <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 12, paddingTop: 16, minHeight: 88, opacity: i === at ? 1 : 0 }}>
              <View style={{ flex: 1 }}><Stamp size={30} lines={2}>{e.name}</Stamp></View>
              {was ? <SetWords parts={[was]} ex={e} unit={unit} size={26} color={t.muted} /> : null}
            </View>
          </Pressable>
        );
      })}
    </ScrollView>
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
          <Pressable key={e.key} accessibilityRole="button" accessibilityLabel={`${e.name}${was ? `, last time ${setText(was, unit, e)}` : ''}`} onPress={() => onPick(e)} android_ripple={{ color: 'rgba(127,127,127,0.35)', foreground: true }} style={{ width: width ? w : '47%', borderRadius: 14, borderWidth: 1, borderColor: t.line, overflow: 'hidden' }}>
            {width ? <ExercisePic ex={e} width={w} height={Math.round(w * 0.62)} /> : null}
            <View style={{ flex: 1, gap: 2, padding: 10, borderTopWidth: 3, borderColor: PLATE[e.muscle].fill }}>
              <Text numberOfLines={2} style={{ color: t.text, fontFamily: t.bold, fontSize: 14, lineHeight: 18 }}>{e.name}</Text>
              {was ? <Big size={18} color={t.muted}>{setText(was, unit, e)}</Big> : null}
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
  onUnit: (u: Unit) => void; onClose: () => void; onWeigh: (kg: number) => void; onAim: (a: Aim, n: number) => void; onRest: () => void; onSaveSet: (rows: Row[]) => void; onRemoveSet: () => void; onRemoveExercise: () => void; onLogIt: () => void; onLeaveIt: () => void; onEmpty: (did: boolean) => void; onReps: () => void;
};
/** Everything that opens over the page. */
function Windows({ window, unit, ex, entry, carry, prev, goal, weighedKg, aims, total, last, best, hasSets, onUnit, onClose, onWeigh, onAim, onRest, onSaveSet, onRemoveSet, onRemoveExercise, onLogIt, onLeaveIt, onEmpty, onReps }: WindowsProps) {
  switch (window?.kind) {
    case 'weight':
      return <WeighSheet start={weighedKg ?? carry} unit={unit} prev={prev} goal={goal} onUnit={onUnit} onWeigh={onWeigh} onClose={onClose} />;
    case 'aim':
      return <AimSheet aim={window.aim} color={ex?.color} value={window.aim === 'hold' ? Number(entry?.reps) || aims.hold : aims.reps} onPick={n => onAim(window.aim, n)} onClose={onClose} />;
    case 'set':
      return <SetSheet title={`Set ${window.no}`} ex={ex} aim={ex?.timed ? aims.hold : aims.reps} rows={window.rows} unit={unit} onSave={onSaveSet} onRemove={onRemoveSet} onClose={onClose} />;
    case 'about':
      return ex ? <AboutSheet ex={ex} aim={ex.timed ? aims.hold : aims.reps} unit={unit} last={last} best={best} onReps={ex.timed ? undefined : onReps} onRemove={hasSets ? onRemoveExercise : undefined} onClose={onClose} /> : null;
    case 'unlogged':
      return entry ? (
        <Sheet title="Not logged yet" onClose={onClose}>
          <View style={{ alignItems: 'center', gap: 10 }}><RepPlate size={130} parts={[{ reps: Number(entry.reps) || 0, kg: 0 }]} of={ex?.timed ? aims.hold : aims.reps} cuts={ex?.timed ? HOLD_CUTS : undefined} color={ex?.color ?? STEEL} /><Big size={48}>{!ex?.bodyweight && entry.kg === undefined && !entry.weight.trim() ? `–×${entry.reps}` : setText({ kg: rowKg(entry, unit), reps: Number(entry.reps) || 0 }, unit, ex)}</Big></View>
          <Pair>
            <Btn kind="outline" label="Leave it out" onPress={onLeaveIt} />
            <Btn label="Log it" onPress={onLogIt} />
          </Pair>
        </Sheet>
      ) : null;
    case 'rest':
      return (
        <Sheet title="Rest day?" onClose={onClose}>
          <Pair>
            <Btn kind="outline" label="Keep them" onPress={onClose} />
            <Btn kind="danger" label={`Remove ${s(total, 'set')}`} onPress={onRest} />
          </Pair>
        </Sheet>
      );
    case 'empty':
      return (
        <Sheet title={`No sets for ${names(window.muscles)}`} onClose={onClose}>
          <View style={{ alignItems: 'center', paddingVertical: 8 }}><Slices muscles={window.muscles} size={84} ring /></View>
          <Pair>
            <Btn kind="outline" label="I trained it" onPress={() => onEmpty(true)} />
            <Btn label="Leave out" onPress={() => onEmpty(false)} />
          </Pair>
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
    </Sheet>
  );
}

/** Behind an exercise's name: how it moves, last time, and the best so far. */
function AboutSheet({ ex, aim, unit, last, best, onReps, onRemove, onClose }: { ex: Exercise; /** Opens the reps a full set has. Not for holds. */ onReps?: () => void; aim: number; unit: Unit; last?: DaySheet['last'][string]; best: number; onRemove?: () => void; onClose: () => void }) {
  const t = useTheme();
  const [width, setWidth] = useState(0);
  return (
    <Sheet title={ex.name} onClose={onClose}>
      <View onLayout={e => setWidth(e.nativeEvent.layout.width)} style={{ height: 190, alignItems: 'center' }}>{width ? <ExercisePic ex={ex} width={Math.min(width, 285)} height={190} move /> : null}</View>
      {ex.like ? <Muted style={{ textAlign: 'center' }}>{`Like ${ex.like}`}</Muted> : null}
      <Stat label="Last time" value={last ? dayName(last.day) : 'Never'}>
        {last ? (
          <View accessible accessibilityLabel={last.sets.map(x => setText(x, unit, ex)).join(', ')} style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 16, rowGap: 10 }}>
            {bySet(last.sets).map((x, i) => (
              <View key={i} style={{ alignItems: 'center', justifyContent: 'flex-end', gap: 4 }}>
                <RepPlate size={48} parts={x} of={aim} cuts={ex.timed ? HOLD_CUTS : undefined} color={ex.color} />
                <Big size={18}>{x.map(p => setText(p, unit, ex)).join(' + ')}</Big>
              </View>
            ))}
          </View>
        ) : null}
      </Stat>
      {best ? <><Rule /><Stat main label={ex.timed ? 'Longest hold' : 'Best, for one rep'} value={ex.timed ? holdText(best) : `${numText(best, unit)} ${unit}`} /></> : null}
      {onReps ? (
        <>
          <Rule />
          <Pressable accessibilityRole="button" accessibilityLabel={`${aim} reps per set. Change it for every exercise`} onPress={onReps} android_ripple={{ color: t.soft }} style={{ minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <View style={{ flex: 1 }}><Muted>Reps per set</Muted></View><Big size={22}>{String(aim)}</Big><More />
          </Pressable>
        </>
      ) : null}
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
  const stats: [string, string, string?][] = [...(done.count ? [[done.count === 1 ? 'Set' : 'Sets', String(done.count)] as [string, string]] : []), ...(done.prs ? [[done.prs === 1 ? 'PR' : 'PRs', String(done.prs)] as [string, string]] : []), ...(done.kg === null ? [] : [['Body weight', fmtWeight(done.kg, unit), unit] as [string, string, string]])];
  const buttons = (
    <View style={{ flexDirection: 'row', gap: 8 }}>
      <View style={{ flex: 1 }}><Btn kind="outline" label="Edit" onPress={onEdit} /></View>
      <View style={{ flex: 1 }}><Btn label="Done" onPress={onClose} /></View>
    </View>
  );
  return (
    <View style={{ flex: 1 }}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ flexGrow: 1, flexDirection: short ? 'row' : 'column', alignItems: 'center', justifyContent: 'center', gap: short ? 0 : rail ? 40 : 24, padding: 20 }}>
        {done.gym ? <Animated.View pointerEvents="none" style={{ width: short ? '55%' : '100%', maxWidth: 640, transform: [{ translateY: jolt }] }}><WeekBarbell days={week} slam={day} onDay={() => undefined} /></Animated.View> : <Moon size={72} color={STEEL} />}
        <View style={{ width: short ? '45%' : '100%', alignItems: 'center', gap: short ? 12 : 24 }}>
        <View accessibilityLiveRegion="polite" style={{ alignItems: 'center', gap: 6 }}>
          <Stamp header size={40}>{done.gym ? 'Workout saved' : 'Logged'}</Stamp>
          {offline ? <View style={{ flexDirection: 'row', alignItems: 'center' }}><Tag Icon={Smartphone} label="On this phone" say="No signal. Kept on this phone." /><Link label="Try again" onPress={onRetry} /></View> : null}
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
