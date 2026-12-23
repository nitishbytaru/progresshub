import React, { useCallback, useEffect, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { ActivityIndicator, Linking, Pressable, Text, View } from 'react-native';
import Svg, { Circle, Defs, Path, Text as SvgText, TextPath } from 'react-native-svg';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ACTIVITY, GOAL_LABEL, targets, type Activity, type FitProfile, type Goal, type Sex } from '../../../src/lib/fit-nutrition';
import { DIET_LABEL, type Diet } from '../../../src/lib/fit-foods';
import { addDays, type FitLog } from '../../../src/lib/fit-stats';
import { KG_PER_LB, MUSCLES, fmtWeight, fromKg, muscleLabel, type Unit } from '../../../src/lib/fit-units';
import { fmt } from '../../../src/lib/format';
import { FIT_CLEAR_CONFIRM_WORD } from '../../../src/lib/validation';
import { Avatar, useMe, type Me } from '../avatar';
import { OFFLINE, localToday, signOut, useLoad } from '../data';
import { AIMS, keepAim, loadBurn, loadFitProfile, loadWeights, readAim, useUnit } from '../fit-data';
import { AimSheet } from '../fit-log-set';
import { ActivityLadder, DayPegs, DietList, IconTiles, Rim, SlideSwitch } from '../fit-choosers';
import { Big, PLATE, Stamp, Tap } from '../fit-kit';
import { Dumbbell, Eraser, Flame, LogOut, Mars, Repeat2, Scale, Shield, Target, TrendingDown, TrendingUp, UserRound, Venus } from '../icons';
import { DeleteRow } from '../delete-row';
import { API_URL } from '../env';
import { SettingRow } from '../setting-row';
import { supabase } from '../supabase';
import { TelegramRow } from '../telegram-row';
import { MACRO, PLATE_BODY, STEEL, useTheme } from '../theme';
import { Bar, Btn, Field, More, Muted, Notice, Rule, Screen, Sheet, type Note, Cols, useLayout } from '../ui';
import { Offline } from './fit-home';

const pt = (r: number, deg: number) => {
  const a = (deg * Math.PI) / 180;
  return `${(200 + r * Math.cos(a)).toFixed(1)} ${(200 + r * Math.sin(a)).toFixed(1)}`;
};
const RIM = 2 * Math.PI * 122;

