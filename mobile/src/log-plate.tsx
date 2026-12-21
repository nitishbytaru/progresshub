import React, { useEffect, useState, type ReactNode } from 'react';
import { Keyboard, Pressable, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { localToday, must, useLoad } from './data';
import { Check, Plus } from './icons';
import { supabase } from './supabase';
import { STEEL, SUBJECT, plates, race } from './theme';
import { PlateSpace } from './ui';

/** The button's face: filled until today is logged, then a smaller black one with just a tick, as nothing is left to do. */
export function PlateFace({ on, done }: { on: 'X' | 'Fit'; done: boolean }) {
  const t = on === 'X' ? race : plates;
  if (done) {
    return (
      <View style={{ width: 44, height: 44, borderRadius: on === 'X' ? 8 : 22, alignItems: 'center', justifyContent: 'center', backgroundColor: t.bg, borderWidth: on === 'X' ? 1 : 2, borderColor: on === 'X' ? t.muted : STEEL }}>
        <Check size={22} color={on === 'X' ? SUBJECT.days : t.text} strokeWidth={3} />
      </View>
    );
  }
  return on === 'X' ? (
    <View style={{ width: 56, height: 54, padding: 2, borderRadius: 8, backgroundColor: t.accent }}>
      <View style={{ height: 20, alignItems: 'center', justifyContent: 'center', borderTopLeftRadius: 6, borderTopRightRadius: 6, backgroundColor: t.bg }}>
        <Text allowFontScaling={false} style={{ color: t.text, fontFamily: t.bold, fontSize: 13, includeFontPadding: false }}>Log</Text>
      </View>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><Plus size={24} color={t.accentInk} strokeWidth={3} /></View>
    </View>
  ) : (
    <View style={{ width: 58, height: 58, borderRadius: 29, alignItems: 'center', justifyContent: 'center', backgroundColor: t.accent }}>
      {/* The moulded ring every plate carries. */}
      <View style={{ position: 'absolute', top: 3, left: 3, right: 3, bottom: 3, borderRadius: 26, borderWidth: 1.5, borderColor: 'rgba(0,0,0,0.2)' }} />
      <Plus size={20} color={t.accentInk} strokeWidth={3.25} />
      <Text allowFontScaling={false} style={{ color: t.accentInk, fontFamily: t.display, fontSize: 13, letterSpacing: 0.5, textTransform: 'uppercase', includeFontPadding: false }}>Log</Text>
    </View>
  );
}

/**
 * Logging happens once a day, so it is a button in the corner of every tab, as on the websites, and not a tab.
 * X: a race number plate. Fit: a bumper plate. Filled until today is logged, then a small black one with a tick.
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
            style={({ pressed }) => ({ position: 'absolute', right: 16, bottom: 16, transform: [{ scale: pressed ? 0.95 : 1 }], borderWidth: 4, borderColor: t.bg, borderRadius: on === 'X' ? 12 : 33, backgroundColor: t.bg })}>
            <PlateFace on={on} done={done} />
          </Pressable>
        )}
      </View>
    </PlateSpace.Provider>
  );
}
