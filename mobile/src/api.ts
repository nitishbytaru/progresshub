import type { Said } from '../../src/lib/fit-say';
import type { Unit } from '../../src/lib/fit-units';
import { OFFLINE, localToday } from './data';
import { API_URL } from './env';
import { supabase, within } from './supabase';

/** Coach may think for forty seconds. */
const ANSWER_MS = 50_000;

async function post(path: string, body: unknown) {
  const { data, error } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new Error(error ? OFFLINE : 'Your session expired. Sign in again.');
  const res = await within(ANSWER_MS, `${API_URL}${path}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const json = (await res.json().catch(() => ({}))) as { error?: string; url?: string; reply?: string; said?: Said[] };
  if (!res.ok || json.error) throw new Error(json.error || "Couldn't reach progresshub.");
  return json;
}

export const linkTelegram = (product: 'x' | 'fit') => post('/api/mobile/telegram', { product, tz: Intl.DateTimeFormat().resolvedOptions().timeZone });
export const askCoach = (message: string) => post('/api/mobile/coach', { message, day: localToday() });
/** A workout in someone's own words, as sets to check. Nothing is saved by it. */
export const readWorkout = (text: string, unit: Unit) => post('/api/mobile/workout', { text, unit, day: localToday() }).then(r => r.said ?? []);
