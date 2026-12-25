import React, { useRef, useState } from 'react';
import { AccessibilityInfo, ActivityIndicator, Pressable, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ALL_MEALS, FOOD_BY_KEY, MEALS, formatQty, guessFood, mealLabel, searchFoods, servingStep, type Food, type FoodGroup, type Meal } from '../../../src/lib/fit-foods';
import { targets } from '../../../src/lib/fit-nutrition';
import { addDays, weekStart } from '../../../src/lib/fit-stats';
import { fmt, fmtDateShort } from '../../../src/lib/format';
import { MonthPicker } from '../calendar';
import { OFFLINE, localToday, must, tellSaved, useLoad, useSaved } from '../data';
import { MAX_BACK, loadBurn, loadFitProfile, loadWeights } from '../fit-data';
import { Big, Slab, Stamp } from '../fit-kit';
import { FuelPlate, MacroSheet, fuelLabel } from '../fuel-plate';
import { Apple, CakeSlice, Check, CalendarDays, ChevronLeft, ChevronRight, Cookie, Copy, Drumstick, Dumbbell, Egg, GlassWater, Milk, Minus, Moon, Nut, Plus, Salad, Soup, Sun, Sunrise, UtensilsCrossed, Wheat, X } from '../icons';
import { supabase } from '../supabase';
import { MACRO, PLATE_BODY, STEEL, useTheme } from '../theme';
import { Btn, Pair, Cols, Field, IconBtn, More, Muted, Notice, Num, Rule, Screen, Sheet, Txt, type Note, useClose, useLayout, NotLoaded } from '../ui';
import { uuid } from '../uuid';
import { Offline } from './fit-home';
import { Empty } from '../visual';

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
    // The shown week with the day before it, for "same as yesterday".
    const [week, profile, w] = await Promise.all([loadRange(id, addDays(mon, -1), addDays(mon, 6)), loadFitProfile(id), loadWeights(id)]);
    return { mon, week, goal: profile && w.logs[0] ? targets(profile, w.logs[0].kg, today, await loadBurn(id, w.logs)) : null };
  });
  useSaved(reload);
  const [note, setNote] = useState<Note>(null);
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState<'macros' | Meal | null>(null);
  // A new week shows its days at once; its numbers follow.
  const ready = data?.mon === mon;
  const week = ready ? data.week : [];
  const rows = week.filter(r => r.day === day);
  const goal = data?.goal ?? null;
  const totals = rows.reduce((a, r) => ({ kcal: a.kcal + r.kcal, protein: a.protein + r.protein, carbs: a.carbs + r.carbs, fiber: a.fiber + r.fiber }), { kcal: 0, protein: 0, carbs: 0, fiber: 0 });

  async function run(work: PromiseLike<{ error: unknown }>, done: string) {
    setBusy(true);
    const { error } = await work;
    setNote(error ? { text: `Not saved. ${OFFLINE}` } : { ok: true, text: done });
    await reload();
    setBusy(false);
  }
  /** Ids of a copy that is still to be confirmed: trying again after a lost answer can't add it twice. */
  const copying = useRef<Record<string, string>>({});
  const before = day === today ? 'yesterday' : fmtDateShort(addDays(day, -1));
  const copy = (meal: Meal) => {
    const from = week.filter(r => r.day === addDays(day, -1) && r.meal === meal);
    const id = (r: Row) => (copying.current[`${day} ${r.id}`] ??= uuid());
    run(supabase.from('food_logs').upsert(from.map(r => ({ id: id(r), user_id: uid, day, meal, source: r.source, food_key: r.food_key, name: r.name, serving_label: r.serving_label, servings: r.servings, kcal: r.kcal, protein_g: r.protein, carbs_g: r.carbs, fat_g: r.fat, fiber_g: r.fiber })), { onConflict: 'id' }).then(r => { if (!r.error) copying.current = {}; return r; }), `Copied ${mealLabel(meal).toLowerCase()} from ${before}.`);
  };
  const portion = (r: Row, servings: number) => {
    const n = (v: number) => Math.round((v / r.servings) * servings * 10) / 10;
    return run(supabase.from('food_logs').update({ servings, kcal: n(r.kcal), protein_g: n(r.protein), carbs_g: n(r.carbs), fat_g: n(r.fat), fiber_g: n(r.fiber) }).eq('id', r.id), `${r.name}: ${formatQty(servings, r.serving_label)}.`);
  };
  const add = (meal: Meal) => {
    setOpen(null);
    setNote(null);
    navigation.navigate('AddFood', { day, meal });
  };
  const inMeal = open && open !== 'macros' ? rows.filter(r => r.meal === open) : [];

  // Beside the plate when there is room, so the page needs no scroll.
  const { short, tall, wide } = useLayout();
  const side = short || wide;
  const strip = <WeekStrip mon={mon} day={day} today={today} kcal={d => (ready ? week.reduce((n, r) => n + (r.day === d ? r.kcal : 0), 0) : null)} target={goal?.kcal ?? null} onPick={d => { setDay(d); setNote(null); }} />;
  return (
    <Screen onRefresh={reload}>
      {ready || !stale ? <Offline stale={stale} /> : null}
      {side && (ready || !stale) ? null : strip}
      {!ready && stale ? <NotLoaded onRetry={reload} /> : null}
      {!ready && stale ? null : <Cols stack={tall}>
        <Slab gap={12}>
          <Pressable accessibilityRole="button" disabled={!ready} accessibilityLabel={ready ? `${fuelLabel(totals, goal)}. Show all macros` : 'Loading'} onPress={() => setOpen('macros')}>
            <FuelPlate key={day} totals={totals} targets={goal} loading={!ready} />
            <View style={{ position: 'absolute', top: 0, right: 0 }}><More /></View>
          </Pressable>
          {ready && !goal ? <Btn kind="outline" label="Set up targets" onPress={() => navigation.navigate('Me')} /> : null}
        </Slab>
        <>
        {side ? strip : null}
        <Slab label="Meals" gap={0}>
          {!open && note ? <View style={{ paddingBottom: 12 }}><Notice note={note} /></View> : null}
          {!ready && !stale ? <ActivityIndicator color={t.accent} style={{ paddingBottom: 12 }} /> : null}
          {(rows.some(r => r.meal === 'custom') ? ALL_MEALS : MEALS).map((meal, i) => {
            const items = rows.filter(r => r.meal === meal);
            const some = items.length > 0;
            const Icon = MEAL_ICON[meal];
            const name = mealLabel(meal);
            const sum = fmt(items.reduce((n, r) => n + r.kcal, 0));
            const count = `${items.length} ${items.length === 1 ? 'food' : 'foods'}`;
            const again = ready && !some && week.some(r => r.day === addDays(day, -1) && r.meal === meal);
            return (
              <View key={meal} style={{ minHeight: short ? 54 : side ? 92 : tall ? 76 : 60, flexDirection: 'row', alignItems: 'center', borderTopWidth: i ? 1 : 0, borderColor: t.line, marginVertical: i ? 0 : -4 }}>
                <Pressable accessibilityRole="button" accessibilityLabel={some ? `${name}: ${sum} kcal, ${count}. Show them` : `${name}: nothing yet. Add food`} onPress={() => { if (!some) return add(meal); setNote(null); setOpen(meal); }} style={{ flex: 1, minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <Dish foods={items.map(foodOf)} Icon={Icon} size={short ? 44 : side ? 72 : tall ? 60 : 48} />
                  <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                      <Stamp size={22} color={some ? t.text : t.muted} lines={1}>{name}</Stamp>
                      {some ? <More /> : null}
                    </View>
                    {some ? <Muted lines={1} style={{ fontSize: 13, lineHeight: 17 }}>{count}</Muted> : null}
                  </View>
                  {some ? <Big size={24}>{sum}</Big> : null}
                </Pressable>
                {again ? (
                  <Pressable accessibilityRole="button" accessibilityLabel={`Copy ${name.toLowerCase()} from ${before}`} disabled={busy} onPress={() => copy(meal)} style={{ minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10 }}>
                    <Copy size={14} color={t.muted} />
                    <Muted lines={1}>{day === today ? 'Yesterday' : before}</Muted>
                  </Pressable>
                ) : null}
                <View style={{ marginRight: -12 }}><IconBtn label={`Add food to ${name}`} onPress={() => add(meal)}><Plus size={22} color={t.text} /></IconBtn></View>
              </View>
            );
          })}
        </Slab>
        </>
      </Cols>}
      {open === 'macros' ? <MacroSheet totals={totals} targets={goal} onClose={() => setOpen(null)} /> : null}
      {open && open !== 'macros' ? (
        <Sheet title={mealLabel(open)} onClose={() => { setOpen(null); setNote(null); }}>
          <Notice note={note} />
          {inMeal.length ? (
            <>
            <View accessible accessibilityLabel={`${fmt(inMeal.reduce((n, r) => n + r.kcal, 0))} kcal, ${fmt(inMeal.reduce((n, r) => n + r.protein, 0))} g protein`} style={{ flexDirection: 'row', alignItems: 'center', gap: 20 }}>
              <Dish foods={inMeal.map(foodOf)} Icon={MEAL_ICON[open]} size={128} />
              <View style={{ flex: 1 }}>
                <Big size={56} unit="kcal">{fmt(inMeal.reduce((n, r) => n + r.kcal, 0))}</Big>
                <Big size={24} color={MACRO.protein} unit="g protein">{fmt(inMeal.reduce((n, r) => n + r.protein, 0))}</Big>
              </View>
            </View>
            <View>{inMeal.map((r, i) => <FoodRow key={`${r.id}-${r.servings}`} row={r} first={!i} busy={busy} onPortion={n => portion(r, n)} onRemove={() => run(supabase.from('food_logs').delete().eq('id', r.id), `Removed ${r.name}.`)} />)}</View>
            </>
          ) : <Muted>Nothing here yet.</Muted>}
          <Btn kind="outline" label="Add food" onPress={() => add(open)} />
        </Sheet>
      ) : null}
    </Screen>
  );
}

/** The most calories one entry can hold, the same as the database. */
const MAX_KCAL = 20_000;
/** Less and more of a serving. Steps past the ends are ignored; `kcal` is per serving. */
function Portion({ servings, serving, kcal, onChange }: { servings: number; serving: string; kcal: number; onChange: (n: number) => void }) {
  const t = useTheme();
  const step = servingStep(serving);
  const to = (n: number) => n >= 0.25 && (n < servings || (n <= 20 && n * kcal <= MAX_KCAL)) && onChange(n);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
      <IconBtn label="Less" onPress={() => to(servings - step)}><Minus size={22} color={t.text} /></IconBtn>
      <View accessibilityLiveRegion="polite" style={{ flexShrink: 1 }}><Num size={26}>{formatQty(servings, serving)}</Num></View>
      <IconBtn label="More" onPress={() => to(servings + step)}><Plus size={22} color={t.text} /></IconBtn>
    </View>
  );
}

