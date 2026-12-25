import React, { useCallback, useState, type ReactNode } from 'react';
import { Pressable, Text, View, type ViewStyle } from 'react-native';
import { SafeAreaInsetsContext, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useUid } from './auth';
import { localToday, must, useLoad, useSaved } from './data';
import { ExercisePic, LIBRARY, ownExercises } from './fit-kit';
import { Check, Dumbbell, Plus } from './icons';
import { supabase } from './supabase';
import { STEEL, SUBJECT, plates, race } from './theme';
import { PlateSpace, useLayout, useTyping } from './ui';
import { bySet } from '../../src/lib/fit-sheet';
import { flushWorkouts, isLive, listWorkouts, type Workout } from './workout';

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

/** The button while a workout is open: the exercise you are on and its next set, one tap away. */
function LiveFace({ w }: { w: Workout }) {
  const t = plates;
  const ex = w.cur ? [...LIBRARY, ...ownExercises(w.own)].find(e => e.key === w.cur) : undefined;
  const set = bySet(w.blocks.find(b => b.key === w.cur)?.rows ?? []).length + 1;
  return (
    <View style={{ minWidth: 72, alignItems: 'center' }}>
      <View style={{ width: 64, height: 64, borderRadius: 32, borderWidth: 3, borderColor: t.accent, alignItems: 'center', justifyContent: 'center', backgroundColor: t.bg }}>
        {ex ? <ExercisePic ex={ex} width={54} height={54} round /> : <Dumbbell size={28} color={t.text} />}
      </View>
      <View style={{ marginTop: -14, paddingHorizontal: 10, paddingVertical: 3, borderRadius: 12, backgroundColor: t.accent }}>
        <Text allowFontScaling={false} style={{ color: t.accentInk, fontFamily: t.display, fontSize: 14, textTransform: 'uppercase', includeFontPadding: false }}>{ex ? `Set ${set}` : 'Resume'}</Text>
      </View>
    </View>
  );
}

/**
 * Logging happens once a day, so it is a button and not a tab: in the corner of every page, or on the rail.
 * X: a race number plate. Fit: a bumper plate. Filled until today is logged, then a small black one with a tick.
 * A workout still open wins over both: it shows the exercise and goes straight back to it.
 */
export function LogButton({ on, style }: { on: 'X' | 'Fit'; style?: ViewStyle }) {
  const navigation = useNavigation<any>();
  const today = localToday();
  const { data, reload } = useLoad(`logged:${on}:${today}`, async uid => {
    const q = on === 'X' ? supabase.from('progress_entries').select('entry_date').eq('user_id', uid).eq('entry_date', today) : supabase.from('weight_logs').select('day').eq('user_id', uid).eq('day', today);
    return { done: Boolean(must(await q.maybeSingle())) };
  });
  useSaved(reload);
  const uid = useUid();
  const [waiting, setWaiting] = useState<Workout[]>([]);
  useFocusEffect(
    useCallback(() => {
      if (on !== 'Fit') return;
      let live = true;
      const show = (all: Workout[]) => { if (live) setWaiting(all); };
      // What is on the phone shows at once; anything unsent goes out now.
      listWorkouts(uid).then(all => { show(all); return all.some(w => w.pending) ? flushWorkouts(uid).then(left => { show(left); reload(); }) : flushWorkouts(uid).then(show); });
      return () => { live = false; };
    }, [on, uid, reload]),
  );
  const workout = waiting.find(isLive);
  const done = (data?.done || waiting.some(w => w.day === today && !w.open)) ?? false;
  const t = on === 'X' ? race : plates;
  const open = () => navigation.navigate(on === 'X' ? 'LogTotal' : 'LogDay', workout ? { day: workout.day } : {});
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={workout ? 'Back to your workout' : done ? 'Today is logged. Change it or log another day' : on === 'X' ? "Log today's impressions" : "Log today's weight and training"}
      onPress={open}
      style={({ pressed }) => [{ transform: [{ scale: pressed ? 0.95 : 1 }], borderWidth: 4, borderColor: t.bg, borderRadius: on === 'X' ? 12 : 38, backgroundColor: t.bg }, style]}>
      {workout ? <LiveFace w={workout} /> : <PlateFace on={on} done={done} />}
    </Pressable>
  );
}

/** Around every tab: the log button in its corner, and black behind the clock, so a page never scrolls under it. With the rail, the button is there and covers nothing here. */
export function WithLogPlate({ on, bare, children }: { on: 'X' | 'Fit'; /** No button on this page: its own buttons stand where it would. */ bare?: boolean; children: ReactNode }) {
  const { rail } = useLayout();
  const insets = useSafeAreaInsets();
  const typing = useTyping();
  return (
    <PlateSpace.Provider value={rail || bare ? 0 : 80}>
      {/* The rail already stands clear of a camera on the left. */}
      <SafeAreaInsetsContext.Provider value={rail ? { ...insets, left: 0 } : insets}>
        <View style={{ flex: 1, paddingTop: rail ? 0 : insets.top, backgroundColor: on === 'X' ? race.bg : plates.bg }}>
          {children}
          {rail || bare ? null : <LogButton on={on} style={{ display: typing ? 'none' : 'flex', position: 'absolute', right: 16 + insets.right, bottom: 16 }} />}
        </View>
      </SafeAreaInsetsContext.Provider>
    </PlateSpace.Provider>
  );
}
