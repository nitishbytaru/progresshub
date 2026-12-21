import React, { useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import Svg, { Circle, Defs, Path, Text as SvgText, TextPath } from 'react-native-svg';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useNavigation } from '@react-navigation/native';
import { ACTIVITY, GOAL_LABEL, targets, type Activity, type FitProfile, type Goal, type Sex } from '../../../src/lib/fit-nutrition';
import type { Diet } from '../../../src/lib/fit-foods';
import { addDays, type FitLog } from '../../../src/lib/fit-stats';
import { KG_PER_LB, MUSCLES, fmtWeight, fromKg, muscleLabel, type Unit } from '../../../src/lib/fit-units';
import { fmt } from '../../../src/lib/format';
import { FIT_CLEAR_CONFIRM_WORD } from '../../../src/lib/validation';
import { Avatar, useMe, type Me } from '../avatar';
import { OFFLINE, localToday, signOut, useLoad } from '../data';
import { loadFitProfile, loadWeights, useUnit } from '../fit-data';
import { ActivityLadder, DayPegs, DietList, IconTiles, Rim, SlideSwitch } from '../fit-choosers';
import { Big, PLATE, SectionHead, Slab, Stamp, Tap } from '../fit-kit';
import { Mars, Scale, TrendingDown, TrendingUp, Venus } from '../icons';
import { supabase } from '../supabase';
import { DANGER, MACRO, PLATE_BODY, STEEL, useTheme } from '../theme';
import { Btn, Card, Field, H, Muted, Notice, Screen, type Note, Cols } from '../ui';
import { Offline } from './fit-home';
import { TelegramCard } from './x';

const pt = (r: number, deg: number) => {
  const a = (deg * Math.PI) / 180;
  return `${(200 + r * Math.cos(a)).toFixed(1)} ${(200 + r * Math.sin(a)).toFixed(1)}`;
};
const RIM = 2 * Math.PI * 122;

