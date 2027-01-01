import React, { createContext, useContext, useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { GoogleSignin } from '@react-native-google-signin/google-signin';
import type { Session } from '@supabase/supabase-js';
import { GOOGLE_WEB_CLIENT_ID } from './env';
import { storedSession, supabase } from './supabase';

GoogleSignin.configure({ webClientId: GOOGLE_WEB_CLIENT_ID });

/** Google's account picker, inside the app. Resolves without a session if the person closes it. */
export async function signInWithGoogle() {
  await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
  // Forget the last account, so the picker always asks.
  await GoogleSignin.signOut();
  const res = await GoogleSignin.signIn();
  if (res.type !== 'success') return;
  if (!res.data.idToken) throw new Error('Google returned no ID token');
  const { error } = await supabase.auth.signInWithIdToken({ provider: 'google', token: res.data.idToken });
  if (error) throw error;
}

/** Email and password, for accounts we made ourselves (Google's reviewers). Nobody can sign up this way in the app. */
export async function signInWithEmail(email: string, password: string) {
  const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
  if (error) throw error;
}

type AuthValue = { session: Session | null; ready: boolean };

const AuthContext = createContext<AuthValue>({ session: null, ready: false });

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let live = true;
    // The saved login opens the app at once. Renewing an expired one can take half a minute without a signal, and then
    // fails: that is no reason to ask for a sign-in, everything saved on the phone still works.
    const start = async () => {
      const kept = await storedSession();
      const found = kept ?? (await supabase.auth.getSession()).data.session;
      if (live) setSession(now => now ?? found);
    };
    start().catch(() => undefined).finally(() => live && setReady(true));
    const { data: sub } = supabase.auth.onAuthStateChange((event, next) => {
      // Only a real sign-out empties it, by hand or because the server ended the login.
      if (next || event === 'SIGNED_OUT') setSession(next);
    });
    // Timers stop in the background, so refresh the login token only while the app is open.
    const state = AppState.addEventListener('change', s => (s === 'active' ? supabase.auth.startAutoRefresh() : supabase.auth.stopAutoRefresh()));
    return () => {
      live = false;
      sub.subscription.unsubscribe();
      state.remove();
    };
  }, []);

  return <AuthContext.Provider value={{ session, ready }}>{children}</AuthContext.Provider>;
}

export const useSession = () => useContext(AuthContext);
/** The signed-in user's id. Screens that use it only render while signed in. */
export const useUid = () => useContext(AuthContext).session?.user.id ?? '';
