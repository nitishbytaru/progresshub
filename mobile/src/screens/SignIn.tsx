import React, { useState } from 'react';
import { Linking, Text, View } from 'react-native';
import Svg, { Rect } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSession } from '../auth';
import { OFFLINE } from '../data';
import { API_URL } from '../env';
import { AUTH_REDIRECT, supabase } from '../supabase';
import { lime } from '../theme';
import { Btn, Muted, Notice } from '../ui';

function Mark() {
  return (
    <Svg width={64} height={64} viewBox="0 0 32 32">
      <Rect width={32} height={32} rx={8} fill="#ffffff" />
      <Rect x={7} y={17} width={4.5} height={8} rx={1.5} fill="#0b0b0c" />
      <Rect x={13.75} y={12} width={4.5} height={13} rx={1.5} fill="#0b0b0c" />
      <Rect x={20.5} y={7} width={4.5} height={18} rx={1.5} fill="#0b0b0c" />
      <Rect x={20.5} y={7} width={4.5} height={5} rx={1.5} fill="#c8f432" />
    </Svg>
  );
}

export function SignInScreen() {
  const insets = useSafeAreaInsets();
  const { authError } = useSession();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function google() {
    setBusy(true);
    setError('');
    try {
      const { data, error: problem } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: AUTH_REDIRECT, skipBrowserRedirect: true, queryParams: { prompt: 'select_account' } },
      });
      if (problem || !data.url) throw problem ?? new Error(OFFLINE);
      await Linking.openURL(data.url);
    } catch {
      setError("Couldn't open Google sign-in. Check your connection and try again.");
    }
    setBusy(false);
  }

  const problem = error || authError;
  return (
    <View style={{ flex: 1, backgroundColor: lime.bg, padding: 24, paddingTop: insets.top + 48, paddingBottom: insets.bottom + 24, justifyContent: 'space-between' }}>
      <View style={{ gap: 20 }}>
        <Mark />
        <Text accessibilityRole="header" style={{ color: lime.text, fontFamily: lime.display, fontSize: 40, lineHeight: 54, letterSpacing: -1 }}>progresshub</Text>
        <Text style={{ color: lime.muted, fontFamily: lime.body, fontSize: 17, lineHeight: 25 }}>Race to 500K impressions on X, and log your training. One account for both.</Text>
      </View>
      <View style={{ gap: 14 }}>
        <Notice note={problem ? { text: problem } : null} />
        <Btn label="Continue with Google" onPress={google} busy={busy} />
        <Text accessibilityRole="link" onPress={() => Linking.openURL(`${API_URL}/privacy`)} style={{ textAlign: 'center', paddingVertical: 14 }}>
          <Muted style={{ textDecorationLine: 'underline' }}>Privacy policy</Muted>
        </Text>
      </View>
    </View>
  );
}
