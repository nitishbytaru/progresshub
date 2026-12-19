import React, { useMemo, useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { Flag, Minus, Plus, Trash2 } from '../icons';
import { fmt, fmtDateShort } from '../../../src/lib/format';
import { fallbackPlan, mergeWeek, musclesText, type WeekPlanRow } from '../../../src/lib/fit-coach-plan';
import { EXERCISES, EXERCISE_BY_KEY } from '../../../src/lib/fit-exercises';
import { DIET_LABEL, MEALS, formatQty, mealLabel, searchFoods, servingStep, type CoreMeal, type Diet, type Food, type Meal } from '../../../src/lib/fit-foods';
import { ACTIVITY, GOAL_LABEL, sum, targets, type Activity, type FitProfile, type Goal, type Sex } from '../../../src/lib/fit-nutrition';
import { analyze, daysBetween, weekStart, type FitLog } from '../../../src/lib/fit-stats';
import { KG_PER_LB, MUSCLES, fmtWeight, fromKg, isUnit, muscleLabel, parseWeight, type Muscle, type Unit } from '../../../src/lib/fit-units';
import { FIT_CLEAR_CONFIRM_WORD } from '../../../src/lib/validation';
import { askCoach } from '../api';
import { OFFLINE, localToday, must, report, signOut, useLoad } from '../data';
import { supabase } from '../supabase';
import { DANGER, useTheme } from '../theme';
import { Btn, Card, DayPicker, Field, H, IconBtn, LineChart, Muted, Notice, Num, Pick, Rule, Screen, Stat, Txt, type Note } from '../ui';
import { TelegramCard } from './x';

/** Muscle data colours (FIT-DESIGN.md, IWF plates). */
const PLATE: Record<Muscle, { fill: string; ink: string }> = {
  chest: { fill: '#d7262e', ink: '#ffffff' },
  back: { fill: '#1e5bc6', ink: '#ffffff' },
  shoulders: { fill: '#2f8f4e', ink: '#141414' },
  biceps: { fill: '#f2711c', ink: '#141414' },
  triceps: { fill: '#8b4fd8', ink: '#ffffff' },
  legs: { fill: '#f2c230', ink: '#141414' },
};
const MUSCLE_OPTIONS = MUSCLES.map(value => ({ value, label: muscleLabel(value) }));
const UNIT_KEY = 'fit-unit';

const loadLogs = async (uid: string): Promise<FitLog[]> =>
  (must(await supabase.from('weight_logs').select('day, kg, gym, muscles').eq('user_id', uid).order('day', { ascending: false }).limit(120)) ?? []).map(r => ({ day: r.day, kg: Number(r.kg), gym: r.gym, muscles: r.muscles ?? [] }));

async function loadFitProfile(uid: string): Promise<FitProfile | null> {
  const d = must(await supabase.from('fit_profiles').select('*').eq('user_id', uid).maybeSingle());
  return d && { ...d, height_cm: Number(d.height_cm), target_kg: d.target_kg === null ? null : Number(d.target_kg), weekly_rate_kg: Number(d.weekly_rate_kg) };
}

function useUnit() {
  const [unit, setUnit] = useState<Unit>('kg');
  useFocusEffect(
    React.useCallback(() => {
      AsyncStorage.getItem(UNIT_KEY).then(v => isUnit(v) && setUnit(v)).catch(() => undefined);
    }, []),
  );
  return [unit, (u: Unit) => { setUnit(u); AsyncStorage.setItem(UNIT_KEY, u).catch(() => undefined); }] as const;
}

const Offline = ({ stale }: { stale: boolean }) => (stale ? <Notice note={{ text: 'Offline. Showing the last loaded logs.' }} /> : null);

function Plates({ muscles, size = 14 }: { muscles: Muscle[]; size?: number }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 3, justifyContent: 'center' }}>
      {muscles.map(m => <View key={m} style={{ width: size, height: size, borderRadius: size, backgroundColor: PLATE[m].fill }} />)}
    </View>
  );
}