const foodOf = (r: Row) => (r.food_key ? FOOD_BY_KEY.get(r.food_key) : null) ?? guessFood(r.name);
/** Where the foods sit on the dish, as shares of its size: [x, y, size] each. */
const SPOTS: [number, number, number][][] = [[], [[0.5, 0.5, 0.5]], [[0.32, 0.5, 0.32], [0.68, 0.5, 0.32]], [[0.33, 0.37, 0.32], [0.67, 0.37, 0.32], [0.5, 0.67, 0.32]], [[0.35, 0.35, 0.29], [0.65, 0.35, 0.29], [0.35, 0.65, 0.29], [0.65, 0.65, 0.29]]];
/** A meal as a dinner plate with its foods on it, up to four; the fourth says how many more there are. Nothing eaten: an empty dish. */
function Dish({ foods, Icon, size }: { foods: (Food | null)[]; Icon: IconType; size: number }) {
  const t = useTheme();
  const some = foods.length > 0;
  const spots = SPOTS[Math.min(4, foods.length)];
  const extra = foods.length > 4 ? foods.length - 3 : 0;
  return (
    <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden style={{ width: size, height: size }}>
      <Svg width={size} height={size} viewBox="0 0 60 60" style={{ position: 'absolute' }}>
        <Circle cx={30} cy={30} r={28.5} fill={some ? PLATE_BODY : 'none'} stroke={some ? t.text : STEEL} strokeWidth={some ? 2 : 1.5} strokeDasharray={some ? undefined : '4 4'} />
        {some ? <Circle cx={30} cy={30} r={24.5} fill="none" stroke={STEEL} strokeOpacity={0.5} strokeWidth={1} /> : null}
      </Svg>
      {some ? spots.map(([x, y, s], i) => (
        <View key={i} style={{ position: 'absolute', left: (x - s / 2) * size, top: (y - s / 2) * size }}>
          {extra && i === 3 ? <View style={{ width: s * size, height: s * size, alignItems: 'center', justifyContent: 'center' }}><Text allowFontScaling={false} style={{ color: t.text, fontFamily: t.num, fontSize: s * size * 0.75, includeFontPadding: false }}>{`+${extra}`}</Text></View> : <FoodDisc food={foods[i]} size={s * size} />}
        </View>
      )) : <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><Icon size={size * 0.36} color={t.muted} /></View>}
    </View>
  );
}

