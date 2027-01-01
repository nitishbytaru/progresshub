import React, { useState } from 'react';
import { Linking, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { isErrorWithCode, statusCodes } from '@react-native-google-signin/google-signin';
import { signInWithEmail, signInWithGoogle } from '../auth';
import { Mark } from '../brand';
import { API_URL } from '../env';
import { race } from '../theme';
import { Btn, Field, Muted, Notice, Pair, Sheet, useLayout, type Note } from '../ui';
import { ChartSpline, Dumbbell, Apple } from '../icons';
import { Facts } from '../visual';

export function SignInScreen() {
  const insets = useSafeAreaInsets();
  const { short } = useLayout();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [byEmail, setByEmail] = useState(false);

  async function google() {
    setBusy(true);
    setError('');
    try {
      await signInWithGoogle();
    } catch (e) {
      const code = isErrorWithCode(e) ? e.code : '';
      // 10 is Google's DEVELOPER_ERROR: no Android client for this package and signing key (RELEASE.md).
      setError(
        code === '10'
          ? "This build isn't set up for Google sign-in yet."
          : code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE
            ? 'Update Google Play services, then try again.'
            : "Couldn't sign in. Try again.",
      );
    }
    setBusy(false);
  }

  return (
    <ScrollView showsVerticalScrollIndicator={false} style={{ backgroundColor: race.bg }} contentContainerStyle={{ flexGrow: 1, gap: 32, width: '100%', maxWidth: 640, alignSelf: 'center', padding: 24, paddingLeft: 24 + insets.left, paddingRight: 24 + insets.right, paddingTop: insets.top + (short ? 12 : 48), paddingBottom: insets.bottom + 24, justifyContent: 'space-between' }}>
      <View style={{ gap: 20 }}>
        <Mark />
        <Text accessibilityRole="header" style={{ color: race.text, fontFamily: race.display, fontSize: 56, lineHeight: 64 }}>progresshub</Text>
        <Facts say="Race to 500K impressions on X, and log your training. One account for both." items={[{ Icon: ChartSpline, label: '500K on X' }, { Icon: Dumbbell, label: 'Training' }, { Icon: Apple, label: 'Food' }]} />
      </View>
      <View style={{ gap: 14 }}>
        <Notice note={error ? { text: error } : null} />
        <Btn label="Continue with Google" onPress={google} busy={busy} />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 28 }}>
          <Text accessibilityRole="link" onPress={() => Linking.openURL(`${API_URL}/privacy`)} style={{ paddingVertical: 14 }}>
            <Muted style={{ textDecorationLine: 'underline' }}>Privacy policy</Muted>
          </Text>
          <Text accessibilityRole="button" onPress={() => setByEmail(true)} style={{ paddingVertical: 14 }}>
            <Muted style={{ textDecorationLine: 'underline' }}>Sign in with email</Muted>
          </Text>
        </View>
      </View>
      {byEmail ? <EmailSheet onClose={() => setByEmail(false)} /> : null}
    </ScrollView>
  );
}

function EmailSheet({ onClose }: { onClose: () => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<Note>(null);
  async function go() {
    setBusy(true);
    setNote(null);
    try {
      await signInWithEmail(email, password);
    } catch (e) {
      setNote({ text: (e as { code?: string }).code === 'invalid_credentials' ? 'Wrong email or password.' : "Couldn't sign in. Try again." });
      setBusy(false);
    }
  }
  return (
    <Sheet title="Sign in with email" onClose={onClose}>
      <Field label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoComplete="email" autoCorrect={false} />
      <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry autoComplete="current-password" />
      <Notice note={note} />
      <Pair>
        <Btn kind="outline" label="Cancel" onPress={onClose} />
        <Btn label="Sign in" busy={busy} disabled={!email.trim() || !password} onPress={go} />
      </Pair>
    </Sheet>
  );
}