export function FitHomeScreen() {
  const t = useTheme();
  const navigation = useNavigation<any>();
  const today = localToday();
  const [unit] = useUnit();
  const { data, stale, loading, reload } = useLoad('weights', loadLogs);
  const s = useMemo(() => analyze(data ?? [], today), [data, today]);
  const change = s.change30 === null ? null : fromKg(s.change30, unit);
  return (
    <Screen onRefresh={reload} refreshing={loading && Boolean(data)}>
      <Offline stale={stale} />
      <View>
        <Num size={72}>{s.latest ? `${fmtWeight(s.latest.kg, unit)} ${unit}` : '—'}</Num>
        <Muted>{s.latest ? `${fmtDateShort(s.latest.day)}${change === null ? '' : `   ${change > 0 ? '▲' : change < 0 ? '▼' : ''} ${Math.abs(change).toFixed(1)} ${unit} since ${fmtDateShort(s.change30From!)}`}` : data ? 'Log your first weigh-in to start the trend.' : 'Loading your logs'}</Muted>
      </View>
      {s.latest?.day === today ? null : <Btn label="Log today" onPress={() => navigation.navigate('FitLog')} />}
      <Card>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <H>This week</H>
          <Num size={20}>{`${s.gymWeekCount} gym`}</Num>
        </View>
        <View style={{ flexDirection: 'row', gap: 6 }}>
          {s.gymWeek.map((d, i) => (
            <View key={d.day} accessible accessibilityLabel={`${fmtDateShort(d.day)}: ${d.gym ? d.muscles.map(muscleLabel).join(', ') || 'gym' : d.kg ? 'no gym' : 'not logged'}`} style={{ flex: 1, minHeight: 76, paddingVertical: 8, gap: 8, alignItems: 'center', borderRadius: t.radius, borderWidth: 1, borderColor: d.day === today ? t.accent : t.line }}>
              <Muted style={{ fontSize: 12 }}>{'MTWTFSS'[i]}</Muted>
              {d.gym ? d.muscles.length ? <Plates muscles={d.muscles} /> : <View style={{ width: 14, height: 14, borderRadius: 14, backgroundColor: t.accent }} /> : d.kg ? <View style={{ width: 10, height: 2, marginTop: 6, backgroundColor: t.muted }} /> : null}
            </View>
          ))}
        </View>
      </Card>
      {s.trend.length > 1 ? (
        <Card>
          <H>Weight, 90 days</H>
          <LineChart label={`Weight from ${fmtWeight(s.trend[0].kg, unit)} to ${fmtWeight(s.trend.at(-1)!.kg, unit)} ${unit}`} points={s.trend.map(p => ({ x: daysBetween(s.trend[0].day, p.day), y: p.avg }))} />
          <Stat label="Lowest" value={`${fmtWeight(s.low!.kg, unit)} ${unit}`} />
          <Stat label="Highest" value={`${fmtWeight(s.high!.kg, unit)} ${unit}`} />
        </Card>
      ) : null}
      <Card>
        <H>Muscles, 30 days</H>
        {s.muscles.map(m => <Stat key={m.muscle} label={muscleLabel(m.muscle)} value={`${m.count30}`} pct={(m.count30 / Math.max(1, ...s.muscles.map(x => x.count30))) * 100} color={PLATE[m.muscle].fill} />)}
      </Card>
    </Screen>
  );
}

type SetRow = { id: string; exercise_key: string; muscle: Muscle; set_no: number; reps: number; weight_kg: number };

