import React, { createContext, useContext, useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { GoogleSignin } from '@react-native-google-signin/google-signin';
import type { Session } from '@supabase/supabase-js';
import { GOOGLE_WEB_CLIENT_ID } from './env';
import { supabase } from './supabase';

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

type AuthValue = { session: Session | null; ready: boolean };

const AuthContext = createContext<AuthValue>({ session: null, ready: false });

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    supabase.auth
      .getSession()
      .then(({ data }) => setSession(data.session))
      .catch(() => undefined)
      .finally(() => setReady(true));
    const { data: sub } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    // Timers stop in the background, so refresh the login token only while the app is open.
    const state = AppState.addEventListener('change', s => (s === 'active' ? supabase.auth.startAutoRefresh() : supabase.auth.stopAutoRefresh()));
    return () => {
      sub.subscription.unsubscribe();
      state.remove();
    };
  }, []);

  return <AuthContext.Provider value={{ session, ready }}>{children}</AuthContext.Provider>;
}

export const useSession = () => useContext(AuthContext);
/** The signed-in user's id. Screens that use it only render while signed in. */
export const useUid = () => useContext(AuthContext).session?.user.id ?? '';