/** Your own bumper plate: photo in the hub, name on the rim, and a ring of the muscles trained in 30 days. */
function LifterPlate({ me, logs, today, unit, profile }: { me: Me | null; logs: FitLog[]; today: string; unit: Unit; profile: FitProfile | null }) {
  const t = useTheme();
  const name = me?.display_name || me?.handle || 'Lifter';
  const recent = logs.filter(l => l.gym && l.day >= addDays(today, -29));
  const split = MUSCLES.map(m => ({ m, n: recent.filter(l => l.muscles.includes(m)).length })).filter(x => x.n > 0).sort((a, b) => b.n - a.n);
  const total = split.reduce((n, x) => n + x.n, 0);
  const gap = split.length > 1 ? 4 : 0;
  const ring = split.map((x, i) => ({ ...x, from: (split.slice(0, i).reduce((n, y) => n + y.n, 0) / total) * 360, size: (x.n / total) * 360 }));
  return (
    <View style={{ gap: 24 }}>
      <View accessible accessibilityRole="header" accessibilityLabel={name} style={{ width: 300, height: 300, alignSelf: 'center', alignItems: 'center', justifyContent: 'center' }}>
        <Svg width={300} height={300} viewBox="0 0 400 400" style={{ position: 'absolute' }}>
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
        <View style={{ borderWidth: 4, borderColor: STEEL, borderRadius: 74 }}><Avatar src={me?.avatar_url ?? null} name={name} size={136} theme={t} /></View>
      </View>
      <ToGo kg={logs[0]?.kg ?? null} profile={profile} unit={unit} />
      {split.length ? (
        <View accessible accessibilityLabel={`Trained in the last 30 days: ${split.map(x => `${muscleLabel(x.m)} ${x.n}`).join(', ')}`} style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 18, rowGap: 8 }}>
          {split.map(({ m, n }) => (
            <View key={m} style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
              <View style={{ width: 6, height: 20, borderRadius: 2, backgroundColor: PLATE[m].fill }} />
              <Muted>{muscleLabel(m)}</Muted>
              <Big size={18}>{n}</Big>
            </View>
          ))}
        </View>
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
const TABS = ['You', 'Goal', 'Habits'];
const CLEARED = ['workout_sets', 'food_logs', 'fit_days', 'weight_logs', 'custom_foods'];
type Edit = Partial<{ sex: Sex; goal: Goal; diet: Diet; activity: Activity; birth: string; height: string; gymDays: number; rate: string; target: string }>;

export function MeScreen() {
  const t = useTheme();
  const navigation = useNavigation<any>();
  const today = localToday();
  const me = useMe();
  const [unit, setUnit] = useUnit();
  const { uid, data, stale, reload } = useLoad('me', async id => {
    const [w, profile] = await Promise.all([loadWeights(id), loadFitProfile(id)]);
    return { logs: w.logs, profile };
  });
  const [edit, setEdit] = useState<Edit>({});
  const [tab, setTab] = useState(0);
  const [note, setNote] = useState<Note>(null);
  const [busy, setBusy] = useState(false);
  const [clearNote, setClearNote] = useState<Note>(null);
  const [clearing, setClearing] = useState(false);
  const [typed, setTyped] = useState('');
  if (!data) return <Screen onRefresh={reload}>{stale ? <Offline stale /> : <ActivityIndicator color={t.accent} style={{ marginTop: 120 }} />}</Screen>;

  const p = data.profile;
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
    ? targets({ sex: v.sex, birth_year: num(v.birth), height_cm: height, activity: v.activity, goal: v.goal, target_kg: null, weekly_rate_kg: num(v.rate), diet: v.diet, gym_days_target: v.gymDays, water_target_ml: 3000 }, kg, today)
    : null;

  function checkYou() {
    const problem = !v.sex ? 'Pick male or female. The calorie formula needs it.' : !birthOk ? `Enter a birth year from 1920 to ${Math.min(2015, last)}.` : !(height >= 100 && height <= 250) ? 'Enter your height in cm, from 100 to 250.' : null;
    if (!problem) return true;
    setTab(0);
    setNote({ text: problem });
    return false;
  }
  async function save() {
    if (!checkYou()) return;
    // An untouched target keeps its stored kg, so switching units never rewrites it.
    const target = edit.target === undefined ? p?.target_kg ?? null : edit.target.trim() ? num(edit.target) * (unit === 'lb' ? KG_PER_LB : 1) : null;
    if (target !== null && !(target >= 20 && target <= 400)) {
      setTab(1);
      return setNote({ text: `Target weight must be ${unit === 'lb' ? '44 to 880 lb' : '20 to 400 kg'}.` });
    }
    setBusy(true);
    const { error } = await supabase.from('fit_profiles').upsert({ user_id: uid, sex: v.sex, goal: v.goal, diet: v.diet, activity: v.activity, birth_year: num(v.birth), height_cm: Math.round(height * 10) / 10, gym_days_target: v.gymDays, target_kg: target === null ? null : Math.round(target * 100) / 100, weekly_rate_kg: v.goal === 'maintain' ? 0 : num(v.rate), updated_at: new Date().toISOString() });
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
      <SlideSwitch label="Weight unit" options={[{ value: 'kg', label: 'kg' }, { value: 'lb', label: 'lb' }]} value={unit} onPick={u => { setUnit(u); setEdit(e => ({ ...e, target: undefined })); }} />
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

  return (
    <Screen onRefresh={reload}>
      <Offline stale={stale} />
      <Cols top>
        <>
          <LifterPlate me={me} logs={data.logs} today={today} unit={unit} profile={p} />

          <Slab label="Your profile">
            <SectionHead title={setup ? 'Set up' : 'Profile'}>{setup ? `${tab + 1}/3` : undefined}</SectionHead>
            <View accessibilityRole="tablist" style={{ flexDirection: 'row', alignItems: 'center' }}>
              <View style={{ position: 'absolute', left: 0, right: 0, height: 8, borderRadius: 4, backgroundColor: STEEL }} />
              {TABS.map((name, i) => {
                const on = i === tab;
                return (
                  <View key={name} style={{ flex: 1, alignItems: 'center' }}>
                    <Tap role="button" label={`${name}${on ? ', open' : ''}`} onPress={() => setTab(i)} style={{ width: 88, height: 88 }}>
                      <View style={{ flex: 1, borderRadius: 44, borderWidth: 2, alignItems: 'center', justifyContent: 'center', borderColor: on ? t.accent : STEEL, backgroundColor: on ? t.accent : t.bg }}>
                        <View style={{ position: 'absolute', top: 5, bottom: 5, left: 5, right: 5, borderRadius: 40, borderWidth: 2, borderColor: on ? 'rgba(0,0,0,0.2)' : t.soft }} />
                        <Stamp size={20} color={on ? t.accentInk : t.muted}>{name}</Stamp>
                      </View>
                    </Tap>
                  </View>
                );
              })}
            </View>
            {panes[tab]}
            <Notice note={note} />
            {setup && tab < 2 ? <Btn label="Next" onPress={() => (tab || checkYou()) && setTab(tab + 1)} /> : <Btn label={setup ? 'Finish set up' : 'Save'} onPress={save} busy={busy && !clearing} disabled={!setup && !Object.values(edit).some(x => x !== undefined)} />}
          </Slab>

        </>
        <>
          {preview ? (
            <Slab label="Daily targets">
              <SectionHead title="Daily targets" />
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
              <Muted style={{ fontSize: 13 }}>{`${ACTIVITY[v.activity].label} activity. An estimate, not medical advice.`}</Muted>
            </Slab>
          ) : null}

          <TelegramCard product="fit" />
          <Btn kind="outline" label="Account and privacy" onPress={() => navigation.navigate('Profile')} />
          <Btn kind="outline" label="Sign out" onPress={signOut} />
          <Notice note={clearNote} />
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
        </>
      </Cols>
    </Screen>
  );
}