export function FitLogScreen() {
  const t = useTheme();
  const today = localToday();
  const [unit] = useUnit();
  const [day, setDay] = useState(today);
  const { uid, data, stale, reload } = useLoad('weights', loadLogs);
  const entry = data?.find(l => l.day === day);
  const logged = useMemo(() => new Set((data ?? []).map(l => l.day)), [data]);
  // What's being edited for the chosen day; untouched fields show what's saved.
  const [edit, setEdit] = useState<{ kg?: string; gym?: boolean; muscles?: Muscle[] }>({});
  const [note, setNote] = useState<Note>(null);
  const [busy, setBusy] = useState(false);
  const gym = edit.gym ?? entry?.gym ?? true;
  const muscles = edit.muscles ?? entry?.muscles ?? [];

  async function save() {
    // An untouched weight keeps its stored kg, so switching units never rewrites it.
    const parsed = edit.kg === undefined && entry ? { kg: entry.kg } : parseWeight(edit.kg ?? '', unit);
    if ('error' in parsed) return setNote({ text: parsed.error });
    setBusy(true);
    const { error } = await supabase.from('weight_logs').upsert(
      { user_id: uid, day, kg: parsed.kg, gym, muscles: gym ? MUSCLES.filter(m => muscles.includes(m)) : [], updated_at: new Date().toISOString() },
      { onConflict: 'user_id,day' },
    );
    setBusy(false);
    if (error) return setNote({ text: `Not saved. ${OFFLINE}` });
    setNote({ ok: true, text: `Saved ${day === today ? 'today' : fmtDateShort(day)}.` });
    setEdit({});
    reload();
  }

  return (
    <Screen>
      <Offline stale={stale} />
      <DayPicker today={today} day={day} onPick={d => { setDay(d); setEdit({}); setNote(null); }} logged={logged} />
      <Card>
        <Field label={`Body weight, ${unit}`} value={edit.kg ?? (entry ? fmtWeight(entry.kg, unit) : '')} onChangeText={kg => setEdit({ ...edit, kg })} placeholder={unit === 'lb' ? '160.0' : '72.4'} keyboardType="decimal-pad" style={{ fontFamily: t.num, fontSize: 40, minHeight: 72 }} />
        <Pick label="Gym today" options={[{ value: 'gym', label: 'Gym day' }, { value: 'rest', label: 'No gym' }]} isOn={v => (v === 'gym') === gym} onPick={v => setEdit({ ...edit, gym: v === 'gym' })} />
        {gym ? <Pick multi label="Muscles trained" colors={PLATE} options={MUSCLE_OPTIONS} isOn={m => muscles.includes(m)} onPick={m => setEdit({ ...edit, muscles: muscles.includes(m) ? muscles.filter(x => x !== m) : [...muscles, m] })} /> : null}
        <Notice note={note} />
        <Btn label={entry ? 'Update day' : 'Save day'} onPress={save} busy={busy} />
      </Card>
      {gym ? <Sets key={day} day={day} unit={unit} /> : null}
    </Screen>
  );
}

