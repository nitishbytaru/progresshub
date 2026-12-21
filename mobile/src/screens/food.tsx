import React, { useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { useNavigation, useRoute } from '@react-navigation/native';
import { ALL_MEALS, FOOD_BY_KEY, MEALS, formatQty, guessFood, mealLabel, searchFoods, servingStep, type Food, type FoodGroup, type Meal } from '../../../src/lib/fit-foods';
import { adaptiveTdee, targets } from '../../../src/lib/fit-nutrition';
import { addDays, weekStart } from '../../../src/lib/fit-stats';
import { fmt, fmtDateShort } from '../../../src/lib/format';
import { MonthPicker } from '../calendar';
import { OFFLINE, localToday, must, useLoad } from '../data';
import { MAX_BACK, loadFitProfile, loadWeights } from '../fit-data';
import { Big, SectionHead, Slab, Stamp } from '../fit-kit';
import { FuelPlate } from '../fuel-plate';
import { Apple, CakeSlice, CalendarDays, ChevronLeft, ChevronRight, Cookie, Copy, Drumstick, Dumbbell, Egg, GlassWater, Milk, Minus, Moon, Nut, Plus, Salad, Soup, Sun, Sunrise, Trash2, UtensilsCrossed, Wheat } from '../icons';
import { supabase } from '../supabase';
import { STEEL, useTheme } from '../theme';
import { Btn, Field, IconBtn, Muted, Notice, Num, Screen, Txt, type Note, Cols } from '../ui';
import { Offline } from './fit-home';

type IconType = typeof Sun;
export const MEAL_ICON: Record<Meal, IconType> = { breakfast: Sunrise, lunch: Sun, snack: Cookie, dinner: Moon, custom: UtensilsCrossed };
/** Food tints (FIT-DESIGN.md --food-*): icon discs only. */
const GROUP: Record<FoodGroup, [string, IconType]> = {
  grains: ['#e8c27a', Wheat], dals: ['#d9a05b', Soup], dairy: ['#efe6d2', Milk], eggs: ['#f6dc7a', Egg], meat: ['#e08a6e', Drumstick], veg: ['#8fcf7a', Salad],
  fruit: ['#f49a8a', Apple], nuts: ['#c49a74', Nut], snacks: ['#e6b58f', Cookie], protein: ['#b9b4f0', Dumbbell], drinks: ['#8ec8e8', GlassWater], sweets: ['#eda3c5', CakeSlice],
};
function FoodDisc({ food, size = 36 }: { food: Food | null; size?: number }) {
  const [color, Icon] = food ? GROUP[food.group] : [STEEL, UtensilsCrossed];
  return <View style={{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: color }}><Icon size={size * 0.56} color="#141414" /></View>;
}

type Row = { id: string; day: string; source: string; food_key: string | null; meal: Meal; name: string; serving_label: string; servings: number; kcal: number; protein: number; carbs: number; fat: number; fiber: number };
const loadRange = async (uid: string, from: string, to: string): Promise<Row[]> =>
  (must(await supabase.from('food_logs').select('id, day, source, food_key, meal, name, serving_label, servings, kcal, protein_g, carbs_g, fat_g, fiber_g').eq('user_id', uid).gte('day', from).lte('day', to).order('created_at').order('id')) ?? []).map(r => ({
    id: r.id, day: r.day, source: r.source, food_key: r.food_key, meal: r.meal, name: r.name, serving_label: r.serving_label, servings: Number(r.servings), kcal: Number(r.kcal), protein: Number(r.protein_g), carbs: Number(r.carbs_g), fat: Number(r.fat_g), fiber: Number(r.fiber_g ?? 0),
  }));

export function FoodScreen() {
  const t = useTheme();
  const navigation = useNavigation<any>();
  const today = localToday();
  const [day, setDay] = useState(today);
  const mon = weekStart(day);
  const { uid, data, stale, reload } = useLoad(`food:${mon}`, async id => {
    // The shown week with the day before it (for "same as yesterday"), and four weeks for the burn estimate.
    const [week, month, profile, w] = await Promise.all([loadRange(id, addDays(mon, -1), addDays(mon, 6)), loadRange(id, addDays(today, -28), today), loadFitProfile(id), loadWeights(id)]);
    const perDay = new Map<string, number>();
    month.forEach(e => perDay.set(e.day, (perDay.get(e.day) ?? 0) + e.kcal));
    const recent = w.logs.filter(l => l.day >= addDays(today, -60));
    const observed = adaptiveTdee([...perDay].map(([d, kcal]) => ({ day: d, kcal })), recent);
    return { mon, week, goal: profile && w.logs[0] ? targets(profile, w.logs[0].kg, today, observed?.tdee) : null };
  });
  const [note, setNote] = useState<Note>(null);
  const [busy, setBusy] = useState(false);
  // A new week shows its days at once; its numbers follow.
  const ready = data?.mon === mon;
  const week = ready ? data.week : [];
  const rows = week.filter(r => r.day === day);
  const goal = data?.goal ?? null;
  const totals = rows.reduce((a, r) => ({ kcal: a.kcal + r.kcal, protein: a.protein + r.protein, carbs: a.carbs + r.carbs, fiber: a.fiber + r.fiber }), { kcal: 0, protein: 0, carbs: 0, fiber: 0 });

  async function run(work: PromiseLike<{ error: unknown }>, done: string) {
    setBusy(true);
    const { error } = await work;
    setBusy(false);
    setNote(error ? { text: `Not saved. ${OFFLINE}` } : { ok: true, text: done });
    reload();
  }
  const copy = (meal: Meal) => {
    const from = week.filter(r => r.day === addDays(day, -1) && r.meal === meal);
    run(supabase.from('food_logs').insert(from.map(r => ({ user_id: uid, day, meal, source: r.source, food_key: r.food_key, name: r.name, serving_label: r.serving_label, servings: r.servings, kcal: r.kcal, protein_g: r.protein, carbs_g: r.carbs, fat_g: r.fat, fiber_g: r.fiber }))), `Copied yesterday's ${mealLabel(meal).toLowerCase()}.`);
  };

  return (
    <Screen onRefresh={reload}>
      <Offline stale={stale} />
      <View accessible accessibilityRole="header" accessibilityLabel="Fuel the work" style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 12, paddingTop: 4 }}>
        <Stamp size={44}>Fuel</Stamp>
        <Stamp size={44} color={t.muted}>the work</Stamp>
      </View>
      <WeekStrip mon={mon} day={day} today={today} kcal={d => week.reduce((n, r) => n + (r.day === d ? r.kcal : 0), 0)} target={goal?.kcal ?? null} onPick={d => { setDay(d); setNote(null); }} />
      <Cols>
        <Slab label="Day totals">
          <SectionHead title="Macros" />
          <FuelPlate key={day} totals={totals} targets={goal} />
          {ready && !goal ? (
          <>
              <Muted>Add your details and a weigh-in to get calorie and protein targets.</Muted>
              <Btn kind="outline" label="Set up targets" onPress={() => navigation.navigate('Me')} />
          </>
          ) : goal ? (
            <Muted style={{ fontSize: 13, textAlign: 'center' }}>Targets are estimates, not medical advice.</Muted>
          ) : null}
        </Slab>
        <Slab label="Meals" gap={12}>
          <SectionHead title="Meals">{`${fmt(totals.kcal)} kcal`}</SectionHead>
          <Notice note={note} />
          {!ready && !stale ? <ActivityIndicator color={t.accent} /> : null}
          {(rows.some(r => r.meal === 'custom') ? ALL_MEALS : MEALS).map((meal, i) => {
            const items = rows.filter(r => r.meal === meal);
            const Icon = MEAL_ICON[meal];
            const again = ready && !items.length && week.some(r => r.day === addDays(day, -1) && r.meal === meal);
            const add = () => navigation.navigate('AddFood', { day, meal });
            return (
              <View key={meal} style={{ borderTopWidth: i ? 1 : 0, borderColor: t.line, paddingTop: i ? 12 : 0, gap: 4 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <View style={{ width: 40, height: 40, borderRadius: 20, borderWidth: 2, alignItems: 'center', justifyContent: 'center', borderColor: items.length ? t.accent : STEEL, backgroundColor: items.length ? t.accent : 'transparent' }}><Icon size={18} color={items.length ? t.accentInk : t.muted} /></View>
                  <View style={{ flex: 1 }}><Stamp header size={24} color={items.length ? t.text : t.muted} lines={1}>{mealLabel(meal)}</Stamp></View>
                  {items.length ? <Big size={20} color={t.muted}>{fmt(items.reduce((n, r) => n + r.kcal, 0))}</Big> : null}
                  <Pressable accessibilityRole="button" accessibilityLabel={`Add food to ${mealLabel(meal)}`} onPress={add} style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }}>
                    <View style={{ width: 40, height: 40, borderRadius: 20, borderWidth: 1, alignItems: 'center', justifyContent: 'center', borderColor: items.length ? t.accent : t.line, backgroundColor: items.length ? t.accent : 'transparent' }}><Plus size={20} color={items.length ? t.accentInk : t.text} /></View>
                  </Pressable>
                </View>
                {items.map(r => (
                  <View key={r.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52 }}>
                    <FoodDisc food={(r.food_key ? FOOD_BY_KEY.get(r.food_key) : null) ?? guessFood(r.name)} />
                    <View style={{ flex: 1 }}>
                      <Txt lines={2}>{r.name}</Txt>
                      <Muted style={{ fontSize: 13 }}>{`${formatQty(r.servings, r.serving_label)}, ${fmt(r.protein)} g protein`}</Muted>
                    </View>
                    <Big size={19}>{fmt(r.kcal)}</Big>
                    <IconBtn label={`Delete ${r.name}`} onPress={() => !busy && run(supabase.from('food_logs').delete().eq('id', r.id), `Removed ${r.name}.`)}><Trash2 size={18} color={t.muted} /></IconBtn>
                  </View>
                ))}
                {again ? (
                  <Pressable accessibilityRole="button" disabled={busy} onPress={() => copy(meal)} style={{ minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 52 }}>
                    <Copy size={14} color={t.muted} />
                    <Muted>Same as yesterday</Muted>
                  </Pressable>
                ) : null}
              </View>
            );
          })}
        </Slab>
      </Cols>
    </Screen>
  );
}

