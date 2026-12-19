import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { SUPABASE_KEY, SUPABASE_URL } from './env';

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
    flowType: 'pkce',
  },
});

export const AUTH_REDIRECT = 'progresshub://auth';

let usedCode = '';

/**
 * Finish a Google sign-in that returned to the app. Only a PKCE code is accepted: it works solely with
 * the verifier saved on this phone, so another app can't sign someone in by opening a progresshub:// link.
 */
export async function completeAuthUrl(url: string) {
  if (!url.startsWith(AUTH_REDIRECT)) return;
  const query = new URLSearchParams(url.split('?')[1]?.split('#')[0] ?? '');
  const problem = query.get('error_description');
  if (problem) throw new Error(problem);
  const code = query.get('code');
  // Android can hand over the same link twice (at launch, and again from Recents).
  if (!code || code === usedCode) return;
  usedCode = code;
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) throw error;
}