/** One food inside a meal's window. A tap opens its portion and Remove. */
function FoodRow({ row: r, first, busy, onPortion, onRemove }: { row: Row; first: boolean; busy: boolean; onPortion: (n: number) => void; onRemove: () => void }) {
  const t = useTheme();
  const [open, setOpen] = useState(false);
  const [servings, setServings] = useState(r.servings);
  const by = servings / r.servings;
  const qty = `${formatQty(servings, r.serving_label)}, ${fmt(r.protein * by)} g protein`;
  return (
    <View style={{ borderTopWidth: first ? 0 : 1, borderColor: t.line }}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} accessibilityLabel={`${r.name}, ${qty}, ${fmt(r.kcal * by)} kcal. Change or remove`} onPress={() => { setOpen(!open); setServings(r.servings); }} style={{ minHeight: 60, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <FoodDisc food={foodOf(r)} />
        <View style={{ flex: 1 }}>
          <Txt lines={2}>{r.name}</Txt>
          <Muted style={{ fontSize: 13, lineHeight: 18 }}>{qty}</Muted>
        </View>
        <Big size={22}>{fmt(r.kcal * by)}</Big>
      </Pressable>
      {open ? (
        <View style={{ gap: 12, paddingBottom: 14 }}>
          <Portion servings={servings} serving={r.serving_label} kcal={r.kcal / r.servings} onChange={setServings} />
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <View style={{ flex: 1 }}><Btn kind="outline" label="Remove" accessibilityLabel={`Remove ${r.name}`} disabled={busy} onPress={onRemove} /></View>
            <View style={{ flex: 1 }}><Btn label="Save" disabled={busy || by === 1} onPress={() => onPortion(servings)} /></View>
          </View>
        </View>
      ) : null}
    </View>
  );
}

const R = 17;
const RING = 2 * Math.PI * R;
/** The day as the page's title (a tap opens the calendar), over Mon to Sun as calorie rings filling toward the target. The picked day is the chalk disc, today's letter is lit. */
function WeekStrip({ mon, day, today, kcal, target, onPick }: { mon: string; day: string; today: string; kcal: (d: string) => /** Null until it is loaded. */ number | null; target: number | null; onPick: (d: string) => void }) {
  const t = useTheme();
  const [open, setOpen] = useState(false);
  const min = addDays(today, -MAX_BACK);
  const days = Array.from({ length: 7 }, (_, i) => addDays(mon, i));
  const max = target ?? Math.max(1, ...days.map(d => kcal(d) ?? 0));
  const back = addDays(day, -7) >= min;
  const on = mon < weekStart(today);
  const next = addDays(day, 7) > today ? today : addDays(day, 7);
  const arrow = (ok: boolean, label: string, to: string, Icon: IconType) => <View style={{ opacity: ok ? 1 : 0.3 }}><IconBtn label={label} onPress={() => ok && onPick(to)}><Icon size={22} color={t.text} /></IconBtn></View>;
  return (
    <View accessibilityLabel="Pick a day" style={{ gap: 4, marginTop: -8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginRight: -12 }}>
        <Pressable accessibilityRole="button" accessibilityLabel={`${day === today ? 'Today' : fmtDateShort(day)}. Pick another day`} onPress={() => setOpen(true)} style={{ minHeight: 48, flexShrink: 1, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Stamp size={36} lines={1}>{day === today ? 'Today' : fmtDateShort(day)}</Stamp>
          <CalendarDays size={20} color={t.muted} />
        </Pressable>
        <View style={{ flex: 1 }} />
        {day === today ? null : (
          <Pressable accessibilityRole="button" accessibilityLabel="Back to today" onPress={() => onPick(today)} style={{ minHeight: 48, justifyContent: 'center', paddingHorizontal: 10 }}>
            <Text maxFontSizeMultiplier={1.2} style={{ color: t.text, fontFamily: t.bold, fontSize: 14 }}>Today</Text>
          </Pressable>
        )}
        {arrow(back, 'Previous week', addDays(day, -7), ChevronLeft)}
        {arrow(on, 'Next week', next, ChevronRight)}
      </View>
      <View style={{ flexDirection: 'row', marginHorizontal: -4 }}>
        {days.map((d, i) => {
          const picked = d === day;
          const off = d > today || d < min;
          const loaded = kcal(d);
          const eaten = loaded ?? 0;
          const r = R + (picked ? 3 : 0);
          const over = target !== null && eaten > target * 1.1;
          return (
            <Pressable key={d} accessibilityRole="button" accessibilityState={{ selected: picked, disabled: off }} accessibilityLabel={`${d === today ? 'Today' : fmtDateShort(d)}${loaded === null ? '' : `: ${fmt(eaten)} kcal${target ? ` of ${fmt(target)}` : ''}`}`} disabled={off} onPress={() => onPick(d)} style={{ flex: 1, alignItems: 'center', gap: 3, opacity: off ? 0.35 : 1 }}>
              <Text maxFontSizeMultiplier={1.2} style={{ color: d === today ? t.text : t.muted, fontFamily: t.bold, fontSize: 12 }}>{'MTWTFSS'[i]}</Text>
              <View style={{ width: 42, height: 42, alignItems: 'center', justifyContent: 'center' }}>
                <Svg width={42} height={42} viewBox="0 0 44 44" style={{ position: 'absolute' }}>
                  <Circle cx={22} cy={22} r={R} fill={picked ? t.accent : 'none'} stroke={t.track} strokeWidth={4} />
                  {eaten > 0 ? <Circle cx={22} cy={22} r={r} fill="none" stroke={t.accent} strokeWidth={picked ? 2 : 4} strokeLinecap={over ? 'butt' : 'round'} strokeDasharray={over ? '3 2.4' : `${2 * Math.PI * r * Math.min(1, eaten / max)} ${RING * 2}`} transform="rotate(-90 22 22)" /> : null}
                </Svg>
                <Text allowFontScaling={false} style={{ color: picked ? t.accentInk : t.text, fontFamily: t.num, fontSize: 16, includeFontPadding: false }}>{Number(d.slice(8))}</Text>
              </View>
            </Pressable>
          );
        })}
      </View>
      {open ? <Sheet title="Pick a day" onClose={() => setOpen(false)}><MonthPicker value={day} min={min} max={today} onPick={d => { onPick(d); setOpen(false); }} /></Sheet> : null}
    </View>
  );
}

/** One thing that can be eaten: a food eaten lately, from the food table, or one of your own. Numbers are per serving. */
type Item = { key: string; foodKey: string | null; source: string; food: Food | null; name: string; serving: string; portion: number; kcal: number; protein: number; carbs: number; fat: number; fiber: number };
const fromTable = (f: Food, portion = f.portion || 1): Item => ({ key: f.key, foodKey: f.key, source: 'builtin', food: f, name: f.name, serving: f.serving, portion, kcal: f.kcal, protein: f.protein, carbs: f.carbs, fat: f.fat, fiber: f.fiber });
/** A food logged before, with the portion it was last eaten in. */
function fromLog(r: Row): Item {
  const f = r.source === 'builtin' && r.food_key ? FOOD_BY_KEY.get(r.food_key) : undefined;
  if (f) return fromTable(f, r.servings);
  return { key: r.food_key ?? r.name, foodKey: r.food_key, source: r.source, food: guessFood(r.name), name: r.name, serving: r.serving_label, portion: r.servings, kcal: r.kcal / r.servings, protein: r.protein / r.servings, carbs: r.carbs / r.servings, fat: r.fat / r.servings, fiber: r.fiber / r.servings };
}

/** Add food to one meal: the plus adds the usual portion at once, a tap on the name opens the portion first. Stays open for the next one. */
export function AddFoodScreen() {
  const t = useTheme();
  const close = useClose();
  const insets = useSafeAreaInsets();
  const { day, meal } = useRoute().params as { day: string; meal: Meal };
  const today = localToday();
  const { uid, data, stale, reload } = useLoad('food-recent', async id => {
    const [month, own] = await Promise.all([loadRange(id, addDays(today, -28), today), supabase.from('custom_foods').select('*').eq('user_id', id).order('created_at', { ascending: false })]);
    const seen = new Map<string, { n: number; last: Row }>();
    month.forEach(r => { const k = r.food_key ?? r.name; seen.set(k, { n: (seen.get(k)?.n ?? 0) + 1, last: r }); });
    return {
      often: [...seen.values()].sort((a, b) => b.n - a.n).slice(0, 8).map(v => v.last),
      own: (must(own) ?? []).map((r): Item => ({ key: r.id, foodKey: r.id, source: 'custom', food: guessFood(r.name), name: r.name, serving: r.serving_label, portion: 1, kcal: Number(r.kcal), protein: Number(r.protein_g), carbs: Number(r.carbs_g), fat: Number(r.fat_g), fiber: Number(r.fiber_g ?? 0) })),
    };
  });
  const [query, setQuery] = useState('');
  const [picked, setPicked] = useState<Item | null>(null);
  const [servings, setServings] = useState(1);
  const [own, setOwn] = useState<{ name: string; kcal: string; protein: string } | null>(null);
  const [note, setNote] = useState<Note>(null);
  const [busy, setBusy] = useState<string[]>([]);
  /** Food key to the rows added here, so a tick can take them back. */
  const [added, setAdded] = useState<Record<string, string[]>>({});
  const total = Object.values(added).flat().length;
  const q = query.trim().toLowerCase();
  const often = (data?.often ?? []).map(fromLog);
  const mine = (data?.own ?? []).filter(i => !often.some(o => o.key === i.key));
  const has = (i: Item) => i.name.toLowerCase().includes(q);
  const found = q ? searchFoods(query, undefined, 14) : [];
  // Searching: what you ate before comes first, with its usual portion, then the food table.
  const list = q ? [...often.filter(has), ...mine.filter(has), ...found.filter(f => !often.some(o => o.key === f.key && has(o))).map(f => fromTable(f))] : [...often, ...mine];

  /** The id each food is being added with, kept until the server answers, so adding again after a lost answer can't add it twice. */
  const ids = useRef<Record<string, string>>({});
  async function work<T>(key: string, job: PromiseLike<{ data: T | null; error: unknown }>, done: (d: T | null) => void) {
    setBusy(b => [...b, key]);
    setNote(null);
    const res = await job;
    setBusy(b => b.filter(k => k !== key));
    if (res.error) return setNote({ text: `Not saved. ${OFFLINE}` });
    done(res.data);
    tellSaved();
  }
  const insert = (key: string, row: { source: string; food_key: string | null; name: string; serving_label: string; servings: number; kcal: number; protein_g: number; carbs_g: number; fat_g: number; fiber_g: number }, typed = false) =>
    work<{ id: string }>(key, supabase.from('food_logs').upsert({ id: (ids.current[key] ??= uuid()), user_id: uid, day, meal, ...row }, { onConflict: 'id' }).select('id').single(), saved => {
      delete ids.current[key];
      setAdded(a => ({ ...a, [key]: [...(a[key] ?? []), ...(saved ? [saved.id] : [])] }));
      AccessibilityInfo.announceForAccessibility(`Added ${row.name}, ${fmt(row.kcal)} kcal.`);
      // Only the window that sent this save: another one may be open by now, with something typed in it.
      if (typed) setOwn(null);
      else setPicked(p => (p?.key === key ? null : p));
    });
  const add = (i: Item, count: number) => {
    const n = (v: number) => Math.round(v * count * 10) / 10;
    insert(i.key, { source: i.source, food_key: i.foodKey, name: i.name, serving_label: i.serving, servings: count, kcal: n(i.kcal), protein_g: n(i.protein), carbs_g: n(i.carbs), fat_g: n(i.fat), fiber_g: n(i.fiber) });
  };
  const undo = (i: Item) => work(i.key, supabase.from('food_logs').delete().in('id', added[i.key]), () => {
    setAdded(({ [i.key]: _, ...rest }) => rest);
    AccessibilityInfo.announceForAccessibility(`Removed ${i.name}.`);
  });
  function addOwn() {
    if (!own) return;
    const name = own.name.trim().slice(0, 80);
    // "1,200" is twelve hundred; "72,5" is a decimal.
    const typed = (v: string) => Number((/^\d{1,3}(,\d{3})+(\.\d*)?$/.test(v.trim()) ? v.replace(/,/g, '') : v.replace(',', '.')).trim() || NaN);
    const kcal = typed(own.kcal);
    const protein = own.protein.trim() ? typed(own.protein) : 0;
    if (!name) return setNote({ text: 'Give the food a name.' });
    if (!(kcal >= 0 && kcal <= 5000)) return setNote({ text: 'Calories must be 0 to 5,000.' });
    if (!(protein >= 0 && protein <= 500)) return setNote({ text: 'Protein must be 0 to 500 g.' });
    insert(name, { source: 'custom', food_key: null, name, serving_label: '1 serving', servings: 1, kcal, protein_g: protein, carbs_g: 0, fat_g: 0, fiber_g: 0 }, true);
  }
  const sheet = picked ?? own;
  const where = `${mealLabel(meal)}${day === today ? '' : `, ${fmtDateShort(day)}`}`;

  const enter = <Btn kind="outline" label={total ? 'Enter calories' : 'Not listed? Enter calories'} onPress={() => { setOwn({ name: query.trim(), kcal: '', protein: '' }); setNote(null); }} />;
  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <Screen max={720} gap={12}>
        <View>
          <Field label={where} accessibilityLabel={`Search food for ${where}`} value={query} onChangeText={v => { setQuery(v); setNote(null); }} placeholder="Search: dal, roti, eggs" autoCorrect={false} style={{ paddingRight: 52 }} />
          {query ? <View style={{ position: 'absolute', right: 2, bottom: 2 }}><IconBtn label="Clear search" onPress={() => setQuery('')}><X size={18} color={t.muted} /></IconBtn></View> : null}
        </View>
        <View>
          {!data && !q && stale ? <View style={{ gap: 12 }}><NotLoaded onRetry={reload} /></View> : null}
          {data && !q && !list.length ? <Empty Icon={Apple} title="Your usual foods" say="Foods you eat often will show here." /> : null}
          {list.map(i => {
            const on = Boolean(added[i.key]?.length);
            const saving = busy.includes(i.key);
            const sub = `${formatQty(i.portion, i.serving)}, ${fmt(i.kcal * i.portion)} kcal`;
            return (
              <View key={`${i.source}-${i.key}`} style={{ flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderColor: t.line }}>
                <Pressable accessibilityRole="button" accessibilityLabel={`${i.name}, ${sub}. Choose how much`} onPress={() => { setPicked(i); setServings(i.portion); setNote(null); }} style={{ flex: 1, minHeight: 60, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <FoodDisc food={i.food} />
                  <View style={{ flex: 1 }}>
                    <Txt lines={2}>{i.name}</Txt>
                    <Muted lines={1} style={{ fontSize: 13, lineHeight: 18 }}>{sub}</Muted>
                  </View>
                </Pressable>
                <Pressable accessibilityRole="button" accessibilityState={{ busy: saving }} disabled={saving} accessibilityLabel={on ? `${i.name} added. Take it back` : `Add ${i.name}, ${sub}`} onPress={() => (on ? undo(i) : add(i, i.portion))} style={{ width: 56, height: 56, alignItems: 'center', justifyContent: 'center', marginRight: -8 }}>
                  <View style={{ width: 36, height: 36, borderRadius: 18, borderWidth: 1, alignItems: 'center', justifyContent: 'center', borderColor: on ? t.accent : t.line, backgroundColor: on ? t.accent : 'transparent' }}>
                    {saving ? <ActivityIndicator size="small" color={on ? t.accentInk : t.accent} /> : on ? <Check size={18} color={t.accentInk} /> : <Plus size={18} color={t.text} />}
                  </View>
                </Pressable>
              </View>
            );
          })}
        </View>
        {total ? null : enter}
      </Screen>
      {/* Outside the scroll, so a failed add far down the list is still seen. */}
      {!sheet && note ? <View style={{ paddingHorizontal: 16, paddingVertical: 12, paddingBottom: total ? 12 : 12 + insets.bottom }}><Notice note={note} /></View> : null}
      {total ? (
        <View style={{ borderTopWidth: 1, borderColor: t.line, padding: 12, paddingLeft: 16 + insets.left, paddingRight: 16 + insets.right, paddingBottom: 12 + insets.bottom }}>
          <Pair>
            {enter}
            <Btn label={`Done, ${total} added`} onPress={close} />
          </Pair>
        </View>
      ) : null}
      {picked ? (
        <Sheet title={picked.name} onClose={() => { setPicked(null); setNote(null); }}>
          <Notice note={note} />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <FoodDisc food={picked.food} size={56} />
            <View style={{ flex: 1 }}><Big size={44} unit="kcal">{fmt(picked.kcal * servings)}</Big></View>
          </View>
          <Portion servings={servings} serving={picked.serving} kcal={picked.kcal} onChange={setServings} />
          <Rule />
          <View style={{ flexDirection: 'row', gap: 12 }}>
            {(['protein', 'carbs', 'fiber'] as const).map(k => (
              <View key={k} accessible accessibilityLabel={`${k}: ${fmt(picked[k] * servings)} g`} style={{ flex: 1, gap: 2 }}>
                <Muted lines={1} style={{ fontSize: 13, color: MACRO[k], textTransform: 'capitalize' }}>{k}</Muted>
                <Big size={24} unit="g">{fmt(picked[k] * servings)}</Big>
              </View>
            ))}
          </View>
          <Btn label={`Add to ${mealLabel(meal).toLowerCase()}`} busy={busy.includes(picked.key)} onPress={() => add(picked, servings)} />
        </Sheet>
      ) : null}
      {own ? (
        <Sheet title="Your own food" onClose={() => { setOwn(null); setNote(null); }}>
          <Notice note={note} />
          <Field label="Name" value={own.name} onChangeText={name => setOwn({ ...own, name })} maxLength={80} />
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <View style={{ flex: 1 }}><Field label="Calories" value={own.kcal} onChangeText={kcal => setOwn({ ...own, kcal })} keyboardType="decimal-pad" /></View>
            <View style={{ flex: 1 }}><Field label="Protein, g" value={own.protein} onChangeText={protein => setOwn({ ...own, protein })} keyboardType="decimal-pad" /></View>
          </View>
          <Btn label={`Add to ${mealLabel(meal).toLowerCase()}`} onPress={addOwn} busy={busy.length > 0} />
        </Sheet>
      ) : null}
    </View>
  );
}
