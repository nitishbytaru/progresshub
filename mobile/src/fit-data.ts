import { useCallback, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';
import type { CustomExerciseRow } from '../../src/lib/fit-exercises';
import { adaptiveTdee, type FitProfile } from '../../src/lib/fit-nutrition';
import { buildSheet, dayRows, type DayInput, type DaySheet, type WorkoutSet } from '../../src/lib/fit-sheet';
import { addDays, type FitLog } from '../../src/lib/fit-stats';
import { isMuscle, isUnit, type Unit } from '../../src/lib/fit-units';
import { OFFLINE, localToday, must } from './data';
import { supabase } from './supabase';
import './uuid';

/** How far back a day can be logged or changed, as on the website. */
export const MAX_BACK = 365;

export type Weights = { logs: FitLog[]; gymBefore: number };
/** The last year of weigh-ins, newest first, and the gym days before it (so "Gym day N" counts every visit). */
export async function loadWeights(uid: string): Promise<Weights> {
  const since = addDays(localToday(), -MAX_BACK);
  const [recent, older] = await Promise.all([
    supabase.from('weight_logs').select('day, kg, gym, muscles, updated_at').eq('user_id', uid).gte('day', since).order('day', { ascending: false }),
    supabase.from('weight_logs').select('day', { count: 'exact', head: true }).eq('user_id', uid).eq('gym', true).lt('day', since),
  ]);
  must(older);
  return { logs: (must(recent) ?? []).map(r => ({ day: r.day, kg: Number(r.kg), gym: Boolean(r.gym), muscles: (r.muscles ?? []).filter(isMuscle), at: Date.parse(r.updated_at) || 0 })), gymBefore: older.count ?? 0 };
}

export async function loadFitProfile(uid: string): Promise<FitProfile | null> {
  const d = must(await supabase.from('fit_profiles').select('*').eq('user_id', uid).maybeSingle());
  return d && { ...d, height_cm: Number(d.height_cm), target_kg: d.target_kg === null ? null : Number(d.target_kg), weekly_rate_kg: Number(d.weekly_rate_kg) };
}

/** What you really burn a day, from four weeks of food and two months of weigh-ins; undefined until there is enough. Every target uses it. */
export async function loadBurn(uid: string, logs: FitLog[]): Promise<number | undefined> {
  const today = localToday();
  const perDay = new Map<string, number>();
  (must(await supabase.from('food_logs').select('day, kcal').eq('user_id', uid).gte('day', addDays(today, -28)).lte('day', today)) ?? []).forEach(r => perDay.set(r.day, (perDay.get(r.day) ?? 0) + Number(r.kcal)));
  return adaptiveTdee([...perDay].map(([day, kcal]) => ({ day, kcal })), logs.filter(l => l.day >= addDays(today, -60)))?.tdee;
}

const UNIT_KEY = 'fit-unit';
export const readUnit = async (): Promise<Unit> => {
  const v = await AsyncStorage.getItem(UNIT_KEY).catch(() => null);
  return isUnit(v) ? v : 'kg';
};
export const keepUnit = (u: Unit) => void AsyncStorage.setItem(UNIT_KEY, u).catch(() => undefined);
export function useUnit() {
  const [unit, setUnit] = useState<Unit>('kg');
  useFocusEffect(
    useCallback(() => {
      readUnit().then(setUnit);
    }, []),
  );
  return [unit, (u: Unit) => { setUnit(u); keepUnit(u); }] as const;
}

/** Reps in a set and seconds in a hold, the same for every exercise until you change them. */
export const AIMS = { reps: { key: 'fit-reps', start: 12, max: 100 }, hold: { key: 'fit-hold', start: 30, max: 3600 } };
export type Aim = keyof typeof AIMS;
export const readAim = async (a: Aim) => {
  const n = Number(await AsyncStorage.getItem(AIMS[a].key).catch(() => null));
  return Number.isInteger(n) && n >= 1 && n <= AIMS[a].max ? n : AIMS[a].start;
};
export const keepAim = (a: Aim, n: number) => void AsyncStorage.setItem(AIMS[a].key, String(n)).catch(() => undefined);

const COLUMNS = 'id, day, exercise_key, muscle, set_no, reps, weight_kg';
const toSets = (rows: any[] | null): WorkoutSet[] => (rows ?? []).filter(r => isMuscle(r.muscle)).map(r => ({ ...r, weight_kg: Number(r.weight_kg) }));

async function loadHistory(uid: string, from: string, to: string) {
  const PAGE = 1000;
  const rows: WorkoutSet[] = [];
  for (let at = 0; at < 10 * PAGE; at += PAGE) {
    const page = must(await supabase.from('workout_sets').select(COLUMNS).eq('user_id', uid).gte('day', from).lte('day', to).order('day', { ascending: false }).order('created_at').order('set_no').order('id').range(at, at + PAGE - 1)) ?? [];
    rows.push(...toSets(page));
    if (page.length < PAGE) break;
  }
  return rows;
}

const loadOwn = async (uid: string) => (must(await supabase.from('custom_exercises').select('id, name, muscle, bodyweight').eq('user_id', uid).order('created_at')) ?? []) as CustomExerciseRow[];

/** One day's sets, and what came before it. */
export async function loadSheet(uid: string, day: string): Promise<DaySheet> {
  const [sets, history, own] = await Promise.all([
    supabase.from('workout_sets').select(COLUMNS).eq('user_id', uid).eq('day', day).order('created_at').order('set_no').order('id'),
    loadHistory(uid, addDays(day, -MAX_BACK), addDays(day, -1)),
    loadOwn(uid),
  ]);
  const sheet = buildSheet(toSets(must(sets)), history, own);
  AsyncStorage.setItem(sheetKey(uid), JSON.stringify({ day, sheet })).catch(() => undefined);
  return sheet;
}

/** The set rows the server has for a day. */
export const loadSetIds = async (uid: string, day: string) => new Set((must(await supabase.from('workout_sets').select('id').eq('user_id', uid).eq('day', day)) ?? []).map(r => r.id as string));

const sheetKey = (uid: string) => `cache:${uid}:sheet`;
/** The last sheet this phone saw, for a gym with no signal: what you lifted last time still shows. `sameDay`: its sets are this day's. */
export async function savedSheet(uid: string, day: string): Promise<{ sheet: DaySheet; sameDay: boolean } | null> {
  try {
    const x = JSON.parse((await AsyncStorage.getItem(sheetKey(uid))) ?? 'null') as { day: string; sheet: DaySheet } | null;
    return x && { sheet: x.day === day ? x.sheet : { ...x.sheet, sets: [] }, sameDay: x.day === day };
  } catch {
    return null;
  }
}

/**
 * Saves one day in one go: weight, gym or rest, muscles and sets. With no weight for the day (`kg` null and no row yet) it
 * takes `carry`, the last one known, because the row needs a weight; `carried` says so. It never replaces a real weigh-in.
 */
export async function saveDay(uid: string, input: DayInput, own: CustomExerciseRow[], carry: number | null): Promise<{ error: string | null; carried?: boolean }> {
  const checked = dayRows(input, own);
  if ('error' in checked) return { error: checked.error ?? null };
  const entry = { gym: checked.gym, muscles: checked.muscles, updated_at: new Date().toISOString() };
  const weights = () => supabase.from('weight_logs');
  const row = (kg: number) => ({ user_id: uid, day: input.day, kg: Math.round(kg * 100) / 100, ...entry });
  let carried = false;
  if (input.kg === null) {
    const change = () => weights().update(entry).eq('user_id', uid).eq('day', input.day).select('kg').maybeSingle();
    const { data, error } = await change();
    if (error) return { error: OFFLINE };
    if (!data) {
      if (carry === null) return { error: 'Enter your weight first.' };
      const { error: failed } = await weights().insert(row(carry));
      // Weighed in somewhere else a moment ago: that weight stays.
      if (failed && (failed.code !== '23505' || (await change()).error)) return { error: OFFLINE };
      carried = !failed;
    }
  } else {
    const { error } = await weights().upsert(row(input.kg), { onConflict: 'user_id,day' });
    if (error) return { error: OFFLINE };
  }
  if (checked.sets.length) {
    const { error } = await supabase.from('workout_sets').upsert(checked.sets.map(s => ({ ...s, user_id: uid })), { onConflict: 'id' });
    if (error) return { error: OFFLINE, carried };
  }
  for (let i = 0; i < input.removed.length; i += 100) {
    const { error } = await supabase.from('workout_sets').delete().eq('user_id', uid).eq('day', input.day).in('id', input.removed.slice(i, i + 100));
    if (error) return { error: OFFLINE, carried };
  }
  return { error: null, carried };
}
