import React, { useCallback, useEffect, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { ActivityIndicator, Keyboard, Linking, Pressable, Text, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ACTIVITY, GOAL_LABEL, targets, type Activity, type FitProfile, type Goal, type Sex, KCAL_PER_KG } from '../../../src/lib/fit-nutrition';
import { DIET_LABEL, type Diet } from '../../../src/lib/fit-foods';
import { KG_PER_LB, fmtWeight, type Unit, fromKg } from '../../../src/lib/fit-units';
import { fmt } from '../../../src/lib/format';
import { FIT_CLEAR_CONFIRM_WORD } from '../../../src/lib/validation';
import { AccountEnd } from '../account-end';
import { ExportRow } from '../export-row';
import { useMe } from '../avatar';
import { Balance } from '../balance';
import { YearPicker } from '../calendar';
import { OFFLINE, localToday, useLoad } from '../data';
import { AIMS, keepAim, loadBurn, loadFitProfile, loadWeights, readAim, useUnit } from '../fit-data';
import { AimSheet } from '../fit-log-set';
import { ActivityLadder, DayPegs, DietList, IconTiles, Rim, SlideSwitch, DIETS } from '../fit-choosers';
import { Big, Stamp, Tap } from '../fit-kit';
import { CalendarDays, Dumbbell, Eraser, Flame, Mars, Repeat2, Scale, Shield, Target, TrendingDown, TrendingUp, UserRound, Venus, Apple, ChartSpline } from '../icons';
import { API_URL } from '../env';
import { LifterCard } from '../lifter-card';
import { SettingRow } from '../setting-row';
import { supabase } from '../supabase';
import { TelegramRow } from '../telegram-row';
import { MACRO, PLATE_BODY, STEEL, useTheme } from '../theme';
import { Loaded } from '../muscle-rack';
import { Btn, Pair, Field, Muted, Notice, Rule, Screen, Sheet, type Note, Cols, useLayout, NotLoaded } from '../ui';
import { Offline } from './fit-home';
import { Facts, Tag } from '../visual';

const GOALS = ([['lose', TrendingDown], ['maintain', Scale], ['gain', TrendingUp]] as const).map(([value, Icon]) => ({ value: value as Goal, label: GOAL_LABEL[value], Icon }));
const PACES = [['0.25', 'gentle'], ['0.5', 'steady'], ['0.75', 'firm'], ['1', 'hard']];
/** The three parts of the profile. They save together, so each window sends the other two as they were. */
const PARTS = ['You', 'Goal', 'Habits'];
const CLEARED = ['workout_sets', 'food_logs', 'fit_days', 'weight_logs', 'custom_foods'];
/** `lit` of `of` as small marks: rising bars for how active you are, round pegs for gym days. */
function Steps({ lit, of, rising }: { lit: number; of: number; rising?: boolean }) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 3 }}>
      {Array.from({ length: of }, (_, i) => <View key={i} style={{ width: rising ? 6 : 9, height: rising ? 6 + i * 3 : 9, borderRadius: rising ? 1.5 : 5, backgroundColor: i < lit ? t.text : t.track }} />)}
    </View>
  );
}
type Edit = Partial<{ sex: Sex; goal: Goal; diet: Diet; activity: Activity; birth: string; height: string; gymDays: number; rate: string; target: string }>;

