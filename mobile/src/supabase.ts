import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type Session } from '@supabase/supabase-js';
import { SUPABASE_KEY, SUPABASE_URL } from './env';

/** Android's own client waits for ever on a stalled connection. After `ms` this gives up, like no signal at all. */
export async function within(ms: number, input: Parameters<typeof fetch>[0], init?: RequestInit): Promise<Response> {
  const stop = new AbortController();
  const quit = () => stop.abort();
  init?.signal?.addEventListener('abort', quit);
  const timer = setTimeout(quit, ms);
  try {
    return await fetch(input, { ...init, signal: stop.signal });
  } catch (e) {
    throw stop.signal.aborted && !init?.signal?.aborted ? new TypeError('Network request failed') : e;
  } finally {
    clearTimeout(timer);
    init?.signal?.removeEventListener('abort', quit);
  }
}
const REST_MS = 20_000;

/**
 * Every row in this app belongs to someone signed in. With an expired login that can't be renewed yet (no signal), the client
 * would ask as nobody and get empty lists back, which look like an empty account. Such a request fails as "offline" instead.
 */
const signedInOnly: typeof fetch = (input, init) => {
  const auth = new Headers(init?.headers).get('Authorization');
  if (String(input).includes('/rest/v1/') && (!auth || auth === `Bearer ${SUPABASE_KEY}`)) return Promise.reject(new TypeError('Network request failed'));
  return within(REST_MS, input, init);
};

/** The login as the phone keeps it, also when it has expired and there is no signal to renew it. Null after signing out. */
const LOGIN = `sb-${SUPABASE_URL.split('//')[1].split('.')[0]}-auth-token`;
export async function storedSession(): Promise<Session | null> {
  try {
    const s = JSON.parse((await AsyncStorage.getItem(LOGIN)) ?? 'null') as Session | null;
    return s?.refresh_token && s.user?.id ? s : null;
  } catch {
    return null;
  }
}

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  global: { fetch: signedInOnly },
  auth: {
    storageKey: LOGIN,
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});