function Sets({ day, unit }: { day: string; unit: Unit }) {
  const t = useTheme();
  const { uid, data, reload } = useLoad(`sets:${day}`, async id => ({
    sets: (must(await supabase.from('workout_sets').select('id, exercise_key, muscle, set_no, reps, weight_kg').eq('user_id', id).eq('day', day).order('created_at').order('set_no')) ?? []) as SetRow[],
    own: (must(await supabase.from('custom_exercises').select('id, name, muscle')) ?? []) as { id: string; name: string; muscle: Muscle }[],
  }));
  const [muscle, setMuscle] = useState<Muscle>('chest');
  const [exercise, setExercise] = useState<string | null>(null);
  const [reps, setReps] = useState('');
  const [weight, setWeight] = useState('');
  const [note, setNote] = useState<Note>(null);
  const [busy, setBusy] = useState(false);
  const own = (data?.own ?? []).map(e => ({ key: `c:${e.id}`, name: e.name, muscle: e.muscle }));
  const nameOf = (key: string) => EXERCISE_BY_KEY.get(key)?.name ?? own.find(e => e.key === key)?.name ?? key;
  const choices = [...own, ...EXERCISES].filter(e => e.muscle === muscle);

  async function add() {
    if (!exercise) return setNote({ text: 'Pick an exercise.' });
    const r = Number(reps);
    const kg = Math.round(Number(weight.replace(',', '.') || 0) * (unit === 'lb' ? KG_PER_LB : 1) * 10) / 10;
    if (!Number.isInteger(r) || r < 1 || r > 100) return setNote({ text: 'Reps must be a whole number from 1 to 100.' });
    if (!(kg >= 0 && kg <= 600)) return setNote({ text: 'Weight must be 0 to 600 kg.' });
    // Number on from the highest set, so deleting one never reuses a number.
    const last = Math.max(0, ...(data?.sets ?? []).filter(s => s.exercise_key === exercise).map(s => s.set_no));
    if (last >= 30) return setNote({ text: "That's the most sets of one exercise in a day." });
    setBusy(true);
    const { error } = await supabase.from('workout_sets').insert({ user_id: uid, day, exercise_key: exercise, muscle, set_no: last + 1, reps: r, weight_kg: kg });
    setBusy(false);
    if (error) return setNote({ text: `Set not saved. ${OFFLINE}` });
    setNote(null);
    reload();
  }
  async function remove(id: string) {
    const { error } = await supabase.from('workout_sets').delete().eq('id', id);
    setNote(error ? { text: OFFLINE } : null);
    reload();
  }

  return (
    <Card>
      <H>Sets</H>
      {(data?.sets ?? []).map(s => (
        <View key={s.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View style={{ width: 12, height: 12, borderRadius: 12, backgroundColor: PLATE[s.muscle].fill }} />
          <View style={{ flex: 1 }}><Txt>{nameOf(s.exercise_key)}</Txt></View>
          <Num size={20}>{Number(s.weight_kg) ? `${s.reps} × ${fmtWeight(Number(s.weight_kg), unit)}` : `${s.reps} reps`}</Num>
          <IconBtn label={`Delete this ${nameOf(s.exercise_key)} set`} onPress={() => remove(s.id)}><Trash2 size={18} color={t.muted} /></IconBtn>
        </View>
      ))}
      <Pick label="Muscle for the set" colors={PLATE} options={MUSCLE_OPTIONS} isOn={m => m === muscle} onPick={m => { setMuscle(m); setExercise(null); }} />
      <Rule />
      <Pick label="Exercise" options={choices.map(e => ({ value: e.key, label: e.name }))} isOn={k => k === exercise} onPick={setExercise} />
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <View style={{ flex: 1 }}><Field label="Reps" value={reps} onChangeText={setReps} keyboardType="number-pad" placeholder="10" /></View>
        <View style={{ flex: 1 }}><Field label={`Weight, ${unit}`} value={weight} onChangeText={setWeight} keyboardType="decimal-pad" placeholder="0" /></View>
      </View>
      <Notice note={note} />
      <Btn kind="outline" label="Add set" onPress={add} busy={busy} />
    </Card>
  );
}

type FoodRow = { id: string; meal: Meal; name: string; serving_label: string; servings: number; kcal: number; protein: number; carbs: number; fat: number };

export function FoodScreen() {
  const t = useTheme();
  const navigation = useNavigation<any>();
  const today = localToday();
  const { uid, data, stale, loading, reload } = useLoad(`food:${today}`, async id => {
    const [food, profile, logs] = await Promise.all([
      supabase.from('food_logs').select('id, meal, name, serving_label, servings, kcal, protein_g, carbs_g, fat_g').eq('user_id', id).eq('day', today).order('created_at'),
      loadFitProfile(id),
      loadLogs(id),
    ]);
    const rows = (must(food) ?? []).map((r): FoodRow => ({ id: r.id, meal: r.meal, name: r.name, serving_label: r.serving_label, servings: Number(r.servings), kcal: Number(r.kcal), protein: Number(r.protein_g), carbs: Number(r.carbs_g), fat: Number(r.fat_g) }));
    return { rows, goal: profile && logs[0] ? targets(profile, logs[0].kg, today) : null };
  });
  const [meal, setMeal] = useState<CoreMeal>('breakfast');
  const [query, setQuery] = useState('');
  const [picked, setPicked] = useState<Food | null>(null);
  const [servings, setServings] = useState(1);
  const [own, setOwn] = useState<{ kcal: string; protein: string } | null>(null);
  const [note, setNote] = useState<Note>(null);
  const [busy, setBusy] = useState(false);
  const eaten = sum(data?.rows ?? []);
  const goal = data?.goal;

  async function insert(row: { source: 'builtin' | 'custom'; food_key: string | null; name: string; serving_label: string; servings: number; kcal: number; protein_g: number; carbs_g: number; fat_g: number; fiber_g: number }) {
    setBusy(true);
    const { error } = await supabase.from('food_logs').insert({ user_id: uid, day: today, meal, ...row });
    setBusy(false);
    if (error) return setNote({ text: `Not saved. ${OFFLINE}` });
    setNote({ ok: true, text: `Added ${row.name} to ${mealLabel(meal).toLowerCase()}.` });
    setPicked(null);
    setOwn(null);
    setQuery('');
    reload();
  }
  const r1 = (n: number) => Math.round(n * servings * 10) / 10;
  function addOwn() {
    const kcal = Number(own?.kcal.replace(',', '.'));
    const protein = Number(own?.protein.replace(',', '.') || 0);
    if (!query.trim()) return setNote({ text: 'Name the food first.' });
    if (!own?.kcal || !(kcal >= 0 && kcal <= 5000)) return setNote({ text: 'Calories must be 0 to 5,000.' });
    if (!(protein >= 0 && protein <= 500)) return setNote({ text: 'Protein must be 0 to 500 g.' });
    insert({ source: 'custom', food_key: null, name: query.trim().slice(0, 80), serving_label: '1 serving', servings: 1, kcal, protein_g: protein, carbs_g: 0, fat_g: 0, fiber_g: 0 });
  }
  async function remove(id: string) {
    const { error } = await supabase.from('food_logs').delete().eq('id', id);
    setNote(error ? { text: OFFLINE } : null);
    reload();
  }

  return (
    <Screen onRefresh={reload} refreshing={loading && Boolean(data)}>
      <Offline stale={stale} />
      <Card>
        <Num size={52}>{`${fmt(eaten.kcal)} kcal`}</Num>
        {goal ? (
          <>
            <Stat label="Calories" value={`${fmt(eaten.kcal)} / ${fmt(goal.kcal)}`} pct={(eaten.kcal / goal.kcal) * 100} />
            <Stat label="Protein" value={`${fmt(eaten.protein)} / ${goal.protein} g`} pct={(eaten.protein / goal.protein) * 100} />
            <Muted style={{ fontSize: 13 }}>Targets are estimates, not medical advice.</Muted>
          </>
        ) : data ? (
          <>
            <Muted>Add your details and a weigh-in to get calorie and protein targets.</Muted>
            <Btn kind="outline" label="Set up targets" onPress={() => navigation.navigate('Me')} />
          </>
        ) : null}
      </Card>
      <Card>
        <H>Add food</H>
        <Pick label="Meal" options={MEALS.map(value => ({ value, label: mealLabel(value) }))} isOn={m => m === meal} onPick={setMeal} />
        <Field label="Food" value={query} onChangeText={v => { setQuery(v); setPicked(null); }} placeholder="Dal, roti, eggs" autoCorrect={false} />
        {picked ? (
          <>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <IconBtn label="Less" onPress={() => setServings(n => Math.max(servingStep(picked.serving), n - servingStep(picked.serving)))}><Minus size={22} color={t.text} /></IconBtn>
              <View accessibilityLiveRegion="polite" style={{ alignItems: 'center', flexShrink: 1 }}>
                <Num size={24}>{formatQty(servings, picked.serving)}</Num>
                <Muted>{`${fmt(picked.kcal * servings)} kcal   ${fmt(picked.protein * servings)} g protein`}</Muted>
              </View>
              <IconBtn label="More" onPress={() => setServings(n => Math.min(50, n + servingStep(picked.serving)))}><Plus size={22} color={t.text} /></IconBtn>
            </View>
            <Btn label={`Add ${picked.name}`} busy={busy} onPress={() => insert({ source: 'builtin', food_key: picked.key, name: picked.name, serving_label: picked.serving, servings, kcal: r1(picked.kcal), protein_g: r1(picked.protein), carbs_g: r1(picked.carbs), fat_g: r1(picked.fat), fiber_g: r1(picked.fiber) })} />
          </>
        ) : (
          searchFoods(query, undefined, 6).map(f => (
            <Pressable key={f.key} accessibilityRole="button" onPress={() => { setPicked(f); setServings(f.portion || 1); setQuery(f.name); setOwn(null); }} android_ripple={{ color: t.soft }} style={{ minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, borderBottomWidth: 1, borderColor: t.line }}>
              <View style={{ flex: 1 }}><Txt>{f.name}</Txt></View>
              <Muted>{`${fmt(f.kcal)} kcal / ${f.serving}`}</Muted>
            </Pressable>
          ))
        )}
        {query.trim() && !picked ? (
          own ? (
            <>
              <View style={{ flexDirection: 'row', gap: 12 }}>
                <View style={{ flex: 1 }}><Field label="Calories" value={own.kcal} onChangeText={kcal => setOwn({ ...own, kcal })} keyboardType="decimal-pad" /></View>
                <View style={{ flex: 1 }}><Field label="Protein, g" value={own.protein} onChangeText={protein => setOwn({ ...own, protein })} keyboardType="decimal-pad" /></View>
              </View>
              <Btn label={`Add ${query.trim()}`} onPress={addOwn} busy={busy} />
            </>
          ) : (
            <Btn kind="outline" label="Not listed? Enter calories" onPress={() => setOwn({ kcal: '', protein: '' })} />
          )
        ) : null}
        <Notice note={note} />
      </Card>
      {[...MEALS, 'custom' as const].map(m => {
        const rows = (data?.rows ?? []).filter(r => r.meal === m);
        return rows.length ? (
          <Card key={m}>
            <H>{mealLabel(m)}</H>
            {rows.map(r => (
              <View key={r.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <View style={{ flex: 1 }}>
                  <Txt>{r.name}</Txt>
                  <Muted>{formatQty(r.servings, r.serving_label)}</Muted>
                </View>
                <Num size={20}>{fmt(r.kcal)}</Num>
                <IconBtn label={`Delete ${r.name}`} onPress={() => remove(r.id)}><Trash2 size={18} color={t.muted} /></IconBtn>
              </View>
            ))}
          </Card>
        ) : null;
      })}
    </Screen>
  );
}

type Turn = { role: 'user' | 'dumbo'; text: string };

export function CoachScreen() {
  const t = useTheme();
  const today = localToday();
  const monday = weekStart(today);
  const { uid, data, stale, reload } = useLoad(`coach:${today}`, async id => {
    const [chat, plan, logs, profile] = await Promise.all([
      supabase.from('coach_chats').select('turns').eq('user_id', id).eq('day', today).maybeSingle(),
      supabase.from('coach_week_plans').select('week_start, days, generated_at').eq('user_id', id).eq('week_start', monday).maybeSingle(),
      loadLogs(id),
      loadFitProfile(id),
    ]);
    return { turns: (must(chat)?.turns ?? []) as Turn[], plan: must(plan) as WeekPlanRow | null, logs, gymDays: profile?.gym_days_target ?? 4 };
  });
  const [message, setMessage] = useState('');
  const [note, setNote] = useState<Note>(null);
  const [busy, setBusy] = useState<'chat' | 'plan' | null>(null);
  const week = mergeWeek(data?.plan ?? null, data?.logs ?? [], today);

  async function makePlan() {
    if (!data) return;
    setBusy('plan');
    const days = fallbackPlan({ today, merged: week.days, logs: data.logs, gymLeft: Math.max(0, Math.min(6, data.gymDays) - week.completedGym) });
    const { error } = await supabase.from('coach_week_plans').upsert({ user_id: uid, week_start: monday, days, generated_at: new Date().toISOString() }, { onConflict: 'user_id,week_start' });
    setBusy(null);
    setNote(error ? { text: `Plan not saved. ${OFFLINE}` } : null);
    reload();
  }
  async function send() {
    const text = message.trim();
    if (!text) return;
    setBusy('chat');
    setNote(null);
    try {
      await askCoach(text);
      setMessage('');
      await reload();
    } catch (e) {
      setNote({ text: e instanceof Error && !/network/i.test(e.message) ? e.message : OFFLINE });
    }
    setBusy(null);
  }
  function flag(text: string) {
    Alert.alert('Report this reply?', 'It will be sent to us for review.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Report', onPress: async () => { const problem = await report('coach_reply', text); setNote(problem ? { text: problem } : { ok: true, text: "Reported. We'll review it." }); } },
    ]);
  }

  return (
    <Screen>
      <Offline stale={stale} />
      <Card>
        <H>This week</H>
        {data?.plan ? (
          week.days.map(d => (
            <View key={d.day} accessible style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 32 }}>
              <Text style={{ width: 40, color: d.day === today ? t.text : t.muted, fontFamily: t.bold, fontSize: 14 }}>{d.weekday}</Text>
              <View style={{ flex: 1 }}><Txt>{musclesText(d.muscles)}</Txt></View>
              <Plates muscles={d.muscles} />
              <Muted style={{ fontSize: 13 }}>{{ done: 'Done', 'rest-logged': 'Rest', missed: 'Missed', today: 'Today', planned: '', off: 'Off' }[d.status]}</Muted>
            </View>
          ))
        ) : (
          <Muted>{data ? 'No plan yet. It spreads your gym days and trains what has rested longest.' : 'Loading your plan'}</Muted>
        )}
        {data ? <Btn kind="outline" label={data.plan ? 'Plan the rest of the week again' : 'Plan my week'} onPress={makePlan} busy={busy === 'plan'} /> : null}
      </Card>
      <Card>
        <H>Ask Dumbo</H>
        <Muted>An AI coach for your training and meals. It can be wrong, and it isn't medical advice.</Muted>
        {(data?.turns ?? []).map((turn, i) =>
          turn.role === 'dumbo' ? (
            <View key={i} style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
              <View style={{ flex: 1, paddingVertical: 12 }}><Txt>{turn.text}</Txt></View>
              <IconBtn label="Report this reply" onPress={() => flag(turn.text)}><Flag size={18} color={t.muted} /></IconBtn>
            </View>
          ) : (
            <View key={i} style={{ alignSelf: 'flex-end', maxWidth: '85%', backgroundColor: t.soft, borderRadius: t.radius, padding: 12 }}><Txt>{turn.text}</Txt></View>
          ),
        )}
        <Field label="Message" value={message} onChangeText={setMessage} placeholder="Why legs today?" autoCapitalize="sentences" maxLength={300} multiline />
        <Notice note={note} />
        <Btn label="Send" onPress={send} busy={busy === 'chat'} disabled={!message.trim()} />
      </Card>
    </Screen>
  );
}

