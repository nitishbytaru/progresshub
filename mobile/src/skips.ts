import { useCallback, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Split } from '../../src/lib/fit-next';
import type { Muscle } from '../../src/lib/fit-units';
import { useSession } from './auth';

/** A skipped muscle and the last day it was trained by then ('' for never). A later day means it was trained since. */
type Skips = Partial<Record<Muscle, string>>;

/**
 * Muscles skipped in "Train next" (user request, 2026-12-26): one stays out of the suggestions until it is trained again.
 * Kept on the phone; `cache:` keys go on sign-out, so the next account never sees them.
 */
export function useSkips(muscles: Split) {
  const key = `cache:${useSession().session?.user.id}:skips`;
  const [skips, setSkips] = useState<Skips>({});
  useEffect(() => {
    let live = true;
    AsyncStorage.getItem(key).then(v => live && setSkips(JSON.parse(v ?? '{}') as Skips)).catch(() => undefined);
    return () => { live = false; };
  }, [key]);
  const skipped = muscles.filter(m => { const at = skips[m.muscle]; return at !== undefined && (m.lastDay ?? '') <= at; }).map(m => m.muscle);
  const setSkipped = useCallback((muscle: Muscle, on: boolean) => {
    const next = { ...skips };
    if (on) next[muscle] = muscles.find(m => m.muscle === muscle)?.lastDay ?? '';
    else delete next[muscle];
    setSkips(next);
    AsyncStorage.setItem(key, JSON.stringify(next)).catch(() => undefined);
  }, [key, muscles, skips]);
  return { skipped, setSkipped };
}