const R = 17;
const RING = 2 * Math.PI * R;
/** Mon to Sun as calorie rings filling toward the target; the picked day is the chalk disc. */
function WeekStrip({ mon, day, today, kcal, target, onPick }: { mon: string; day: string; today: string; kcal: (d: string) => number; target: number | null; onPick: (d: string) => void }) {
  const t = useTheme();
  const [open, setOpen] = useState(false);
  const min = addDays(today, -MAX_BACK);
  const days = Array.from({ length: 7 }, (_, i) => addDays(mon, i));
  const max = target ?? Math.max(1, ...days.map(kcal));
  const back = addDays(day, -7) >= min;
  const on = mon < weekStart(today);
  const next = addDays(day, 7) > today ? today : addDays(day, 7);
  const arrow = (ok: boolean, label: string, to: string, Icon: IconType) => <View style={{ opacity: ok ? 1 : 0.3 }}><IconBtn label={label} onPress={() => ok && onPick(to)}><Icon size={20} color={t.text} /></IconBtn></View>;
  return (
    <Slab label="Pick a day" gap={8}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', margin: -8 }}>
        {arrow(back, 'Previous week', addDays(day, -7), ChevronLeft)}
        <Pressable accessibilityRole="button" accessibilityLabel={`${day === today ? 'Today' : fmtDateShort(day)}. Pick another day`} accessibilityState={{ expanded: open }} onPress={() => setOpen(!open)} style={{ minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <CalendarDays size={18} color={t.muted} />
          <Stamp size={22}>{day === today ? 'Today' : fmtDateShort(day)}</Stamp>
        </Pressable>
        {arrow(on, 'Next week', next, ChevronRight)}
      </View>
      {open ? (
        <MonthPicker value={day} min={min} max={today} onPick={d => { onPick(d); setOpen(false); }} />
      ) : (
        <View style={{ flexDirection: 'row' }}>
          {days.map((d, i) => {
            const picked = d === day;
            const off = d > today || d < min;
            const eaten = kcal(d);
            const over = target !== null && eaten > target * 1.1;
            return (
              <Pressable key={d} accessibilityRole="button" accessibilityState={{ selected: picked, disabled: off }} accessibilityLabel={`${fmtDateShort(d)}: ${fmt(eaten)} kcal${target ? ` of ${fmt(target)}` : ''}`} disabled={off} onPress={() => onPick(d)} style={{ flex: 1, alignItems: 'center', gap: 5, paddingVertical: 4, opacity: off ? 0.35 : 1 }}>
                <Text maxFontSizeMultiplier={1.2} style={{ color: picked ? t.text : t.muted, fontFamily: t.bold, fontSize: 12 }}>{'MTWTFSS'[i]}</Text>
                <View style={{ width: 42, height: 42, alignItems: 'center', justifyContent: 'center' }}>
                  <Svg width={42} height={42} viewBox="0 0 44 44" style={{ position: 'absolute' }}>
                    <Circle cx={22} cy={22} r={R} fill={picked ? t.accent : 'none'} stroke={t.track} strokeWidth={4} />
                    {eaten > 0 ? <Circle cx={22} cy={22} r={R + (picked ? 3 : 0)} fill="none" stroke={t.accent} strokeWidth={picked ? 2 : 4} strokeLinecap={over ? 'butt' : 'round'} strokeDasharray={over ? '3 2.4' : `${RING * Math.min(1, eaten / max)} ${RING * 2}`} transform="rotate(-90 22 22)" /> : null}
                  </Svg>
                  <Text allowFontScaling={false} style={{ color: picked ? t.accentInk : t.text, fontFamily: t.num, fontSize: 16, includeFontPadding: false }}>{Number(d.slice(8))}</Text>
                </View>
                <View style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: d === today ? t.accent : 'transparent' }} />
              </Pressable>
            );
          })}
        </View>
      )}
    </Slab>
  );
}

