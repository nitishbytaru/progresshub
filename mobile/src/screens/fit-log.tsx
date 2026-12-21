import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, BackHandler, Keyboard, KeyboardAvoidingView, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { EXERCISE_INK, e1rm, type Exercise } from '../../../src/lib/fit-exercises';
import { VERDICT_MOOD, alertLine, muscleAlert, say, weightVerdict, type FlowGoal, type Mood } from '../../../src/lib/fit-mascot';
import { buildBlocks, inUnit, newRow, numText, planRows, repeatable, rowGap, rowKg, type Block, type DaySheet, type Draft, type Row, type Session } from '../../../src/lib/fit-sheet';
import { addDays, weekStart, type FitLog } from '../../../src/lib/fit-stats';
import { MUSCLES, fmtWeight, fromKg, muscleLabel, parseWeight, unitRange, withArmParts, type Muscle, type Unit } from '../../../src/lib/fit-units';
import { MonthPicker } from '../calendar';
import { localToday, useLoad } from '../data';
import { Dumbo } from '../dumbo';
import { ExercisePicker } from '../exercise-picker';
import { MAX_BACK, keepUnit, loadFitProfile, loadSheet, loadWeights, readDraft, readUnit, saveDay, writeDraft } from '../fit-data';
import { Big, ExercisePic, LIBRARY, PLATE, SessionBar, Stamp, Tap, WeekBarbell, goalDir, ownExercises } from '../fit-kit';
import { DumboSays, GymStep, ScaleStep, StepBar } from '../fit-log-steps';
import { ArrowLeft, CalendarDays, Check, ChevronLeft, ChevronRight, Plus, Repeat2, X } from '../icons';
import { STEEL, useTheme } from '../theme';
import { Btn, IconBtn, Muted } from '../ui';