/** Your own bumper plate: photo in the hub, name on the rim, and a ring of the muscles trained in 30 days. A tap names and counts them. */
function LifterPlate({ me, logs, today, unit, profile }: { me: Me | null; logs: FitLog[]; today: string; unit: Unit; profile: FitProfile | null }) {
  const t = useTheme();
  const [open, setOpen] = useState(false);
  const { short, tall, wide } = useLayout();
  const size = short ? 200 : wide ? 340 : 300;
  const name = me?.display_name || me?.handle || 'Lifter';
  const recent = logs.filter(l => l.gym && l.day >= addDays(today, -29));
  const split = MUSCLES.map(m => ({ m, n: recent.filter(l => l.muscles.includes(m)).length })).filter(x => x.n > 0).sort((a, b) => b.n - a.n);
  const total = split.reduce((n, x) => n + x.n, 0);
  const gap = split.length > 1 ? 4 : 0;
  const ring = split.map((x, i) => ({ ...x, from: (split.slice(0, i).reduce((n, y) => n + y.n, 0) / total) * 360, size: (x.n / total) * 360 }));
  return (
    <View style={{ gap: 24 }}>
      <Cols gap={24} stack={!tall}>
      <Pressable accessible accessibilityRole={split.length ? 'button' : 'header'} accessibilityLabel={split.length ? `${name}. Trained in the last 30 days: ${split.map(x => `${muscleLabel(x.m)} ${x.n}`).join(', ')}. Show details` : name} disabled={!split.length} onPress={() => setOpen(true)} style={{ alignSelf: 'center', alignItems: 'center', gap: 8 }}>
      <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
        <Svg width={size} height={size} viewBox="0 0 400 400" style={{ position: 'absolute' }}>
          <Defs>
            <Path id="rim-name" d={`M ${pt(160, 195)} A 160 160 0 0 1 ${pt(160, -15)}`} />
            <Path id="rim-handle" d={`M ${pt(176, 145)} A 176 176 0 0 0 ${pt(176, 35)}`} />
          </Defs>
          <Circle cx={200} cy={200} r={198} fill={PLATE_BODY} />
          <Circle cx={200} cy={200} r={194} fill="none" stroke={t.line} strokeWidth={2} />
          <Circle cx={200} cy={200} r={142} fill="none" stroke={t.bg} strokeWidth={4} />
          <SvgText fill={t.text} fontFamily={t.display} fontSize={Math.min(38, (400 / Math.max(name.length, 1) - 2) / 0.5)} letterSpacing={2} textAnchor="middle">
            <TextPath href="#rim-name" startOffset="50%">{name.toUpperCase()}</TextPath>
          </SvgText>
          {me?.handle ? (
            <SvgText fill={STEEL} fontFamily={t.display} fontSize={Math.min(22, 560 / me.handle.length)} letterSpacing={1.5} textAnchor="middle">
              <TextPath href="#rim-handle" startOffset="50%">{`@${me.handle}`}</TextPath>
            </SvgText>
          ) : null}
          <Circle cx={200} cy={200} r={122} fill="none" stroke={t.track} strokeWidth={26} />
          {ring.map(x => <Circle key={x.m} cx={200} cy={200} r={122} fill="none" stroke={PLATE[x.m].fill} strokeWidth={26} strokeDasharray={`${(Math.max(x.size - gap, 1) / 360) * RIM} ${RIM}`} transform={`rotate(${x.from - 90} 200 200)`} />)}
          <Circle cx={200} cy={200} r={103} fill={t.bg} />
        </Svg>
        <View style={{ borderWidth: 4, borderColor: STEEL, borderRadius: size / 4 }}><Avatar src={me?.avatar_url ?? null} name={name} size={Math.round(size * 0.453)} theme={t} /></View>
      </View>
      {split.length ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2, paddingLeft: 8 }}><Muted>Last 30 days</Muted><More /></View> : null}
      </Pressable>
      <View style={{ flexGrow: 1, justifyContent: 'center' }}><ToGo kg={logs[0]?.kg ?? null} profile={profile} unit={unit} /></View>
      </Cols>
      {open ? (
        <Sheet title="Last 30 days" onClose={() => setOpen(false)}>
          <Big size={44} unit={recent.length === 1 ? 'gym day' : 'gym days'}>{recent.length}</Big>
          <Rule />
          {split.map(({ m, n }) => (
            <View key={m} accessible accessibilityLabel={`${muscleLabel(m)}: ${n} ${n === 1 ? 'day' : 'days'}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 28 }}>
              <View style={{ width: 84 }}><Muted lines={1}>{muscleLabel(m)}</Muted></View>
              <View style={{ flex: 1 }}><Bar height={12} pct={(n / split[0].n) * 100} color={PLATE[m].fill} /></View>
              <View style={{ minWidth: 26, alignItems: 'flex-end' }}><Big size={22}>{n}</Big></View>
            </View>
          ))}
        </Sheet>
      ) : null}
    </View>
  );
}

/** Now to target as a bar holding one plate for every kilo (or pound) still to go. */
function ToGo({ kg, profile, unit }: { kg: number | null; profile: FitProfile | null; unit: Unit }) {
  const t = useTheme();
  if (kg === null) return <Muted style={{ textAlign: 'center' }}>Log a weigh-in to put your weight on the bar.</Muted>;
  const target = profile?.target_kg ?? null;
  const diff = target === null ? 0 : target - kg;
  const left = Math.abs(fromKg(diff, unit));
  const done = target !== null && (left < 0.05 || (profile?.goal === 'lose' && diff > 0) || (profile?.goal === 'gain' && diff < 0));
  const weeks = target !== null && !done && profile && profile.goal !== 'maintain' && profile.weekly_rate_kg > 0 ? Math.ceil(Math.abs(diff) / profile.weekly_rate_kg) : null;
  const plates = target === null || done ? 0 : Math.min(24, Math.max(1, Math.ceil(left)));
  return (
    <View style={{ gap: 10 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <View accessible><Muted>Now</Muted><Big size={38} unit={unit}>{fmtWeight(kg, unit)}</Big></View>
        {target === null ? null : <View accessible style={{ alignItems: 'flex-end' }}><Muted>Target</Muted><Big size={38} unit={unit}>{fmtWeight(target, unit)}</Big></View>}
      </View>
      <View importantForAccessibility="no-hide-descendants" style={{ height: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 3, paddingHorizontal: 20 }}>
        <View style={{ position: 'absolute', left: 0, right: 0, height: 8, borderRadius: 4, backgroundColor: STEEL }} />
        <View style={{ position: 'absolute', left: 8, width: 8, height: 32, borderRadius: 2, backgroundColor: STEEL }} />
        <View style={{ position: 'absolute', right: 8, width: 8, height: 32, borderRadius: 2, backgroundColor: STEEL }} />
        {Array.from({ length: plates }, (_, i) => <View key={i} style={{ flex: 1, maxWidth: 16, height: 52, borderRadius: 3, backgroundColor: t.accent }} />)}
      </View>
      {target === null ? null : (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', columnGap: 12 }}>
          <Muted>{done ? 'Target reached' : `${left.toFixed(1)} ${unit} to ${diff < 0 ? 'take off' : 'load on'}`}</Muted>
          {weeks === null ? null : <Muted>{`about ${weeks} ${weeks === 1 ? 'week' : 'weeks'}`}</Muted>}
        </View>
      )}
    </View>
  );
}

const GOALS = ([['lose', TrendingDown], ['maintain', Scale], ['gain', TrendingUp]] as const).map(([value, Icon]) => ({ value: value as Goal, label: GOAL_LABEL[value], Icon }));
const PACES = [['0.25', 'gentle'], ['0.5', 'steady'], ['0.75', 'firm'], ['1', 'hard']];
/** The three parts of the profile. They save together, so each window sends the other two as they were. */
const PARTS = ['You', 'Goal', 'Habits'];
const CLEARED = ['workout_sets', 'food_logs', 'fit_days', 'weight_logs', 'custom_foods'];
type Edit = Partial<{ sex: Sex; goal: Goal; diet: Diet; activity: Activity; birth: string; height: string; gymDays: number; rate: string; target: string }>;

export function MeScreen() {
  const { tall } = useLayout();
  const t = useTheme();
  const today = localToday();
  const me = useMe();
  const [savedUnit, setUnit] = useUnit();
  const { uid, data, stale, reload } = useLoad('me', async id => {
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
  if (!data) return <Screen onRefresh={reload}>{stale ? <Offline stale /> : <ActivityIndicator color={t.accent} style={{ marginTop: 120 }} />}</Screen>;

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
    const problem = !v.sex ? 'Pick male or female. The calorie formula needs it.' : !birthOk ? `Enter a birth year from 1920 to ${Math.min(2015, last)}.` : !(height >= 100 && height <= 250) ? 'Enter your height in cm, from 100 to 250.' : null;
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
      return setNote({ text: `Target weight must be ${unit === 'lb' ? '44 to 880 lb' : '20 to 400 kg'}.` });
    }
    setBusy(true);
    const row = { sex: v.sex!, goal: v.goal, diet: v.diet, activity: v.activity, birth_year: num(v.birth), height_cm: Math.round(height * 10) / 10, gym_days_target: v.gymDays, target_kg: target === null ? null : Math.round(target * 100) / 100, weekly_rate_kg: v.goal === 'maintain' ? 0 : num(v.rate), updated_at: new Date().toISOString() };
    const { error } = await supabase.from('fit_profiles').upsert({ user_id: uid, ...row });
    setBusy(false);
    if (error) return setNote({ text: `Not saved. ${OFFLINE}` });
    // Used at once: a second part saved before the reload must not send this one's old values back.
    setSaved({ water_target_ml: 3000, ...p, ...row });
    setNote({ ok: true, text: 'Saved. Your food targets are updated.' });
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
    setClearNote({ ok: true, text: 'Your fit logs are cleared.' });
    reload();
  }

  const panes = [
    <View key="you" style={{ gap: 18 }}>
      <Rim label="Sex, for the calorie formula" />
      <SlideSwitch label="Sex, for the calorie formula" options={[{ value: 'male', label: 'Male', Icon: Mars }, { value: 'female', label: 'Female', Icon: Venus }]} value={v.sex} onPick={sex => set({ sex })} />
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <View style={{ flex: 1 }}><Field label="Birth year" value={v.birth} onChangeText={x => set({ birth: x.replace(/\D/g, '').slice(0, 4) })} keyboardType="number-pad" placeholder="1998" /></View>
        <View style={{ flex: 1 }}><Field label="Height, cm" value={v.height} onChangeText={x => set({ height: x })} keyboardType="decimal-pad" placeholder="172" /></View>
      </View>
      <ActivityLadder value={v.activity} onPick={activity => set({ activity })} />
    </View>,
    <View key="goal" style={{ gap: 18 }}>
      <IconTiles label="Goal" options={GOALS} value={v.goal} onPick={goal => set({ goal })} height={104} />
      <Rim label="Weight unit" />
      <SlideSwitch label="Weight unit" options={[{ value: 'kg', label: 'kg' }, { value: 'lb', label: 'lb' }]} value={unit} onPick={u => { setNote(null); setUnitEdit(u); setEdit(e => ({ ...e, target: undefined })); }} />
      <Field label={`Target weight, ${unit} (optional)`} value={v.target} onChangeText={target => set({ target })} keyboardType="decimal-pad" />
      {v.goal === 'maintain' ? null : (
        <View accessibilityRole="radiogroup" accessibilityLabel="Change per week" style={{ gap: 10 }}>
          <Rim label="Pace, kg a week" />
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {PACES.map(([r, hint]) => {
              const on = num(v.rate) === Number(r);
              return (
                <Tap key={r} on={on} label={`${r} kg a week, ${hint}`} onPress={() => set({ rate: r })} style={{ flex: 1, height: 64 }}>
                  <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', borderRadius: 14, borderWidth: 1, borderColor: on ? t.accent : t.line, backgroundColor: on ? t.accent : 'transparent' }}>
                    <Big size={20} color={on ? t.accentInk : t.text}>{r}</Big>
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

  const kcal = preview ? `${fmt(preview.kcal)} kcal` : '';
  const rows: React.ComponentProps<typeof SettingRow>[] = [
    ...(p
      ? [
          { icon: UserRound, label: PARTS[0], value: `${Math.round(p.height_cm * 10) / 10} cm, ${ACTIVITY[p.activity].label.toLowerCase()}`, onPress: () => openPart(0) },
          { icon: Target, label: PARTS[1], value: `${GOAL_LABEL[p.goal]}${p.target_kg ? `, ${fmtWeight(p.target_kg, savedUnit)} ${savedUnit}` : ''}`, onPress: () => openPart(1) },
          { icon: Repeat2, label: PARTS[2], value: `${DIET_LABEL[p.diet]}, ${p.gym_days_target} gym ${p.gym_days_target === 1 ? 'day' : 'days'}`, onPress: () => openPart(2) },
        ]
      : []),
    { icon: Dumbbell, label: 'Reps per set', value: String(reps), onPress: () => setAiming(true) },
    ...(preview ? [{ icon: Flame, label: 'Daily targets', value: kcal, onPress: () => setDaily(true) }] : []),
  ];
  const account: typeof rows = [
    { icon: Shield, label: 'Privacy policy', end: 'web', onPress: () => Linking.openURL(`${API_URL}/privacy`) },
    { icon: LogOut, label: 'Sign out', end: 'none', onPress: signOut },
    { icon: Eraser, label: 'Clear fit logs', danger: true, onPress: () => { setNote(null); setClearNote(null); setClearing(true); } },
  ];

  return (
    <Screen onRefresh={reload} gap={24}>
      <Offline stale={stale} />
      <Cols top gap={24} stack={tall}>
        <LifterPlate me={me} logs={data.logs} today={today} unit={savedUnit} profile={p} />
        <>
          {setup ? <Btn label="Set up your profile" onPress={() => openPart(0)} /> : null}
          {part === null ? <Notice note={note} /> : null}
          {clearing ? null : <Notice note={clearNote} />}
          <View accessibilityLabel="Your profile" style={{ borderWidth: 1, borderColor: t.line, borderRadius: 16, overflow: 'hidden' }}>
            {rows.map(row => <View key={row.label}><SettingRow {...row} /><Rule /></View>)}
            <TelegramRow product="fit" />
            {account.map(row => <View key={row.label}><Rule /><SettingRow {...row} /></View>)}
            <Rule />
            <DeleteRow />
          </View>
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
              <View style={{ flex: 1, height: 10, borderRadius: 5, backgroundColor: t.track }}><View style={{ width: `${(b.v / Math.max(preview.tdee, preview.kcal)) * 100}%`, height: 10, borderRadius: 5, backgroundColor: b.c }} /></View>
              <View style={{ minWidth: 48, alignItems: 'flex-end' }}><Big size={18}>{fmt(b.v)}</Big></View>
            </View>
          ))}
          <View style={{ flexDirection: 'row', gap: 12 }}>
            {([['Protein', preview.protein, MACRO.protein], ['Carbs', preview.carbs, MACRO.carbs], ['Fiber', preview.fiber, MACRO.fiber]] as const).map(([label, g, c]) => (
              <View key={label} accessible style={{ flex: 1, borderTopWidth: 2, borderColor: c, paddingTop: 10, gap: 4 }}>
                <Muted lines={1}>{label}</Muted>
                <Big size={26} unit="g">{fmt(g)}</Big>
              </View>
            ))}
          </View>
          <Muted style={{ fontSize: 13 }}>{`${data.burn ? 'From your food and weigh-ins' : `${ACTIVITY[v.activity].label} activity`}. An estimate, not medical advice.`}</Muted>
        </Sheet>
      ) : null}
      {clearing ? (
        <Sheet title="Clear fit logs" onClose={closeClear}>
          <Muted>This erases your weigh-ins, sets, food and daily extras. Your account and X logs stay. It can't be undone.</Muted>
          <Field label={`Type ${FIT_CLEAR_CONFIRM_WORD} to confirm`} value={typed} onChangeText={setTyped} autoCorrect={false} />
          <Notice note={clearNote} />
          <Btn kind="danger" label="Clear fit logs" onPress={clear} busy={busy} disabled={typed.trim().toLowerCase() !== FIT_CLEAR_CONFIRM_WORD} />
          <Btn kind="outline" label="Cancel" onPress={closeClear} />
        </Sheet>
      ) : null}
    </Screen>
  );
}