/** One thing that can be eaten: from the food table, or one of your own. */
type Item = { key: string; source: 'builtin' | 'custom'; food: Food | null; name: string; serving: string; portion: number; kcal: number; protein: number; carbs: number; fat: number; fiber: number };
const fromTable = (f: Food): Item => ({ key: f.key, source: 'builtin', food: f, name: f.name, serving: f.serving, portion: f.portion || 1, kcal: f.kcal, protein: f.protein, carbs: f.carbs, fat: f.fat, fiber: f.fiber });

/** Add food to one meal: search or tap a food you eat often, set how much, add. Stays open for the next one. */
export function AddFoodScreen() {
  const t = useTheme();
  const navigation = useNavigation<any>();
  const { day, meal } = useRoute().params as { day: string; meal: Meal };
  const today = localToday();
  const { uid, data } = useLoad('food-often', async id => {
    const [month, own] = await Promise.all([loadRange(id, addDays(today, -28), today), supabase.from('custom_foods').select('*').eq('user_id', id).order('created_at', { ascending: false })]);
    const counts = new Map<string, number>();
    month.forEach(e => e.source === 'builtin' && e.food_key && counts.set(e.food_key, (counts.get(e.food_key) ?? 0) + 1));
    return {
      often: [...counts].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k]) => k),
      own: (must(own) ?? []).map((r): Item => ({ key: r.id, source: 'custom', food: guessFood(r.name), name: r.name, serving: r.serving_label, portion: 1, kcal: Number(r.kcal), protein: Number(r.protein_g), carbs: Number(r.carbs_g), fat: Number(r.fat_g), fiber: Number(r.fiber_g ?? 0) })),
    };
  });
  const [query, setQuery] = useState('');
  const [picked, setPicked] = useState<Item | null>(null);
  const [servings, setServings] = useState(1);
  const [own, setOwn] = useState<{ kcal: string; protein: string } | null>(null);
  const [note, setNote] = useState<Note>(null);
  const [busy, setBusy] = useState(false);
  const q = query.trim().toLowerCase();
  const often = (data?.often ?? []).flatMap(k => FOOD_BY_KEY.get(k) ?? []);
  const mine = (data?.own ?? []).filter(i => i.name.toLowerCase().includes(q));
  const list = q ? [...mine, ...searchFoods(query, undefined, 14).map(fromTable)] : [...often.map(fromTable), ...mine];

  async function insert(row: { source: 'builtin' | 'custom'; food_key: string | null; name: string; serving_label: string; servings: number; kcal: number; protein_g: number; carbs_g: number; fat_g: number; fiber_g: number }) {
    setBusy(true);
    const { error } = await supabase.from('food_logs').insert({ user_id: uid, day, meal, ...row });
    setBusy(false);
    if (error) return setNote({ text: `Not saved. ${OFFLINE}` });
    setNote({ ok: true, text: `Added ${row.name}, ${fmt(row.kcal)} kcal.` });
    setPicked(null);
    setOwn(null);
    setQuery('');
  }
  const add = (i: Item) => {
    const n = (v: number) => Math.round(v * servings * 10) / 10;
    insert({ source: i.source, food_key: i.key, name: i.name, serving_label: i.serving, servings, kcal: n(i.kcal), protein_g: n(i.protein), carbs_g: n(i.carbs), fat_g: n(i.fat), fiber_g: n(i.fiber) });
  };
  function addOwn() {
    const kcal = Number(own?.kcal.replace(',', '.'));
    const protein = Number(own?.protein.replace(',', '.') || 0);
    if (!own?.kcal || !(kcal >= 0 && kcal <= 5000)) return setNote({ text: 'Calories must be 0 to 5,000.' });
    if (!(protein >= 0 && protein <= 500)) return setNote({ text: 'Protein must be 0 to 500 g.' });
    insert({ source: 'custom', food_key: null, name: query.trim().slice(0, 80), serving_label: '1 serving', servings: 1, kcal, protein_g: protein, carbs_g: 0, fat_g: 0, fiber_g: 0 });
  }
  const step = picked ? servingStep(picked.serving) : 1;

  return (
    <Screen>
      <Field label="Search food" value={query} onChangeText={v => { setQuery(v); setPicked(null); setNote(null); }} placeholder="Dal, roti, eggs" autoCorrect={false} />
      <Notice note={note} />
      {picked ? (
        <Slab gap={16}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <FoodDisc food={picked.food} size={44} />
            <View style={{ flex: 1 }}><Txt style={{ fontFamily: t.bold, fontSize: 17 }}>{picked.name}</Txt></View>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <IconBtn label="Less" onPress={() => setServings(n => Math.max(step, n - step))}><Minus size={22} color={t.text} /></IconBtn>
            <View accessibilityLiveRegion="polite" style={{ alignItems: 'center', flexShrink: 1 }}>
              <Num size={30}>{formatQty(servings, picked.serving)}</Num>
              <Muted>{`${fmt(picked.kcal * servings)} kcal, ${fmt(picked.protein * servings)} g protein`}</Muted>
            </View>
            <IconBtn label="More" onPress={() => setServings(n => Math.min(20, n + step))}><Plus size={22} color={t.text} /></IconBtn>
          </View>
          <Btn label={`Add to ${mealLabel(meal).toLowerCase()}`} busy={busy} onPress={() => add(picked)} />
        </Slab>
      ) : (
        <View>
          {!q && list.length ? <Muted>You eat these often</Muted> : null}
          {list.map(i => (
            <Pressable key={`${i.source}-${i.key}`} accessibilityRole="button" onPress={() => { setPicked(i); setServings(i.portion); setOwn(null); setNote(null); }} android_ripple={{ color: t.soft }} style={{ minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: 12, borderBottomWidth: 1, borderColor: t.line }}>
              <FoodDisc food={i.food} />
              <View style={{ flex: 1 }}><Txt>{i.name}</Txt></View>
              <Muted>{`${fmt(i.kcal)} / ${i.serving}`}</Muted>
            </Pressable>
          ))}
        </View>
      )}
      {q && !picked ? (
        own ? (
          <Slab gap={14}>
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <View style={{ flex: 1 }}><Field label="Calories" value={own.kcal} onChangeText={kcal => setOwn({ ...own, kcal })} keyboardType="decimal-pad" /></View>
              <View style={{ flex: 1 }}><Field label="Protein, g" value={own.protein} onChangeText={protein => setOwn({ ...own, protein })} keyboardType="decimal-pad" /></View>
            </View>
            <Btn label={`Add ${query.trim()}`} onPress={addOwn} busy={busy} />
          </Slab>
        ) : (
          <Btn kind="outline" label="Not listed? Enter calories" onPress={() => setOwn({ kcal: '', protein: '' })} />
        )
      ) : null}
      <Btn kind="outline" label="Done" onPress={() => navigation.goBack()} />
    </Screen>
  );
}
