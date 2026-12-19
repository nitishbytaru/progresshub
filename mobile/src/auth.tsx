import React, { createContext, useContext, useEffect, useState } from 'react';
import { AppState, Linking } from 'react-native';
import type { Session } from '@supabase/supabase-js';
import { completeAuthUrl, supabase } from './supabase';

type AuthValue = { session: Session | null; ready: boolean; authError: string };

const AuthContext = createContext<AuthValue>({ session: null, ready: false, authError: '' });

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  const [authError, setAuthError] = useState('');

  useEffect(() => {
    supabase.auth
      .getSession()
      .then(({ data }) => setSession(data.session))
      .catch(() => undefined)
      .finally(() => setReady(true));
    const { data: sub } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next);
      if (next) setAuthError('');
    });
    const onUrl = ({ url }: { url: string }) => {
      completeAuthUrl(url).catch(e => setAuthError(e instanceof Error ? e.message : "Google sign-in didn't finish. Try again."));
    };
    const link = Linking.addEventListener('url', onUrl);
    Linking.getInitialURL().then(url => url && onUrl({ url }));
    // Timers stop in the background, so refresh the login token only while the app is open.
    const state = AppState.addEventListener('change', s => (s === 'active' ? supabase.auth.startAutoRefresh() : supabase.auth.stopAutoRefresh()));
    return () => {
      sub.subscription.unsubscribe();
      link.remove();
      state.remove();
    };
  }, []);

  return <AuthContext.Provider value={{ session, ready, authError }}>{children}</AuthContext.Provider>;
}

export const useSession = () => useContext(AuthContext);
/** The signed-in user's id. Screens that use it only render while signed in. */
export const useUid = () => useContext(AuthContext).session?.user.id ?? '';
