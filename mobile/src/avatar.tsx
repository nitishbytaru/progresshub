import React, { useEffect, useState } from 'react';
import { Image, Text, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useUid } from './auth';
import { supabase } from './supabase';
import type { Theme } from './theme';

/** A profile photo, or the first letter of the name when there is none. */
export function Avatar({ src, name, size, theme: t, square }: { src: string | null; name: string; size: number; theme: Theme; square?: boolean }) {
  const [broken, setBroken] = useState<string | null>(null);
  const frame = { width: size, height: size, borderRadius: square ? 0 : size / 2 };
  if (src && broken !== src) return <Image source={{ uri: src }} onError={() => setBroken(src)} style={[frame, { backgroundColor: t.track }]} />;
  return (
    <View style={[frame, { alignItems: 'center', justifyContent: 'center', backgroundColor: t.track }]}>
      <Text allowFontScaling={false} style={{ color: t.text, fontFamily: t.num, fontSize: size * 0.5, includeFontPadding: false }}>{(name.trim()[0] ?? '?').toUpperCase()}</Text>
    </View>
  );
}

export type Me = { handle: string | null; display_name: string; avatar_url: string | null };
let kept: { uid: string; me: Me } | null = null;
/** After a name change, so the next look reads it again. */
export const forgetMe = () => {
  kept = null;
};
/** Your own name and photo, for the header. Read once per start; the last copy shows with no signal. */
export function useMe() {
  const uid = useUid();
  const [me, setMe] = useState<Me | null>(kept?.uid === uid ? kept.me : null);
  useEffect(() => {
    if (!uid || kept?.uid === uid) return;
    let live = true;
    const key = `cache:${uid}:me`;
    const use = (next: Me) => live && setMe(next);
    (async () => {
      const saved = await AsyncStorage.getItem(key).catch(() => null);
      if (saved) use(JSON.parse(saved) as Me);
      const { data } = await supabase.from('profiles').select('handle, display_name, avatar_url').eq('id', uid).maybeSingle();
      if (!data) return;
      kept = { uid, me: data as Me };
      use(kept.me);
      AsyncStorage.setItem(key, JSON.stringify(kept.me)).catch(() => undefined);
    })().catch(() => undefined);
    return () => {
      live = false;
    };
  }, [uid]);
  return me;
}
