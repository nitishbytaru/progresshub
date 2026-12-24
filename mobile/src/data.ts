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

export const OFFLINE = 'No connection. Try again.';

/** Throws on a Supabase error so a failed read never looks like an empty account. */
export function must<T>({ data, error }: { data: T; error: { message: string } | null }): T {
  if (error) throw new Error(error.message);
  return data;
}

/** How long an answer may take before the saved copy shows. */
const SLOW_MS = 800;

/**
 * Loads a screen's data each time it's focused. The last good result is kept on the phone per account,
 * so with no signal the screen shows it, with `stale` set. It also shows when an answer is slow: offline, the
 * client retries for seven seconds before it fails. `fresh` waits instead, for forms that start from the data.
 */
export function useLoad<T>(key: string, load: (uid: string) => Promise<T>, fresh = false) {
  const uid = useUid();
  const [data, setData] = useState<T | null>(null);
  const [stale, setStale] = useState(false);
  const [loading, setLoading] = useState(true);
  const fn = useRef(load);
  fn.current = load;
  const run = useRef(0);
  /** What the data on screen was loaded for: another week's copy replaces it, a fresh answer for the same one doesn't. */
  const shown = useRef('');

  const reload = useCallback(async () => {
    const mine = ++run.current;
    const cacheKey = `cache:${uid}:${key}`;
    setLoading(true);
    const showSaved = async () => {
      const saved = await AsyncStorage.getItem(cacheKey).catch(() => null);
      if (!saved || mine !== run.current || shown.current === cacheKey) return;
      try {
        setData(JSON.parse(saved) as T);
        shown.current = cacheKey;
      } catch {
        // A damaged copy is no copy.
      }
    };
    const slow = fresh ? undefined : setTimeout(showSaved, SLOW_MS);
    try {
      const next = await fn.current(uid);
      if (mine !== run.current) return;
      setData(next);
      shown.current = cacheKey;
      setStale(false);
      AsyncStorage.setItem(cacheKey, JSON.stringify(next)).catch(() => undefined);
    } catch {
      await showSaved();
      if (mine !== run.current) return;
      setStale(true);
    } finally {
      clearTimeout(slow);
      if (mine === run.current) setLoading(false);
    }
  }, [uid, key, fresh]);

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

const watching = new Set<() => void>();
/** Says that something reached the server. */
export const tellSaved = () => watching.forEach(fn => fn());
/** Loads the open page again when a save ends: one that was still on its way when you went back would be missing from it. */
export function useSaved(reload: () => void) {
  useFocusEffect(useCallback(() => {
    watching.add(reload);
    return () => { watching.delete(reload); };
  }, [reload]));
}

/** Sends something seen in the app to us for review. */
export async function report(kind: 'creator' | 'coach_reply', content: string, subjectId?: string) {
  const { error } = await supabase.from('content_reports').insert({ kind, content: content.slice(0, 1000), subject_id: subjectId ?? null });
  return error ? "Couldn't send the report. Try again in a moment." : null;
}

/** A workout kept on the phone (src/workout.ts) that the server doesn't have yet. */
const unsent = (json: string | null) => { try { return Boolean(JSON.parse(json ?? 'null')?.pending); } catch { return false; } };

/** Signs out on this phone and forgets everything saved for the account. A workout that never reached the server waits for the next sign-in, unless `all`. */
export async function signOut(all?: unknown) {
  const kept: string[] = [];
  const keys = (await AsyncStorage.getAllKeys()).filter(k => k.startsWith('cache:'));
  // After deleting an account its own go too, but never another account's.
  const gone = all === true ? (await supabase.auth.getSession()).data.session?.user.id : undefined;
  for (const k of keys.filter(x => x.includes(':workout:') && !(gone && x.startsWith(`cache:${gone}:`)))) if (unsent(await AsyncStorage.getItem(k))) kept.push(k);
  await AsyncStorage.multiRemove(keys.filter(k => !kept.includes(k)));
  await supabase.auth.signOut({ scope: 'local' });
}
