import { localToday } from './data';
import { API_URL } from './env';
import { supabase } from './supabase';

async function post(path: string, body: unknown) {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new Error('Your session expired. Sign in again.');
  const res = await fetch(`${API_URL}${path}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const json = (await res.json().catch(() => ({}))) as { error?: string; url?: string; reply?: string };
  if (!res.ok || json.error) throw new Error(json.error || "Couldn't reach progresshub.");
  return json;
}

export const linkTelegram = (product: 'x' | 'fit') => post('/api/mobile/telegram', { product, tz: Intl.DateTimeFormat().resolvedOptions().timeZone });
export const askCoach = (message: string) => post('/api/mobile/coach', { message, day: localToday() });
