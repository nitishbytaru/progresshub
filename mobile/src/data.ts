import { useCallback, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';
import { useUid } from './auth';
import { supabase } from './supabase';

/** The phone's calendar day, YYYY-MM-DD. */
export function localToday() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export const OFFLINE = "Couldn't reach progresshub. Check your connection and try again.";

/** Throws on a Supabase error so a failed read never looks like an empty account. */
export function must<T>({ data, error }: { data: T; error: { message: string } | null }): T {
  if (error) throw new Error(error.message);
  return data;
}

/**
 * Loads a screen's data each time it's focused. The last good result is kept on the phone per account,
 * so with no signal the screen shows it, with `stale` set.
 */
export function useLoad<T>(key: string, load: (uid: string) => Promise<T>) {
  const uid = useUid();
  const [data, setData] = useState<T | null>(null);
  const [stale, setStale] = useState(false);
  const [loading, setLoading] = useState(true);
  const fn = useRef(load);
  fn.current = load;
  const run = useRef(0);

  const reload = useCallback(async () => {
    const mine = ++run.current;
    const cacheKey = `cache:${uid}:${key}`;
    setLoading(true);
    try {
      const next = await fn.current(uid);
      if (mine !== run.current) return;
      setData(next);
      setStale(false);
      AsyncStorage.setItem(cacheKey, JSON.stringify(next)).catch(() => undefined);
    } catch {
      const saved = await AsyncStorage.getItem(cacheKey).catch(() => null);
      if (mine !== run.current) return;
      if (saved) setData(current => current ?? (JSON.parse(saved) as T));
      setStale(true);
    } finally {
      if (mine === run.current) setLoading(false);
    }
  }, [uid, key]);

  useFocusEffect(
    useCallback(() => {
      reload();
      return () => {
        run.current++;
      };
    }, [reload]),
  );
  return { uid, data, stale, loading, reload };
}

/** Sends something seen in the app to us for review. */
export async function report(kind: 'creator' | 'coach_reply', content: string, subjectId?: string) {
  const { error } = await supabase.from('content_reports').insert({ kind, content: content.slice(0, 1000), subject_id: subjectId ?? null });
  return error ? "Couldn't send the report. Try again in a moment." : null;
}

/** Signs out on this phone and forgets everything saved for the account. */
export async function signOut() {
  const keys = await AsyncStorage.getAllKeys();
  await AsyncStorage.multiRemove(keys.filter(k => k.startsWith('cache:')));
  await supabase.auth.signOut({ scope: 'local' });
}
