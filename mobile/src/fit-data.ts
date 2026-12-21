import { useCallback, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';
import type { CustomExerciseRow } from '../../src/lib/fit-exercises';
import type { FitProfile } from '../../src/lib/fit-nutrition';
import { buildSheet, dayRows, type DayInput, type DaySheet, type Draft, type WorkoutSet } from '../../src/lib/fit-sheet';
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
    supabase.from('weight_logs').select('day, kg, gym, muscles').eq('user_id', uid).gte('day', since).order('day', { ascending: false }),
    supabase.from('weight_logs').select('day', { count: 'exact', head: true }).eq('user_id', uid).eq('gym', true).lt('day', since),
  ]);
  return { logs: (must(recent) ?? []).map(r => ({ day: r.day, kg: Number(r.kg), gym: Boolean(r.gym), muscles: (r.muscles ?? []).filter(isMuscle) })), gymBefore: older.count ?? 0 };
}

export async function loadFitProfile(uid: string): Promise<FitProfile | null> {
  const d = must(await supabase.from('fit_profiles').select('*').eq('user_id', uid).maybeSingle());
  return d && { ...d, height_cm: Number(d.height_cm), target_kg: d.target_kg === null ? null : Number(d.target_kg), weekly_rate_kg: Number(d.weekly_rate_kg) };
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
  return buildSheet(toSets(must(sets)), history, own);
}

/** Saves one day in one go: weight, gym or rest, muscles and sets. Returns what went wrong, or null. */
export async function saveDay(uid: string, input: DayInput, own: CustomExerciseRow[]): Promise<string | null> {
  const checked = dayRows(input, own);
  if ('error' in checked) return checked.error ?? null;
  const entry = { gym: checked.gym, muscles: checked.muscles, updated_at: new Date().toISOString() };
  const weights = supabase.from('weight_logs');
  if (input.kg === null) {
    const { data, error } = await weights.update(entry).eq('user_id', uid).eq('day', input.day).select('kg').maybeSingle();
    if (error) return `Not saved. ${OFFLINE}`;
    if (!data) return 'Enter your weight first.';
  } else {
    const { error } = await weights.upsert({ user_id: uid, day: input.day, kg: Math.round(input.kg * 100) / 100, ...entry }, { onConflict: 'user_id,day' });
    if (error) return `Not saved. ${OFFLINE}`;
  }
  const half = "Your weight is saved, but your sets aren't yet. Press save again.";
  if (checked.sets.length) {
    const { error } = await supabase.from('workout_sets').upsert(checked.sets.map(s => ({ ...s, user_id: uid })), { onConflict: 'id' });
    if (error) return half;
  }
  if (input.removed.length) {
    const { error } = await supabase.from('workout_sets').delete().eq('user_id', uid).eq('day', input.day).in('id', input.removed);
    if (error) return half;
  }
  return null;
}

/** Anything typed but not saved stays on the phone for two weeks. `cache:` keys go on sign-out. */
const draftKey = (uid: string, day: string) => `cache:${uid}:draft:${day}`;
export async function readDraft(uid: string, day: string): Promise<Draft | null> {
  try {
    const d = JSON.parse((await AsyncStorage.getItem(draftKey(uid, day))) ?? 'null') as Draft | null;
    return d && Array.isArray(d.muscles) && Array.isArray(d.removed) && Date.now() - d.at < 14 * 86_400_000 ? d : null;
  } catch {
    return null;
  }
}
export function writeDraft(uid: string, day: string, d: Omit<Draft, 'at'> | null) {
  const key = draftKey(uid, day);
  (d ? AsyncStorage.setItem(key, JSON.stringify({ ...d, at: Date.now() })) : AsyncStorage.removeItem(key)).catch(() => undefined);
}