const opts = <T extends string>(labels: Record<T, string>) => (Object.entries(labels) as [T, string][]).map(([value, label]) => ({ value, label }));
const ACTIVITY_OPTIONS = opts(Object.fromEntries(Object.entries(ACTIVITY).map(([k, v]) => [k, v.label])) as Record<Activity, string>);
const CLEARED = ['workout_sets', 'food_logs', 'fit_days', 'weight_logs', 'custom_foods'];

export function MeScreen() {
  const navigation = useNavigation<any>();
  const [unit, setUnit] = useUnit();
  const { uid, data, stale, reload } = useLoad('fit-profile', async id => ({ profile: await loadFitProfile(id) }));
  const [edit, setEdit] = useState<{ sex?: Sex; goal?: Goal; diet?: Diet; activity?: Activity; birth?: string; height?: string; gymDays?: string; rate?: string }>({});
  const [note, setNote] = useState<Note>(null);
  const [busy, setBusy] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [typed, setTyped] = useState('');
  const p = data?.profile;
  const v = {
    sex: edit.sex ?? p?.sex,
    goal: edit.goal ?? p?.goal ?? 'maintain',
    diet: edit.diet ?? p?.diet ?? 'nonveg',
    activity: edit.activity ?? p?.activity ?? 'moderate',
    birth: edit.birth ?? (p ? String(p.birth_year) : ''),
    height: edit.height ?? (p ? String(p.height_cm) : ''),
    gymDays: edit.gymDays ?? String(p?.gym_days_target ?? 4),
    rate: edit.rate ?? String(p?.weekly_rate_kg || 0.5),
  };

  async function save() {
    const year = new Date().getFullYear();
    const birth = Number(v.birth);
    const height = Number(v.height.replace(',', '.'));
    const gymDays = Number(v.gymDays);
    const rate = Number(v.rate.replace(',', '.'));
    if (!v.sex) return setNote({ text: 'Pick male or female. The calorie formula needs it.' });
    // The database accepts birth years 1920 to 2015; the app is for ages 13 and up.
    if (!Number.isInteger(birth) || birth < 1920 || birth > Math.min(2015, year - 13)) return setNote({ text: `Enter a birth year from 1920 to ${Math.min(2015, year - 13)}.` });
    if (!(height >= 100 && height <= 250)) return setNote({ text: 'Enter your height in cm, from 100 to 250.' });
    if (!Number.isInteger(gymDays) || gymDays < 0 || gymDays > 7) return setNote({ text: 'Gym days must be 0 to 7.' });
    if (v.goal !== 'maintain' && !(rate >= 0 && rate <= 1.5)) return setNote({ text: 'Weekly change must be 0 to 1.5 kg.' });
    setBusy(true);
    const { error } = await supabase.from('fit_profiles').upsert({ user_id: uid, sex: v.sex, goal: v.goal, diet: v.diet, activity: v.activity, birth_year: birth, height_cm: Math.round(height * 10) / 10, gym_days_target: gymDays, weekly_rate_kg: v.goal === 'maintain' ? 0 : rate, updated_at: new Date().toISOString() });
    setBusy(false);
    if (error) return setNote({ text: `Not saved. ${OFFLINE}` });
    setNote({ ok: true, text: 'Saved. Your food targets are updated.' });
    setEdit({});
    reload();
  }
  async function clear() {
    setBusy(true);
    const results = await Promise.all(CLEARED.map(table => supabase.from(table).delete().eq('user_id', uid)));
    setBusy(false);
    if (results.some(r => r.error)) return setNote({ text: "Couldn't clear everything. Some data may remain. Try again." });
    const keys = await AsyncStorage.getAllKeys();
    await AsyncStorage.multiRemove(keys.filter(k => k.startsWith('cache:')));
    setClearing(false);
    setTyped('');
    setNote({ ok: true, text: 'Your fit logs are cleared.' });
  }

  return (
    <Screen>
      <Offline stale={stale} />
      <Notice note={note} />
      <Card>
        <H>Units</H>
        <Pick label="Weight unit" options={[{ value: 'kg', label: 'kg' }, { value: 'lb', label: 'lb' }]} isOn={u => u === unit} onPick={setUnit} />
      </Card>
      <Card>
        <H>Your targets</H>
        <Pick label="Goal" options={opts(GOAL_LABEL)} isOn={g => g === v.goal} onPick={goal => setEdit({ ...edit, goal })} />
        {v.goal === 'maintain' ? null : <Field label="Change per week, kg" value={v.rate} onChangeText={rate => setEdit({ ...edit, rate })} keyboardType="decimal-pad" />}
        <Pick label="Sex, for the calorie formula" options={[{ value: 'male', label: 'Male' }, { value: 'female', label: 'Female' }]} isOn={s => s === v.sex} onPick={sex => setEdit({ ...edit, sex })} />
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <View style={{ flex: 1 }}><Field label="Birth year" value={v.birth} onChangeText={birth => setEdit({ ...edit, birth })} keyboardType="number-pad" placeholder="1998" /></View>
          <View style={{ flex: 1 }}><Field label="Height, cm" value={v.height} onChangeText={height => setEdit({ ...edit, height })} keyboardType="decimal-pad" placeholder="172" /></View>
        </View>
        <Field label="Gym days a week" value={v.gymDays} onChangeText={gymDays => setEdit({ ...edit, gymDays })} keyboardType="number-pad" />
        <Muted>Activity</Muted>
        <Pick label="Activity" options={ACTIVITY_OPTIONS} isOn={a => a === v.activity} onPick={activity => setEdit({ ...edit, activity })} />
        <Muted>Diet</Muted>
        <Pick label="Diet" options={opts(DIET_LABEL)} isOn={d => d === v.diet} onPick={diet => setEdit({ ...edit, diet })} />
        <Btn label="Save targets" onPress={save} busy={busy && !clearing} />
      </Card>
      <TelegramCard product="fit" />
      <Btn kind="outline" label="Account and privacy" onPress={() => navigation.navigate('Profile')} />
      <Btn kind="outline" label="Sign out" onPress={signOut} />
      {clearing ? (
        <Card style={{ borderColor: DANGER }}>
          <H>Clear fit logs</H>
          <Muted>This erases your weigh-ins, sets, food and daily extras. Your account and X logs stay. It can't be undone.</Muted>
          <Field label={`Type ${FIT_CLEAR_CONFIRM_WORD} to confirm`} value={typed} onChangeText={setTyped} autoCorrect={false} />
          <Btn kind="danger" label="Clear fit logs" onPress={clear} busy={busy} disabled={typed.trim().toLowerCase() !== FIT_CLEAR_CONFIRM_WORD} />
          <Btn kind="outline" label="Cancel" onPress={() => { setClearing(false); setTyped(''); }} />
        </Card>
      ) : (
        <Btn kind="outline" label="Clear fit logs" onPress={() => setClearing(true)} />
      )}
    </Screen>
  );
}