const dDay = new Intl.DateTimeFormat('en', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
const dayName = (d: string) => dDay.format(new Date(`${d}T00:00:00Z`));
const names = (ms: Muscle[]) => ms.map(muscleLabel).join(' + ');
const STEPS = ['Gym', 'Weight', 'Muscles', 'Sets'];
const [GYM, WEIGHT, PLATES, SETS] = [0, 1, 2, 3];
const s = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`;
const prOf = (r: Row, unit: Unit, best = 0) => best > 0 && r.done && e1rm(rowKg(r, unit), Number(r.reps)) > best;

type Input = React.ComponentRef<typeof TextInput>;
type Base = { logs: FitLog[]; gymBefore: number; goal: FlowGoal | null };

/** The log window: one day at a time, on its own screen above the tabs. */
export function LogDayScreen() {
  const t = useTheme();
  const navigation = useNavigation<any>();
  const wanted = (useRoute().params as { day?: string } | undefined)?.day;
  const insets = useSafeAreaInsets();
  const today = localToday();
  const [day, setDay] = useState(wanted ?? today);
  const [picking, setPicking] = useState(false);
  const { uid, data, stale } = useLoad('log-base', async (id): Promise<Base> => {
    const [w, profile] = await Promise.all([loadWeights(id), loadFitProfile(id)]);
    return { ...w, goal: profile?.goal ?? null };
  });
  const first = addDays(today, -MAX_BACK);
  const name = day === today ? 'Today' : day === addDays(today, -1) ? 'Yesterday' : dayName(day);
  const go = (d: string) => { Keyboard.dismiss(); setPicking(false); setDay(d); };
  const arrow = (label: string, off: boolean, to: string, Icon: typeof ChevronLeft) => <View style={{ opacity: off ? 0.3 : 1 }}><IconBtn label={label} onPress={() => !off && go(to)}><Icon size={22} color={t.text} /></IconBtn></View>;
  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: t.bg, paddingTop: insets.top, paddingLeft: insets.left, paddingRight: insets.right }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 4 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', flexShrink: 1 }}>
          {arrow('Day before', day <= first, addDays(day, -1), ChevronLeft)}
          <Pressable accessibilityRole="button" accessibilityLabel={`${name}. Pick another day`} accessibilityState={{ expanded: picking }} onPress={() => { Keyboard.dismiss(); setPicking(!picking); }} style={{ minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 1, paddingHorizontal: 4 }}>
            <CalendarDays size={20} color={t.muted} />
            <Stamp size={24} lines={1}>{name}</Stamp>
          </Pressable>
          {arrow('Day after', day >= today, addDays(day, 1), ChevronRight)}
        </View>
        <IconBtn label="Close" onPress={() => navigation.goBack()}><X size={22} color={t.text} /></IconBtn>
      </View>
      {picking ? (
        <ScrollView contentContainerStyle={{ padding: 16, width: '100%', maxWidth: 440, alignSelf: 'center' }}>
          <MonthPicker value={day} min={first} max={today} onPick={go} />
        </ScrollView>
      ) : data ? (
        <DayLoader key={day} uid={uid} day={day} today={today} base={data} onClose={() => navigation.goBack()} />
      ) : (
        <View style={{ flex: 1, padding: 24, justifyContent: 'center' }}>{stale ? <Muted style={{ textAlign: 'center' }}>Couldn't load your logs. Check your connection, then open this again.</Muted> : <ActivityIndicator color={t.accent} />}</View>
      )}
    </KeyboardAvoidingView>
  );
}

type LoaderProps = { uid: string; day: string; today: string; base: Base; onClose: () => void };
/** Reads the draft first (it is on the phone), then the day's sets while the weight can already be filled in. */
function DayLoader({ uid, day, today, base, onClose }: LoaderProps) {
  const [start, setStart] = useState<{ draft: Draft | null; unit: Unit; round: number } | null>(null);
  const [sheet, setSheet] = useState<DaySheet | null>(null);
  const [failed, setFailed] = useState(false);
  const [round, setRound] = useState(0);
  // What this screen saved itself, so "Change something" starts from it without another trip.
  const [mine, setMine] = useState<FitLog | null>(null);
  useEffect(() => {
    let live = true;
    Promise.all([readDraft(uid, day), readUnit()]).then(([draft, unit]) => live && setStart({ draft, unit, round }));
    setFailed(false);
    loadSheet(uid, day).then(x => live && setSheet(x), () => live && setFailed(true));
    return () => {
      live = false;
    };
  }, [uid, day, round]);
  const logs = useMemo(() => (mine ? [mine, ...base.logs.filter(l => l.day !== mine.day)] : base.logs), [mine, base.logs]);
  if (!start) return null;
  return (
    <LogDay
      key={start.round}
      uid={uid}
      day={day}
      today={today}
      logs={logs}
      gymBefore={base.gymBefore}
      profileGoal={base.goal}
      draft={start.draft}
      startUnit={start.unit}
      sheet={sheet}
      failed={failed}
      onRetry={() => { setFailed(false); loadSheet(uid, day).then(setSheet, () => setFailed(true)); }}
      onEdit={() => { setStart(null); setSheet(null); setRound(r => r + 1); }}
      onSaved={setMine}
      onClose={onClose}
    />
  );
}

type DayProps = {
  uid: string; day: string; today: string; logs: FitLog[]; gymBefore: number; profileGoal: FlowGoal | null;
  draft: Draft | null; startUnit: Unit; sheet: DaySheet | null; failed: boolean;
  onRetry: () => void; onEdit: () => void; onSaved: (l: FitLog) => void; onClose: () => void;
};

/**
 * One day in four steps, with Dumbo reacting to each answer, as on the website (src/components/fit/log-day.tsx): gym or
 * rest, the scale, muscles, then each exercise as a small table. Any step can be opened at any time. Rows arrive filled
 * in from last time; typing in one ticks it. Only ticked sets are saved, and anything unsaved stays on the phone.
 */
function LogDay({ uid, day, today, logs, gymBefore, profileGoal, draft, startUnit, sheet, failed, onRetry, onEdit, onSaved, onClose }: DayProps) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const saved = useMemo(() => logs.find(l => l.day === day) ?? null, [logs, day]);
  const prev = useMemo(() => logs.filter(l => l.day < day).sort((a, b) => b.day.localeCompare(a.day))[0] ?? null, [logs, day]);
  const startKg = saved?.kg ?? prev?.kg ?? null;
  const keptWeight = Boolean(draft?.weightTouched && draft.unit === startUnit);

  const [unit, setUnit] = useState<Unit>(startUnit);
  const [weight, setWeight] = useState(() => (keptWeight ? draft!.weight : fmtWeight(startKg ?? 70, startUnit)));
  const [weightTouched, setWeightTouched] = useState(keptWeight);
  const [gym, setGym] = useState<boolean | null>(draft ? draft.gym : saved?.gym ?? null);
  const [muscles, setMuscles] = useState<Muscle[]>(draft?.muscles ?? saved?.muscles ?? []);
  const [edited, setEdited] = useState<Block[] | null>(null);
  const [removed, setRemoved] = useState<string[]>(draft?.removed ?? []);
  const [dirty, setDirty] = useState(Boolean(draft));
  const [picking, setPicking] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [alert, setAlert] = useState<{ text: string; tint: string } | null>(null);
  const [undo, setUndo] = useState<{ text: string; blocks: Block[]; removed: string[] } | null>(null);
  const [done, setDone] = useState<Done | null>(null);
  const [pending, setPending] = useState(false);
  // A saved gym day opens on its sets: the rest is answered already.
  const [step, setStep] = useState(saved?.gym && !draft ? SETS : GYM);
  const [revealed, setRevealed] = useState(false);
  const [weighed, setWeighed] = useState(Boolean(draft ? draft.weighed : saved));
  const [goal, setGoal] = useState(profileGoal);
  const [mood, setMood] = useState<Mood>(saved?.gym && !draft ? 'idle' : 'curious');
  const [tint, setTint] = useState(STEEL);
  const [speech, setSpeech] = useState(() => say(saved?.gym && !draft ? 'sets' : 'gymAsk', day));
  const moveOn = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const fields = useRef(new Map<string, Input>());
  useEffect(() => () => clearTimeout(moveOn.current), []);

  // Android's back button: out of the exercise list first, then out of the day.
  useEffect(() => {
    if (!picking) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { setPicking(false); return true; });
    return () => sub.remove();
  }, [picking]);

  const base = useMemo(() => (sheet ? inUnit(buildBlocks(sheet, draft, draft?.unit ?? startUnit), draft?.unit ?? startUnit, unit) : []), [sheet, draft, startUnit, unit]);
  const blocks = edited ?? base;
  const own = useMemo(() => ownExercises(sheet?.custom ?? []), [sheet]);
  const all = useMemo(() => [...LIBRARY, ...own], [own]);
  const byKey = useMemo(() => new Map(all.map(e => [e.key, e])), [all]);
  const ticked = blocks.flatMap(b => b.rows.filter(r => r.done).map(r => ({ key: b.key, r })));
  const planned = blocks.reduce((n, b) => n + b.rows.length, 0);
  const unticked = planned - ticked.length;
  const onBar = ticked.map(({ key, r }) => ({ id: r.id, day, exercise_key: key, muscle: byKey.get(key)?.muscle ?? ('chest' as Muscle), set_no: 1, reps: Number(r.reps), weight_kg: rowKg(r, unit) }));

  useEffect(() => {
    if (dirty && !done) writeDraft(uid, day, { weight, weighed, weightTouched, unit, gym, muscles, blocks: sheet ? blocks : draft?.blocks ?? null, removed });
  }, [dirty, done, uid, day, weight, weighed, weightTouched, unit, gym, muscles, blocks, removed, sheet, draft]);
  useEffect(() => {
    if (!undo) return;
    const timer = setTimeout(() => setUndo(null), 7000);
    return () => clearTimeout(timer);
  }, [undo]);

  const touch = () => { setDirty(true); setNote(null); };
  const change = (fn: (bs: Block[]) => Block[]) => { touch(); setEdited(cur => fn(cur ?? base)); };
  const setRow = (key: string, id: string, fn: (r: Row) => Row) => change(bs => bs.map(b => (b.key === key ? { ...b, rows: b.rows.map(r => (r.id === id ? fn(r) : r)) } : b)));
  /** Keeps saved sets that come off the day, so saving can delete them. */
  const takeOff = (text: string, rows: Row[], next: (bs: Block[]) => Block[]) => {
    const stored = new Set(sheet?.sets.map(x => x.id));
    setUndo({ text, blocks, removed });
    setRemoved(x => [...x, ...rows.filter(r => stored.has(r.id)).map(r => r.id)]);
    change(next);
  };
  const react = (m: Mood, text?: string, colour?: string) => {
    setMood(m);
    if (text) setSpeech(text);
    if (colour) setTint(colour);
  };

  // ---- Weight
  const parsed = parseWeight(weight, unit);
  const kg = 'kg' in parsed ? parsed.kg : null;
  const problem = 'error' in parsed ? parsed.error : null;
  const delta = kg !== null && prev ? Math.round((kg - prev.kg) * 10) / 10 : null;
  const verdict = weightVerdict(delta, goal ?? 'maintain');
  const typeWeight = (text: string) => { touch(); setRevealed(false); setWeighed(false); setWeightTouched(true); setWeight(text); };
  const turnDial = (v: number) => {
    typeWeight(v.toFixed(1));
    const was = prev ? fromKg(prev.kg, unit) : v;
    react(Math.abs(v - was) < 0.05 ? 'idle' : v > was ? 'thinking' : 'curious');
  };
  const weighIn = () => {
    if (kg === null) return setNote(problem);
    Keyboard.dismiss();
    touch();
    setRevealed(true);
    setWeighed(true);
    const key = verdict === 'toward' ? (goal === 'lose' ? 'towardLose' : goal === 'gain' ? 'towardGain' : 'towardMaintain') : verdict;
    const big = verdict === 'toward' && delta !== null && Math.abs(delta) >= 0.5;
    react(big ? 'flex' : VERDICT_MOOD[verdict], say(key, `${day}${kg}`, { d: delta === null ? '' : `${Math.abs(fromKg(delta, unit)).toFixed(1)} ${unit}` }));
  };
  const switchUnit = (u: Unit) => {
    if (u === unit) return;
    if (kg !== null) setWeight(fmtWeight(weightTouched ? kg : startKg ?? kg, u));
    setEdited(inUnit(blocks, unit, u));
    setUnit(u);
    keepUnit(u);
  };

  // ---- Steps
  const fills = [gym === null ? 0 : 1, weighed ? 1 : weightTouched ? 0.5 : 0, muscles.length ? 1 : 0, planned ? ticked.length / planned : 0];
  const steps = STEPS.map((name, i) => ({ name, fill: fills[i] })).slice(0, gym === false ? 2 : 4);
  const go = (to: number, quiet = false) => {
    clearTimeout(moveOn.current);
    Keyboard.dismiss();
    setStep(to);
    setNote(null);
    scroll.current?.scrollTo({ y: 0, animated: false });
    // "quiet" keeps the reaction to the last answer on screen.
    if (quiet) return;
    const date = day === today ? 'Today' : dayName(day);
    if (to === GYM) react('curious', say('gymAsk', day));
    if (to === WEIGHT) react('curious', saved ? say('dateExisting', day, { date, kg: `${fmtWeight(saved.kg, unit)} ${unit}` }) : say('weighIn', day));
    if (to === PLATES) react('curious', say('muscles', day));
    if (to === SETS) react(ticked.length ? 'proud' : 'curious', say(blocks.length ? 'sets' : 'setsNew', day));
  };
  const gymDay = gymBefore + logs.filter(l => l.gym && l.day < day).length + 1;
  const pickGym = (g: boolean) => {
    if (!g && ticked.length) return setNote(`Untick your ${s(ticked.length, 'set')} first, then mark it a rest day.`);
    touch();
    setGym(g);
    if (g) react('flex', say('gymYes', day, { n: gymDay }));
    else {
      setMuscles([]);
      setAlert(null);
      react('sleepy', say('rest', day), STEEL);
    }
    clearTimeout(moveOn.current);
    moveOn.current = setTimeout(() => go(WEIGHT, true), 550);
  };

  // ---- Muscles
  const toggle = (m: Muscle) => {
    touch();
    const on = muscles.includes(m);
    setGym(true);
    setMuscles(on ? muscles.filter(x => x !== m) : [...muscles, m]);
    const fill = PLATE[m].fill;
    const found = on ? null : muscleAlert(logs, day, m);
    const warn = found && (found.kind === 'twice' || found.kind === 'thrice' || found.kind === 'yesterday') ? found : null;
    if (on) react('curious', undefined, STEEL);
    else if (warn) react('sore', say('ouch', `${day}${m}`), fill);
    else if (found) react(found.mood, alertLine(found, `${day}${m}`), fill);
    else react('flex', say(`pick_${m}` as const, `${day}${m}`), fill);
    setAlert(warn ? { text: alertLine(warn, `${day}${m}`), tint: fill } : null);
  };
  const addMuscles = (ms: Muscle[]) => { setGym(true); setMuscles(cur => [...cur, ...ms.filter(m => !cur.includes(m))]); };

  // ---- Exercises
  const addExercise = (ex: Exercise) => {
    addMuscles([ex.muscle]);
    change(bs => (bs.some(b => b.key === ex.key) ? bs : [...bs, { key: ex.key, rows: planRows(sheet?.last[ex.key]?.sets, unit) }]));
  };
  const repeat = (x: Session) => {
    addMuscles(x.muscles);
    change(bs => [...bs, ...x.exercises.filter(e => !bs.some(b => b.key === e.key)).map(e => ({ key: e.key, rows: planRows(e.sets, unit) }))]);
    go(SETS, true);
    react('happy', say('sets', day));
  };
  const removeBlock = (b: Block) => takeOff(`${byKey.get(b.key)?.name ?? 'Exercise'} removed`, b.rows, bs => bs.filter(x => x.key !== b.key));
  const gapOf = (b: Block, r: Row) => rowGap(r, unit, byKey.get(b.key)?.bodyweight);
  const tick = (b: Block, r: Row) => {
    const gap = gapOf(b, r);
    if (!r.done && gap) {
      setNote(gap === 'reps' ? 'How many reps? Then tick it.' : 'How heavy? Then tick it.');
      return fields.current.get(`${r.id}-${gap}`)?.focus();
    }
    setRow(b.key, r.id, x => ({ ...x, done: !x.done }));
    if (r.done) return;
    const pr = prOf({ ...r, done: true }, unit, sheet?.bests[b.key]);
    react(pr ? 'shocked' : 'flex', say(pr ? 'pr' : ticked.length + 1 === planned ? 'allDone' : 'setDone', `${r.id}${ticked.length}`), byKey.get(b.key)?.color);
  };
  const type = (b: Block, r: Row, patch: Partial<Row>) =>
    setRow(b.key, r.id, x => {
      const n = { ...x, ...patch };
      return { ...n, done: !gapOf(b, n) };
    });
  const tickAll = (keys: string[]) => {
    react('flex', say('allDone', day));
    change(bs => bs.map(b => (keys.includes(b.key) ? { ...b, rows: b.rows.map(r => ({ ...r, done: r.done || !gapOf(b, r) })) } : b)));
  };
  const addRow = (b: Block) => {
    const p = b.rows.at(-1);
    const copy = p && !gapOf(b, p) ? { reps: Number(p.reps), kg: rowKg(p, unit) } : null;
    change(bs => bs.map(x => (x.key === b.key ? { ...x, rows: [...x.rows, newRow(copy, unit)] } : x)));
  };
  const removeRow = (b: Block, r: Row) => (b.rows.length === 1 ? removeBlock(b) : takeOff('Set removed', [r], bs => bs.map(x => (x.key === b.key ? { ...x, rows: x.rows.filter(y => y.id !== r.id) } : x))));
  /** Enter walks the sheet: weight, reps, next set. */
  const next = (id: string) => {
    const order = blocks.flatMap(b => b.rows.flatMap(r => [`${r.id}-weight`, `${r.id}-reps`]));
    const to = fields.current.get(order[order.indexOf(id) + 1]);
    if (to) to.focus();
    else Keyboard.dismiss();
  };

  // ---- Save
  async function save() {
    if (kg === null) {
      go(WEIGHT);
      return setNote(problem);
    }
    const isGym = ticked.length > 0 || gym === true;
    const picked = new Set([...muscles, ...onBar.map(x => x.muscle)]);
    const list = isGym ? MUSCLES.filter(m => picked.has(m)) : [];
    const stored = sheet?.sets.map(x => x.id) ?? [];
    const keep = new Set(ticked.map(x => x.r.id));
    // A saved set that was unticked comes off the day too.
    const gone = [...new Set([...removed, ...blocks.flatMap(b => b.rows.map(r => r.id)).filter(id => stored.includes(id) && !keep.has(id))])];
    Keyboard.dismiss();
    setNote(null);
    setPending(true);
    react('thinking', say('saving', day));
    const savedKg = weightTouched || startKg === null ? kg : startKg;
    const wrong = await saveDay(uid, { day, kg: saved && !weightTouched ? null : savedKg, gym: isGym, muscles: list, sets: ticked.map(({ key, r }) => ({ id: r.id, exercise: key, reps: Number(r.reps), kg: rowKg(r, unit) })), removed: gone }, sheet?.custom ?? []).catch(() => 'No connection. What you typed is kept here: try again in a moment.');
    setPending(false);
    if (wrong) {
      react('sad', say('error', day));
      return setNote(wrong);
    }
    writeDraft(uid, day, null);
    onSaved({ day, kg: savedKg, gym: isGym, muscles: list });
    setDone({ sets: onBar, prs: ticked.filter(x => prOf(x.r, unit, sheet?.bests[x.key])).length, kg: savedKg, gym: isGym, muscles: list });
  }

  const colorOf = useCallback((key: string) => byKey.get(key)?.color ?? STEEL, [byKey]);
  if (done) return <Saved day={day} today={today} logs={logs} unit={unit} done={done} onEdit={onEdit} onClose={onClose} />;
  if (picking && sheet) {
    return (
      <ExercisePicker
        all={all}
        unit={unit}
        muscles={muscles}
        last={sheet.last}
        added={new Set(blocks.map(b => b.key))}
        onAdd={addExercise}
        onRemove={key => { const b = blocks.find(x => x.key === key); if (b) removeBlock(b); }}
        onDone={() => setPicking(false)}
        bottom={insets.bottom}
      />
    );
  }

  const again = sheet && !blocks.length ? repeatable(sheet.sessions, withArmParts(muscles)) : [];
  const main =
    step === GYM ? { label: 'Next', run: () => go(WEIGHT) }
      : step === WEIGHT && !revealed ? { label: 'Weigh in', run: weighIn }
        : step === WEIGHT && gym !== false ? { label: gym === null ? 'Next' : 'Next: muscles', run: () => go(gym === null ? GYM : PLATES) }
          : step === PLATES ? { label: muscles.length ? 'Next: sets' : 'Skip muscles', run: () => go(SETS) }
            : { label: ticked.length ? `Save ${s(ticked.length, 'set')}` : gym === false ? 'Save rest day' : 'Save gym day', run: save };
  const repeats = again.map(x => (
    <Pressable key={x.day} accessibilityRole="button" accessibilityLabel={`Repeat ${names(x.muscles)} from ${dayName(x.day)}`} onPress={() => repeat(x)} android_ripple={{ color: t.soft }} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 16, borderWidth: 1, borderColor: t.line, overflow: 'hidden' }}>
      <View style={{ flexDirection: 'row' }}>
        {x.exercises.slice(0, 3).map((e, i) => <View key={e.key} style={{ marginLeft: i ? -16 : 0, borderRadius: 24, borderWidth: 2, borderColor: t.bg }}><ExercisePic ex={byKey.get(e.key)!} width={44} height={44} round /></View>)}
      </View>
      <View style={{ flex: 1 }}>
        <Big size={20}>{`Repeat ${names(x.muscles)}`}</Big>
        <Muted>{`${dayName(x.day)} · ${s(x.exercises.length, 'exercise')}, ${s(x.exercises.reduce((n, e) => n + e.sets.length, 0), 'set')}`}</Muted>
      </View>
      <Repeat2 size={20} color={t.text} />
    </Pressable>
  ));
  const link = (label: string, onPress: () => void) => (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={{ minHeight: 48, justifyContent: 'center', paddingHorizontal: 8 }}>
      <Text style={{ color: t.text, fontFamily: t.bold, fontSize: 14, textDecorationLine: 'underline' }}>{label}</Text>
    </Pressable>
  );

  return (
    <View style={{ flex: 1 }}>
      <StepBar steps={steps} at={step} onGo={i => go(i)} />
      <ScrollView ref={scroll} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 24, gap: 14 }}>
        <DumboSays mood={mood} tint={tint} text={speech} small={step === SETS} />
        {draft ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, paddingHorizontal: 16, borderBottomWidth: 1, borderColor: t.line }}>
            <View style={{ flex: 1 }}><Muted>Not saved yet. Pick up where you left off.</Muted></View>
            {link('Start over', () => { writeDraft(uid, day, null); setDirty(false); onEdit(); })}
          </View>
        ) : null}

        {step === GYM ? (
          <View style={{ gap: 14, paddingHorizontal: 16 }}>
            <Stamp header size={24}>Gym or rest?</Stamp>
            <GymStep gym={gym} gymDay={gymDay} onPick={pickGym} />
          </View>
        ) : null}

        {step === WEIGHT ? (
          <View style={{ gap: 10, paddingHorizontal: 16 }}>
            <Stamp header size={24}>Step on the scale</Stamp>
            <ScaleStep text={weight} value={Math.round(fromKg(kg ?? startKg ?? 70, unit) * 10) / 10} unit={unit} {...unitRange(unit)} revealed={revealed} verdict={verdict} delta={delta === null ? null : fromKg(delta, unit)} since={prev ? dayName(prev.day) : null} dir={goalDir(goal)} onText={typeWeight} onValue={turnDial} onUnit={switchUnit} onEnter={weighIn} />
            {profileGoal === null ? (
              <View accessibilityRole="radiogroup" accessibilityLabel="Your goal" style={{ flexDirection: 'row', gap: 8 }}>
                {([['lose', 'Cut'], ['maintain', 'Maintain'], ['gain', 'Bulk']] as const).map(([g, label]) => (
                  <Pressable key={g} accessibilityRole="radio" accessibilityLabel={label} accessibilityState={{ checked: goal === g }} onPress={() => { setGoal(g); setRevealed(false); }} style={{ flex: 1, minHeight: 48, borderRadius: 24, borderWidth: 1, alignItems: 'center', justifyContent: 'center', borderColor: goal === g ? t.accent : t.line, backgroundColor: goal === g ? t.accent : 'transparent' }}>
                    <Text maxFontSizeMultiplier={1.2} style={{ color: goal === g ? t.accentInk : t.text, fontFamily: t.bold, fontSize: 14 }}>{label}</Text>
                  </Pressable>
                ))}
              </View>
            ) : null}
          </View>
        ) : null}

        {step === PLATES ? (
          <View style={{ gap: 14, paddingHorizontal: 16 }}>
            <Stamp header size={24}>What did you train?</Stamp>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 10 }}>
              {MUSCLES.map(m => {
                const on = muscles.includes(m);
                const fill = PLATE[m].fill;
                return (
                  <Tap key={m} role="checkbox" on={on} label={muscleLabel(m)} onPress={() => toggle(m)} style={{ width: '25%', minHeight: 92 }}>
                    <View style={{ alignItems: 'center', gap: 7, paddingVertical: 6 }}>
                      <View style={{ width: 60, height: 60, borderRadius: 30, borderWidth: 6, alignItems: 'center', justifyContent: 'center', borderColor: fill, backgroundColor: on ? fill : 'transparent' }}>{on ? <Check size={26} color={EXERCISE_INK} strokeWidth={3.5} /> : <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: STEEL }} />}</View>
                      <Text maxFontSizeMultiplier={1.2} style={{ color: on ? t.text : t.muted, fontFamily: t.bold, fontSize: 13 }}>{muscleLabel(m)}</Text>
                    </View>
                  </Tap>
                );
              })}
            </View>
            {alert ? (
              <View accessibilityLiveRegion="polite" style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: alert.tint }} />
                <View style={{ flex: 1 }}><Muted>{alert.text}</Muted></View>
              </View>
            ) : null}
            {repeats}
          </View>
        ) : null}

        {step === SETS ? (
          <View>
            <View style={{ minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16 }}>
              <Stamp header size={24}>Sets</Stamp>
              {unticked > 1 ? link('Tick all', () => tickAll(blocks.map(b => b.key))) : null}
            </View>
            {!sheet && !failed ? <ActivityIndicator accessibilityLabel="Loading your sets" color={t.accent} style={{ margin: 24 }} /> : null}
            {!sheet && failed ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16 }}>
                <View style={{ flex: 1 }}><Muted>Your sets didn't load. Your weight can still be saved.</Muted></View>
                {link('Try again', onRetry)}
              </View>
            ) : null}
            {repeats.length ? <View style={{ gap: 8, paddingHorizontal: 16, paddingTop: 8 }}>{repeats}</View> : null}
            {blocks.map((b, i) => (
              <ExerciseBlock key={b.key} first={!i} block={b} ex={byKey.get(b.key)} unit={unit} last={sheet?.last[b.key]} best={sheet?.bests[b.key]} fields={fields.current} onNext={next} onTick={r => tick(b, r)} onType={(r, patch) => type(b, r, patch)} onTickAll={() => tickAll([b.key])} onAddRow={() => addRow(b)} onRemoveRow={r => removeRow(b, r)} onRemove={() => removeBlock(b)} />
            ))}
            <View style={{ padding: 16 }}>
              <Pressable accessibilityRole="button" disabled={!sheet} onPress={() => { Keyboard.dismiss(); setPicking(true); }} android_ripple={{ color: t.soft }} style={{ minHeight: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 16, borderWidth: 1, borderStyle: 'dashed', borderColor: t.muted, opacity: sheet ? 1 : 0.4 }}>
                <Plus size={20} color={t.text} />
                <Text style={{ color: t.text, fontFamily: t.bold, fontSize: 16 }}>Add exercise</Text>
              </Pressable>
            </View>
          </View>
        ) : null}
      </ScrollView>

      {/* Always in reach: the bar filling up, anything to fix, and the one save. */}
      <View style={{ gap: 8, paddingHorizontal: 16, paddingTop: 10, paddingBottom: 12 + insets.bottom, borderTopWidth: 1, borderColor: t.line }}>
        {undo ? (
          <View accessibilityLiveRegion="polite" style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <View style={{ flex: 1 }}><Muted>{undo.text}</Muted></View>
            {link('Undo', () => { setEdited(undo.blocks); setRemoved(undo.removed); setUndo(null); })}
          </View>
        ) : null}
        {step === SETS && ticked.length ? <SessionBar sets={onBar} colorOf={colorOf} /> : null}
        {note ? <Text accessibilityRole="alert" accessibilityLiveRegion="assertive" style={{ color: t.text, fontFamily: t.bold, fontSize: 14, lineHeight: 20 }}>{note}</Text> : null}
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {step > GYM ? <View style={{ borderWidth: 1, borderColor: t.line, borderRadius: 26 }}><IconBtn label="Back a step" onPress={() => go(step - 1)}><ArrowLeft size={20} color={t.text} /></IconBtn></View> : null}
          <View style={{ flex: 1 }}><Btn label={main.label} onPress={main.run} busy={pending} disabled={step === GYM && gym === null} /></View>
        </View>
        {step === SETS && ticked.length && unticked ? <Muted style={{ fontSize: 13, textAlign: 'center' }}>{`${unticked} not ticked won't be saved`}</Muted> : null}
      </View>
    </View>
  );
}