export function MeScreen() {
  const { tall } = useLayout();
  const t = useTheme();
  const today = localToday();
  const me = useMe();
  const [savedUnit, setUnit] = useUnit();
  const { uid, data, stale, reload } = useLoad('fit-me', async id => {
    const [w, profile] = await Promise.all([loadWeights(id), loadFitProfile(id)]);
    return { logs: w.logs, profile, burn: await loadBurn(id, w.logs) };
  });
  const [edit, setEdit] = useState<Edit>({});
  /** The profile as just saved, until the reload brings it. */
  const [saved, setSaved] = useState<FitProfile | null>(null);
  useEffect(() => setSaved(null), [data]);
  /** The part whose window is open. */
  const [part, setPart] = useState<number | null>(null);
  const [unitEdit, setUnitEdit] = useState<Unit | null>(null);
  const [daily, setDaily] = useState(false);
  const [reps, setReps] = useState(AIMS.reps.start);
  const [aiming, setAiming] = useState(false);
  useFocusEffect(useCallback(() => { readAim('reps').then(setReps); }, []));

  const [note, setNote] = useState<Note>(null);
  const [busy, setBusy] = useState(false);
  const [clearNote, setClearNote] = useState<Note>(null);
  const [clearing, setClearing] = useState(false);
  const [typed, setTyped] = useState('');
  const [years, setYears] = useState(false);
  if (!data) return <Screen onRefresh={reload}>{stale ? <NotLoaded onRetry={reload} /> : <ActivityIndicator color={t.accent} style={{ marginTop: 120 }} />}</Screen>;

  const unit = unitEdit ?? savedUnit;
  const p = saved ?? data.profile;
  const setup = !p;
  const v = {
    sex: edit.sex ?? p?.sex,
    goal: edit.goal ?? p?.goal ?? 'maintain',
    diet: edit.diet ?? p?.diet ?? 'nonveg',
    activity: edit.activity ?? p?.activity ?? 'moderate',
    birth: edit.birth ?? (p ? String(p.birth_year) : ''),
    height: edit.height ?? (p ? String(p.height_cm) : ''),
    gymDays: edit.gymDays ?? p?.gym_days_target ?? 4,
    rate: edit.rate ?? String(p?.weekly_rate_kg || 0.5),
    target: edit.target ?? (p?.target_kg ? fmtWeight(p.target_kg, unit) : ''),
  };
  const set = (change: Edit) => { setNote(null); setEdit(e => ({ ...e, ...change })); };
  const num = (s: string) => Number(s.replace(',', '.'));
  const last = new Date().getFullYear() - 13;
  const height = num(v.height);
  // The database accepts birth years 1920 to 2015; the app is for ages 13 and up.
  const birthOk = Number.isInteger(num(v.birth)) && num(v.birth) >= 1920 && num(v.birth) <= Math.min(2015, last);
  const kg = data.logs[0]?.kg ?? null;
  const preview = kg !== null && v.sex && birthOk && height >= 100 && height <= 250
    ? targets({ sex: v.sex, birth_year: num(v.birth), height_cm: height, activity: v.activity, goal: v.goal, target_kg: null, weekly_rate_kg: num(v.rate), diet: v.diet, gym_days_target: v.gymDays, water_target_ml: 3000 }, kg, today, data.burn)
    : null;

  function checkYou() {
    const problem = !v.sex ? 'Pick male or female.' : !birthOk ? 'Pick your birth year.' : !(height >= 100 && height <= 250) ? 'Height: 100 to 250 cm.' : null;
    if (!problem) return true;
    setPart(0);
    setNote({ text: problem });
    return false;
  }
  const edited = Object.values(edit).some(x => x !== undefined);
  const unitChanged = unit !== savedUnit;
  /** Closing drops what this window changed. A first set-up keeps it, so a slip never means starting over. */
  function close() {
    setPart(null);
    setYears(false);
    setNote(null);
    if (setup) return;
    setEdit({});
    setUnitEdit(null);
  }
  async function save() {
    if (!setup && !edited) {
      // Only the unit changed: it lives on this phone.
      setUnit(unit);
      return close();
    }
    if (!checkYou()) return;
    // An untouched target keeps its stored kg, so switching units never rewrites it.
    const target = edit.target === undefined ? p?.target_kg ?? null : edit.target.trim() ? num(edit.target) * (unit === 'lb' ? KG_PER_LB : 1) : null;
    if (target !== null && !(target >= 20 && target <= 400)) {
      setPart(1);
      return setNote({ text: `Target: ${unit === 'lb' ? '44.1 to 881.8 lb' : '20 to 400 kg'}.` });
    }
    setBusy(true);
    const row = { sex: v.sex!, goal: v.goal, diet: v.diet, activity: v.activity, birth_year: num(v.birth), height_cm: Math.round(height * 10) / 10, gym_days_target: v.gymDays, target_kg: target === null ? null : Math.round(target * 100) / 100, weekly_rate_kg: v.goal === 'maintain' ? 0 : num(v.rate), updated_at: new Date().toISOString() };
    const { error } = await supabase.from('fit_profiles').upsert({ user_id: uid, ...row });
    setBusy(false);
    if (error) return setNote({ text: `Not saved. ${OFFLINE}` });
    // Used at once: a second part saved before the reload must not send this one's old values back.
    setSaved({ water_target_ml: 3000, ...p, ...row });
    setNote({ ok: true, text: 'Saved' });
    if (unitChanged) setUnit(unit);
    setPart(null);
    setEdit({});
    setUnitEdit(null);
    reload();
  }
  function openPart(i: number) {
    setNote(null);
    setClearNote(null);
    setPart(i);
  }
  function closeClear() {
    setClearing(false);
    setTyped('');
    setClearNote(null);
  }
  async function clear() {
    setBusy(true);
    const results = await Promise.all(CLEARED.map(table => supabase.from(table).delete().eq('user_id', uid)));
    setBusy(false);
    if (results.some(r => r.error)) return setClearNote({ text: "Couldn't clear everything. Some data may remain. Try again." });
    const keys = await AsyncStorage.getAllKeys();
    await AsyncStorage.multiRemove(keys.filter(k => k.startsWith('cache:')));
    setClearing(false);
    setTyped('');
    setClearNote({ ok: true, text: 'Cleared' });
    reload();
  }

  const panes = [
    <View key="you" style={{ gap: 18 }}>
      <Rim label="Sex" />
      <SlideSwitch label="Sex, for the calorie formula" options={[{ value: 'male', label: 'Male', Icon: Mars }, { value: 'female', label: 'Female', Icon: Venus }]} value={v.sex} onPick={sex => set({ sex })} />
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <View style={{ flex: 1, gap: 6 }}>
          <Muted>Birth year</Muted>
          <Pressable accessibilityRole="button" accessibilityLabel={`Birth year, ${v.birth || 'not picked'}`} accessibilityState={{ expanded: years }} onPress={() => { Keyboard.dismiss(); setYears(!years); }} style={{ minHeight: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderWidth: 1, borderColor: years ? t.accent : t.line, borderRadius: t.radius, paddingHorizontal: 14 }}>
            <Text style={{ color: v.birth ? t.text : t.muted, fontFamily: t.body, fontSize: 16 }}>{v.birth || 'Pick'}</Text>
            <CalendarDays size={18} color={t.muted} />
          </Pressable>
        </View>
        <View style={{ flex: 1 }}><Field label="Height, cm" value={v.height} onChangeText={x => set({ height: x })} keyboardType="decimal-pad" placeholder="172" /></View>
      </View>
      {years ? <YearPicker value={birthOk ? num(v.birth) : null} min={1920} max={Math.min(2015, last)} start={2000} onPick={y => { set({ birth: String(y) }); setYears(false); }} /> : null}
      <ActivityLadder value={v.activity} onPick={activity => set({ activity })} />
    </View>,
    <View key="goal" style={{ gap: 18 }}>
      <IconTiles label="Goal" options={GOALS} value={v.goal} onPick={goal => set({ goal })} height={104} />
      <Rim label="Weight unit" />
      <SlideSwitch label="Weight unit" options={[{ value: 'kg', label: 'kg' }, { value: 'lb', label: 'lb' }]} value={unit} onPick={u => { setNote(null); setUnitEdit(u); setEdit(e => ({ ...e, target: undefined })); }} />
      <Field label={`Target weight, ${unit} (optional)`} value={v.target} onChangeText={target => set({ target })} keyboardType="decimal-pad" />
      {v.goal === 'maintain' ? null : (
        <View accessibilityRole="radiogroup" accessibilityLabel="Change per week" style={{ gap: 10 }}>
          <Rim label={`Pace, ${unit} a week`} />
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {PACES.map(([r, hint]) => {
              const on = num(v.rate) === Number(r);
              return (
                <Tap key={r} on={on} label={`${unit === 'lb' ? fromKg(Number(r), 'lb').toFixed(1) : r} ${unit} a week, ${hint}`} onPress={() => set({ rate: r })} style={{ flex: 1, height: 64 }}>
                  <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', borderRadius: 14, borderWidth: 1, borderColor: on ? t.accent : t.line, backgroundColor: on ? t.accent : 'transparent' }}>
                    <Big size={20} color={on ? t.accentInk : t.text}>{unit === 'lb' ? fromKg(Number(r), 'lb').toFixed(1) : r}</Big>
                    <Text maxFontSizeMultiplier={1.1} style={{ color: on ? t.accentInk : t.muted, fontFamily: t.body, fontSize: 12 }}>{hint}</Text>
                  </View>
                </Tap>
              );
            })}
          </View>
        </View>
      )}
    </View>,
    <View key="habits" style={{ gap: 18 }}>
      <Rim label="Diet" />
      <DietList value={v.diet} onPick={diet => set({ diet })} />
      <DayPegs value={v.gymDays} onPick={gymDays => set({ gymDays })} />
    </View>,
  ];

  const GoalIcon = GOALS.find(g => g.value === p?.goal)?.Icon ?? Target;
  const DietIcon = DIETS.find(d => d.value === p?.diet)?.Icon ?? Repeat2;
  // What the saved plan really moves in a week: the safe minimum and the lean-gain cap can hold it below the pace picked.
  const plan = p && kg !== null ? targets(p, kg, today, data.burn) : null;
  const perWeek = plan ? Math.max(0, ((p?.goal === 'lose' ? -1 : 1) * plan.adjust * 7) / KCAL_PER_KG) : 0;
  const kcal = preview ? `${fmt(preview.kcal)} kcal` : '';
  const rows: React.ComponentProps<typeof SettingRow>[] = [
    ...(p
      ? [
          { icon: UserRound, label: PARTS[0], value: `${Math.round(p.height_cm * 10) / 10} cm, ${ACTIVITY[p.activity].label.toLowerCase()}`, show: <><Big size={20} unit="cm">{String(Math.round(p.height_cm * 10) / 10)}</Big><Steps lit={Object.keys(ACTIVITY).indexOf(p.activity) + 1} of={5} rising /></>, onPress: () => openPart(0) },
          { icon: Target, label: PARTS[1], value: `${GOAL_LABEL[p.goal]}${p.target_kg ? `, ${fmtWeight(p.target_kg, savedUnit)} ${savedUnit}` : ''}`, show: <><GoalIcon size={20} color={t.text} />{p.target_kg ? <Big size={20} unit={savedUnit}>{fmtWeight(p.target_kg, savedUnit)}</Big> : null}</>, onPress: () => openPart(1) },
          { icon: Repeat2, label: PARTS[2], value: `${DIET_LABEL[p.diet]}, ${p.gym_days_target} gym ${p.gym_days_target === 1 ? 'day' : 'days'}`, show: <><DietIcon size={20} color={t.text} /><Steps lit={p.gym_days_target} of={7} /></>, onPress: () => openPart(2) },
        ]
      : []),
    { icon: Dumbbell, label: 'Reps per set', value: String(reps), onPress: () => setAiming(true) },
    ...(preview ? [{ icon: Flame, label: 'Daily targets', value: kcal, onPress: () => setDaily(true) }] : []),
  ];
  return (
    <Screen onRefresh={reload} gap={24}>
      <Offline stale={stale} />
      <Cols top gap={24} stack={tall}>
        <>
          <LifterCard me={me} logs={data.logs} today={today} />
          <Balance perWeek={perWeek} kg={kg} profile={p} unit={savedUnit} onPress={() => openPart(setup ? 0 : 1)} />
        </>
        <>
          {setup ? <Btn label="Set up your profile" onPress={() => openPart(0)} /> : null}
          {part === null ? <Notice note={note} /> : null}
          {clearing ? null : <Notice note={clearNote} />}
          <View accessibilityLabel="Your profile" style={{ borderWidth: 1, borderColor: t.line, borderRadius: 16, overflow: 'hidden' }}>
            {rows.map(row => <View key={row.label}><SettingRow {...row} /><Rule /></View>)}
            <TelegramRow product="fit" />
            <Rule />
            <ExportRow />
            <Rule />
            <SettingRow icon={Shield} label="Privacy policy" end="web" onPress={() => Linking.openURL(`${API_URL}/privacy`)} />
          </View>
          <AccountEnd>
            <SettingRow icon={Eraser} label="Clear fit logs" danger onPress={() => { setNote(null); setClearNote(null); setClearing(true); }} />
          </AccountEnd>
        </>
      </Cols>

      {part === null ? null : (
        <Sheet title={setup ? 'Set up' : PARTS[part]} onClose={close}>
          {setup ? (
          <View accessibilityRole="tablist" style={{ flexDirection: 'row', alignItems: 'center' }}>
            <View style={{ position: 'absolute', left: 0, right: 0, height: 8, borderRadius: 4, backgroundColor: STEEL }} />
            {PARTS.map((name, i) => {
              const on = i === part;
              return (
                <View key={name} style={{ flex: 1, alignItems: 'center' }}>
                  <Tap role="button" label={`${name}${on ? ', open' : ''}`} onPress={() => setPart(i)} style={{ width: 88, height: 88 }}>
                    <View style={{ flex: 1, borderRadius: 44, borderWidth: 2, alignItems: 'center', justifyContent: 'center', borderColor: on ? t.accent : STEEL, backgroundColor: on ? t.accent : t.bg }}>
                      <View style={{ position: 'absolute', top: 5, bottom: 5, left: 5, right: 5, borderRadius: 40, borderWidth: 2, borderColor: on ? 'rgba(0,0,0,0.2)' : t.soft }} />
                      <Stamp size={20} color={on ? t.accentInk : t.muted}>{name}</Stamp>
                    </View>
                  </Tap>
                </View>
              );
            })}
          </View>
          ) : null}
          {panes[part]}
          {preview ? (
            <View accessible accessibilityLiveRegion="polite" accessibilityLabel={`Daily target: ${kcal}`} style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 12 }}>
              <Muted>Daily target</Muted>
              <Big size={24} unit="kcal">{fmt(preview.kcal)}</Big>
            </View>
          ) : null}
          {part === 1 && preview?.floored ? <Tag Icon={Shield} label="Safe minimum" say="This pace would need less food than is safe, so your daily target stays at the safe minimum." /> : null}
          <Notice note={note} />
          {setup && part < 2 ? <Btn label="Next" onPress={() => (part || checkYou()) && setPart(part + 1)} /> : <Btn label={setup ? 'Finish set up' : 'Save'} onPress={save} busy={busy} disabled={!setup && !edited && !unitChanged} />}
        </Sheet>
      )}
      {aiming ? <AimSheet aim="reps" value={reps} onPick={n => { setReps(n); keepAim('reps', n); }} onClose={() => setAiming(false)} /> : null}
      {daily && preview ? (
        <Sheet title="Daily targets" onClose={() => setDaily(false)}>
          <Big size={64} unit="kcal">{fmt(preview.kcal)}</Big>
          {[{ label: 'Burn', v: preview.tdee, c: STEEL }, { label: 'Eat', v: preview.kcal, c: t.accent }].map(b => (
            <View key={b.label} accessible accessibilityLabel={`${b.label} ${fmt(b.v)} kcal a day`} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={{ width: 44 }}><Muted>{b.label}</Muted></View>
              <Loaded amount={b.v} most={Math.max(preview.tdee, preview.kcal)} each={100} color={b.c} />
              <View style={{ minWidth: 48, alignItems: 'flex-end' }}><Big size={22}>{fmt(b.v)}</Big></View>
            </View>
          ))}
          <View style={{ flexDirection: 'row', gap: 12 }}>
            {([['Protein', preview.protein, MACRO.protein], ['Carbs', preview.carbs, MACRO.carbs], ['Fiber', preview.fiber, MACRO.fiber]] as const).map(([label, g, c]) => (
              <View key={label} accessible accessibilityLabel={`${label} ${fmt(g)} g`} style={{ flex: 1, alignItems: 'center', gap: 8 }}>
                {/* A plate per macro, its rim in the macro's colour. */}
                <View style={{ width: 92, height: 92, borderRadius: 46, borderWidth: 9, borderColor: c, backgroundColor: PLATE_BODY, alignItems: 'center', justifyContent: 'center' }}><Big size={28} unit="g">{fmt(g)}</Big></View>
                <Stamp size={17} lines={1} color={c}>{label}</Stamp>
              </View>
            ))}
          </View>
          <Muted style={{ fontSize: 13 }}>{`Each plate is 100 kcal. ${data.burn ? 'From your food and weigh-ins' : `${ACTIVITY[v.activity].label} activity`}. Estimate, not medical advice.`}</Muted>
        </Sheet>
      ) : null}
      {clearing ? (
        <Sheet title="Clear fit logs" onClose={closeClear}>
          <Facts say="This erases your weigh-ins, sets, food and daily extras. It can't be undone." items={[{ Icon: Scale, label: 'Weigh-ins', state: 'gone' }, { Icon: Dumbbell, label: 'Sets', state: 'gone' }, { Icon: Apple, label: 'Food', state: 'gone' }, { Icon: CalendarDays, label: 'Daily extras', state: 'gone' }]} />
          <Facts say="Your account and X logs stay." items={[{ Icon: UserRound, label: 'Account', state: 'keep' }, { Icon: ChartSpline, label: 'X logs', state: 'keep' }]} />
          <Muted>This can't be undone.</Muted>
          <Field label={`Type ${FIT_CLEAR_CONFIRM_WORD} to confirm`} value={typed} onChangeText={setTyped} autoCorrect={false} />
          <Notice note={clearNote} />
          <Pair>
            <Btn kind="outline" label="Cancel" onPress={closeClear} />
            <Btn kind="danger" label="Clear fit logs" onPress={clear} busy={busy} disabled={typed.trim().toLowerCase() !== FIT_CLEAR_CONFIRM_WORD} />
          </Pair>
        </Sheet>
      ) : null}
    </Screen>
  );
}
