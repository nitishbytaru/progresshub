import React, { useState } from 'react';
import { Linking, ScrollView, Text, View } from 'react-native';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { isErrorWithCode, statusCodes } from '@react-native-google-signin/google-signin';
import { signInWithGoogle } from '../auth';
import { API_URL } from '../env';
import { race } from '../theme';
import { Btn, COLUMN, Muted, Notice } from '../ui';

/** The progresshub mark, same drawing as the website's src/app/icon.svg. */
function Mark() {
  return (
    <Svg width={64} height={64} viewBox="0 0 1024 1024">
      <Rect width={1024} height={1024} rx={228} fill="#141414" />
      <G transform="translate(128 128) scale(32)" fill="none" stroke="#f4f4f2" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
        <Path d="M5 20 12 13 19 20" opacity={0.45} />
        <Path d="M5 15 12 8 19 15" />
        <Circle cx={12} cy={3.5} r={1.75} fill="#d7262e" stroke="none" />
      </G>
    </Svg>
  );
}

export function SignInScreen() {
  const insets = useSafeAreaInsets();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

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
            : "Couldn't sign in with Google. Check your connection and try again.",
      );
    }
    setBusy(false);
  }

  return (
    <ScrollView style={{ backgroundColor: race.bg }} contentContainerStyle={{ flexGrow: 1, gap: 32, width: '100%', maxWidth: COLUMN, alignSelf: 'center', padding: 24, paddingTop: insets.top + 48, paddingBottom: insets.bottom + 24, justifyContent: 'space-between' }}>
      <View style={{ gap: 20 }}>
        <Mark />
        <Text accessibilityRole="header" style={{ color: race.text, fontFamily: race.display, fontSize: 56, lineHeight: 64 }}>progresshub</Text>
        <Text style={{ color: race.muted, fontFamily: race.body, fontSize: 17, lineHeight: 25 }}>Race to 500K impressions on X, and log your training. One account for both.</Text>
      </View>
      <View style={{ gap: 14 }}>
        <Notice note={error ? { text: error } : null} />
        <Btn label="Continue with Google" onPress={google} busy={busy} />
        <Text accessibilityRole="link" onPress={() => Linking.openURL(`${API_URL}/privacy`)} style={{ textAlign: 'center', paddingVertical: 14 }}>
          <Muted style={{ textDecorationLine: 'underline' }}>Privacy policy</Muted>
        </Text>
      </View>
    </ScrollView>
  );
}