type BlockProps = {
  first: boolean; block: Block; ex?: Exercise; unit: Unit; last?: DaySheet['last'][string]; best?: number; fields: Map<string, Input>;
  onNext: (id: string) => void; onTick: (r: Row) => void; onType: (r: Row, patch: Partial<Row>) => void; onTickAll: () => void; onAddRow: () => void; onRemoveRow: (r: Row) => void; onRemove: () => void;
};
/** One exercise as a small table: last time, weight, reps, done. */
function ExerciseBlock({ first, block, ex, unit, last, best, fields, onNext, onTick, onType, onTickAll, onAddRow, onRemoveRow, onRemove }: BlockProps) {
  const t = useTheme();
  const name = ex?.name ?? 'Deleted exercise';
  const color = ex?.color ?? STEEL;
  const bw = ex?.bodyweight;
  const open = block.rows.filter(r => !r.done).length;
  const cell = (r: Row, i: number, f: 'weight' | 'reps') => {
    const id = `${r.id}-${f}`;
    return (
      <TextInput
        ref={el => { if (el) fields.set(id, el); else fields.delete(id); }}
        accessibilityLabel={`${name}, set ${i + 1}: ${f === 'reps' ? 'reps' : `${bw ? 'added weight' : 'weight'} in ${unit}`}`}
        value={r[f]}
        placeholder={f === 'weight' && bw ? 'BW' : '–'}
        placeholderTextColor={t.muted}
        keyboardType={f === 'weight' ? 'decimal-pad' : 'number-pad'}
        returnKeyType="next"
        submitBehavior="submit"
        selectTextOnFocus
        selectionColor={t.muted}
        cursorColor={t.accent}
        maxFontSizeMultiplier={1.2}
        onSubmitEditing={() => onNext(id)}
        onChangeText={v => onType(r, f === 'weight' ? { weight: v.replace(/[^\d.,]/g, '').slice(0, 6), kg: undefined } : { reps: v.replace(/\D/g, '').slice(0, 3) })}
        style={{ flex: 1, minWidth: 0, height: 48, padding: 0, borderRadius: 10, borderWidth: 1, borderColor: r.done ? t.muted : t.line, textAlign: 'center', color: r.done ? t.text : t.muted, fontFamily: t.num, fontSize: 24, includeFontPadding: false, fontVariant: ['tabular-nums'] }}
      />
    );
  };
  const head = (text: string, style?: object) => <Text maxFontSizeMultiplier={1.2} style={[{ color: t.muted, fontFamily: t.bold, fontSize: 12, textAlign: 'center' }, style]}>{text}</Text>;
  return (
    <View style={{ gap: 8, paddingHorizontal: 16, paddingVertical: 14, borderTopWidth: first ? 0 : 1, borderColor: t.line }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        {ex ? <View style={{ padding: 2, borderRadius: 10, backgroundColor: color }}><ExercisePic ex={ex} width={60} height={40} /></View> : null}
        <Text accessibilityRole="header" style={{ flex: 1, color: t.text, fontFamily: t.bold, fontSize: 16, lineHeight: 21 }}>{name}</Text>
        {open > 1 ? (
          <Pressable accessibilityRole="button" accessibilityLabel={`Tick every set of ${name}`} onPress={onTickAll} style={{ minHeight: 48, justifyContent: 'center', paddingHorizontal: 8 }}>
            <Text style={{ color: t.muted, fontFamily: t.bold, fontSize: 14 }}>{`Tick ${open}`}</Text>
          </Pressable>
        ) : null}
        <IconBtn label={`Remove ${name}`} onPress={onRemove}><X size={18} color={t.muted} /></IconBtn>
      </View>
      <View importantForAccessibility="no-hide-descendants" style={{ flexDirection: 'row', gap: 8 }}>
        {head('Last', { width: 58, textAlign: 'left' })}
        {head(bw ? `+ ${unit}` : unit, { flex: 1 })}
        {head('Reps', { flex: 1 })}
        {head('Done', { width: 48 })}
        <View style={{ width: 32 }} />
      </View>
      {block.rows.map((r, i) => {
        const was = last?.sets[i];
        return (
          <View key={r.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <View style={{ width: 58 }}>
              {prOf(r, unit, best) ? (
                <View style={{ alignSelf: 'flex-start', paddingHorizontal: 9, paddingVertical: 2, borderRadius: 12, backgroundColor: color }}><Text maxFontSizeMultiplier={1.2} style={{ color: EXERCISE_INK, fontFamily: t.bold, fontSize: 12 }}>PR</Text></View>
              ) : (
                <Text maxFontSizeMultiplier={1.1} numberOfLines={1} adjustsFontSizeToFit style={{ color: t.muted, fontFamily: t.body, fontSize: 14 }}>{was ? `${was.kg ? numText(was.kg, unit) : 'BW'}×${was.reps}` : 'new'}</Text>
              )}
            </View>
            {cell(r, i, 'weight')}
            {cell(r, i, 'reps')}
            <Tap role="checkbox" on={r.done} label={`${name}, set ${i + 1} done`} onPress={() => onTick(r)} style={{ width: 48, height: 48 }}>
              <View style={{ flex: 1, borderRadius: 24, borderWidth: 2, alignItems: 'center', justifyContent: 'center', borderColor: r.done ? color : t.line, backgroundColor: r.done ? color : 'transparent' }}><Check size={22} color={r.done ? EXERCISE_INK : t.muted} strokeWidth={3.25} /></View>
            </Tap>
            <Pressable accessibilityRole="button" accessibilityLabel={`${name}: remove set ${i + 1}`} hitSlop={6} onPress={() => onRemoveRow(r)} style={{ width: 32, height: 48, alignItems: 'center', justifyContent: 'center' }}><X size={16} color={t.muted} /></Pressable>
          </View>
        );
      })}
      <Pressable accessibilityRole="button" accessibilityLabel={`Add a set of ${name}`} onPress={onAddRow} style={{ minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', paddingRight: 12 }}>
        <Plus size={16} color={t.muted} />
        <Text style={{ color: t.muted, fontFamily: t.bold, fontSize: 14 }}>Add set</Text>
      </Pressable>
    </View>
  );
}

type Done = { sets: React.ComponentProps<typeof SessionBar>['sets']; prs: number; kg: number; gym: boolean; muscles: Muscle[] };
/** The payoff: Dumbo, the day's numbers, and the week with the new plate on it. */
function Saved({ day, today, logs, unit, done, onEdit, onClose }: { day: string; today: string; logs: FitLog[]; unit: Unit; done: Done; onEdit: () => void; onClose: () => void }) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const week = Array.from({ length: 7 }, (_, i) => addDays(weekStart(day), i)).map(d => {
    const l = logs.find(x => x.day === d);
    return { day: d, muscles: l?.muscles ?? [], state: l?.gym ? ('done' as const) : l ? ('rest' as const) : ('future' as const), isToday: d === today, text: `${dayName(d)}: ${l?.gym ? names(l.muscles) || 'gym' : l ? 'rest day' : 'not logged'}` };
  });
  const stats = [[unit, fmtWeight(done.kg, unit)], ...(done.sets.length ? [['Sets', String(done.sets.length)]] : []), ...(done.prs ? [[done.prs === 1 ? 'PR' : 'PRs', String(done.prs)]] : [])];
  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ flexGrow: 1, alignItems: 'center', justifyContent: 'center', gap: 24, padding: 20 }}>
        <Dumbo mood={done.prs ? 'flex' : done.gym ? 'proud' : 'sleepy'} tint={done.muscles.length ? PLATE[done.muscles[0]].fill : undefined} size={190} />
        <View accessibilityLiveRegion="polite" style={{ alignItems: 'center', gap: 6 }}>
          <Stamp header size={40}>{done.gym ? 'Bar loaded' : 'Logged'}</Stamp>
          <Muted style={{ textAlign: 'center' }}>{say(done.gym ? 'saved' : 'rest', day)}</Muted>
        </View>
        <View style={{ flexDirection: 'row', gap: 32 }}>
          {stats.map(([label, v]) => (
            <View key={label} accessible style={{ alignItems: 'center' }}>
              <Big size={46}>{v}</Big>
              <Muted>{label}</Muted>
            </View>
          ))}
        </View>
        {done.gym ? <View pointerEvents="none" style={{ alignSelf: 'stretch' }}><WeekBarbell days={week} onDay={() => undefined} /></View> : null}
      </ScrollView>
      <View style={{ flexDirection: 'row', gap: 8, padding: 16, paddingTop: 12, paddingBottom: 12 + insets.bottom, borderTopWidth: 1, borderColor: t.line }}>
        <View style={{ flex: 1 }}><Btn kind="outline" label="Change something" onPress={onEdit} /></View>
        <View style={{ flex: 1 }}><Btn label="Done" onPress={onClose} /></View>
      </View>
    </View>
  );
}
