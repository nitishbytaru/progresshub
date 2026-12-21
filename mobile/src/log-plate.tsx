import React, { useEffect, useState, type ReactNode } from 'react';
import { Keyboard, Pressable, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { localToday, must, useLoad } from './data';
import { Check, Plus } from './icons';
import { supabase } from './supabase';
import { STEEL, SUBJECT, plates, race } from './theme';
import { PlateSpace } from './ui';

/** The button's face: filled until today is logged, then black with a tick. */
export function PlateFace({ on, done }: { on: 'X' | 'Fit'; done: boolean }) {
  const t = on === 'X' ? race : plates;
  const ink = done ? t.text : t.accentInk;
  const fill = done ? t.bg : t.accent;
  return on === 'X' ? (
              <View style={{ width: 78, height: 70, padding: 3, borderRadius: 8, backgroundColor: fill, borderWidth: 1, borderColor: done ? t.muted : fill }}>
                <View style={{ height: 24, alignItems: 'center', justifyContent: 'center', borderTopLeftRadius: 5, borderTopRightRadius: 5, backgroundColor: t.bg }}>
                  <Text allowFontScaling={false} style={{ color: t.text, fontFamily: t.bold, fontSize: 13, includeFontPadding: false }}>{done ? 'Logged' : 'Log today'}</Text>
                </View>
                <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>{done ? <Check size={28} color={SUBJECT.days} strokeWidth={3} /> : <Plus size={32} color={ink} strokeWidth={3} />}</View>
              </View>
            ) : (
              <View style={{ width: 74, height: 74, borderRadius: 37, alignItems: 'center', justifyContent: 'center', gap: 1, backgroundColor: fill, borderWidth: 2, borderColor: done ? STEEL : fill }}>
                {/* The moulded ring every plate carries. */}
                <View style={{ position: 'absolute', top: 4, left: 4, right: 4, bottom: 4, borderRadius: 33, borderWidth: 2, borderColor: done ? 'rgba(244,244,242,0.2)' : 'rgba(0,0,0,0.2)' }} />
                {done ? <Check size={24} color={ink} strokeWidth={3.25} /> : <Plus size={27} color={ink} strokeWidth={3.25} />}
                <Text allowFontScaling={false} style={{ color: ink, fontFamily: t.display, fontSize: 15, letterSpacing: 0.5, textTransform: 'uppercase', includeFontPadding: false }}>{done ? 'Logged' : 'Log'}</Text>
              </View>
            );
}

/**
 * Logging happens once a day, so it is a button in the corner of every tab, as on the websites, and not a tab.
 * X: a race number plate. Fit: a bumper plate. Filled until today is logged, then black with a tick.
 */
export function WithLogPlate({ on, children }: { on: 'X' | 'Fit'; children: ReactNode }) {
  const navigation = useNavigation<any>();
  const today = localToday();
  const { data } = useLoad(`logged:${on}:${today}`, async uid => {
    const q = on === 'X' ? supabase.from('progress_entries').select('entry_date').eq('user_id', uid).eq('entry_date', today) : supabase.from('weight_logs').select('day').eq('user_id', uid).eq('day', today);
    return { done: Boolean(must(await q.maybeSingle())) };
  });
  const [typing, setTyping] = useState(false);
  useEffect(() => {
    const subs = [Keyboard.addListener('keyboardDidShow', () => setTyping(true)), Keyboard.addListener('keyboardDidHide', () => setTyping(false))];
    return () => subs.forEach(s => s.remove());
  }, []);
  const done = data?.done ?? false;
  const t = on === 'X' ? race : plates;
  const open = () => navigation.navigate(on === 'X' ? 'LogTotal' : 'LogDay', {});
  return (
    <PlateSpace.Provider value={80}>
      <View style={{ flex: 1 }}>
        {children}
        {typing ? null : (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={done ? 'Today is logged. Change it or log another day' : on === 'X' ? "Log today's impressions" : "Log today's weight and training"}
            onPress={open}
            style={({ pressed }) => ({ position: 'absolute', right: 16, bottom: 16, transform: [{ scale: pressed ? 0.95 : 1 }], borderWidth: 4, borderColor: t.bg, borderRadius: on === 'X' ? 12 : 44, backgroundColor: t.bg })}>
            <PlateFace on={on} done={done} />
          </Pressable>
        )}
      </View>
    </PlateSpace.Provider>
  );
}
