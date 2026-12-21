import React, { useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { EXERCISE_INK, type Exercise } from '../../src/lib/fit-exercises';
import { numText, type DaySheet } from '../../src/lib/fit-sheet';
import { MUSCLES, muscleLabel, withArmParts, type Muscle, type Unit } from '../../src/lib/fit-units';
import { ExercisePic, PLATE } from './fit-kit';
import { ArrowLeft, Check, Plus, Search } from './icons';
import { useTheme } from './theme';
import { Btn, IconBtn, Muted } from './ui';

type Filter = Muscle | 'all' | 'picked';
/** Letters and digits only, so "pull down", "pull-down" and "pulldown" are the same search. */
const flat = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');

/** Picks exercises for the day: search everything, or look through a muscle. Several can be added in one visit. */
export function ExercisePicker({ all, unit, muscles, last, added, onAdd, onRemove, onDone, bottom }: { all: Exercise[]; unit: Unit; muscles: Muscle[]; last: DaySheet['last']; added: Set<string>; onAdd: (e: Exercise) => void; onRemove: (key: string) => void; onDone: () => void; bottom: number }) {
  const t = useTheme();
  // What was ticked on arrival: adding an exercise must not reshuffle the list under the thumb.
  const [picked] = useState(muscles);
  const [filter, setFilter] = useState<Filter>(picked.length ? 'picked' : 'all');
  const [q, setQ] = useState('');
  const list = useMemo(() => {
    const words = q.split(/\s+/).map(flat).filter(Boolean);
    const inFilter = (e: Exercise) => filter === 'all' || withArmParts(filter === 'picked' ? picked : [filter]).includes(e.muscle);
    // What you did most recently is most likely what you did today.
    return all.filter(e => (words.length ? words.every(w => flat(e.name).includes(w)) : inFilter(e))).sort((a, b) => (last[b.key]?.day ?? '').localeCompare(last[a.key]?.day ?? ''));
  }, [all, q, filter, picked, last]);
  const chip = (f: Filter, label: string, fill?: string) => {
    const on = filter === f && !q;
    return (
      <Pressable key={f} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={label} onPress={() => { setFilter(f); setQ(''); }} style={{ minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, borderRadius: 24, borderWidth: 1, borderColor: on ? t.accent : t.line, backgroundColor: on ? t.accent : 'transparent' }}>
        {fill ? <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: fill }} /> : null}
        <Text maxFontSizeMultiplier={1.3} style={{ color: on ? t.accentInk : t.text, fontFamily: t.bold, fontSize: 14 }}>{label}</Text>
      </Pressable>
    );
  };
  return (
    <View style={{ flex: 1 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingRight: 16, paddingVertical: 8 }}>
        <IconBtn label="Back to the day" onPress={onDone}><ArrowLeft size={22} color={t.text} /></IconBtn>
        <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 48, paddingHorizontal: 12, borderRadius: 12, borderWidth: 1, borderColor: t.line }}>
          <Search size={20} color={t.muted} />
          <TextInput accessibilityLabel="Search exercises" value={q} onChangeText={setQ} maxLength={60} placeholder="Search exercises" placeholderTextColor={t.muted} selectionColor={t.muted} cursorColor={t.accent} autoCorrect={false} returnKeyType="search" style={{ flex: 1, paddingVertical: 8, color: t.text, fontFamily: t.body, fontSize: 16 }} />
        </View>
      </View>
      <ScrollView horizontal keyboardShouldPersistTaps="handled" showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, paddingBottom: 12, borderBottomWidth: 1, borderColor: t.line }} contentContainerStyle={{ gap: 8, paddingHorizontal: 16 }}>
        {picked.length ? chip('picked', "Today's") : null}
        {chip('all', 'All')}
        {MUSCLES.map(m => chip(m, muscleLabel(m), PLATE[m].fill))}
      </ScrollView>
      <FlatList
        data={list}
        extraData={added}
        keyExtractor={e => e.key}
        keyboardShouldPersistTaps="handled"
        initialNumToRender={10}
        ListEmptyComponent={<View style={{ padding: 24 }}><Muted style={{ textAlign: 'center' }}>No exercise by that name. You can make your own on fit.progresshub.space.</Muted></View>}
        renderItem={({ item: e }) => {
          const on = added.has(e.key);
          const was = last[e.key]?.sets;
          return (
            <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={e.name} onPress={() => (on ? onRemove(e.key) : onAdd(e))} android_ripple={{ color: t.soft }} style={{ minHeight: 72, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 10, borderBottomWidth: 1, borderColor: t.line }}>
              <ExercisePic ex={e} width={66} height={44} />
              <View style={{ flex: 1 }}>
                <Text style={{ color: t.text, fontFamily: t.bold, fontSize: 15 }}>{e.name}</Text>
                <Muted>{was ? `Last: ${was.slice(0, 4).map(s => `${s.kg ? numText(s.kg, unit) : 'BW'}×${s.reps}`).join(', ')}` : muscleLabel(e.muscle)}</Muted>
              </View>
              <View style={{ width: 36, height: 36, borderRadius: 18, borderWidth: 2, alignItems: 'center', justifyContent: 'center', borderColor: on ? e.color : t.line, backgroundColor: on ? e.color : 'transparent' }}>{on ? <Check size={20} color={EXERCISE_INK} strokeWidth={3.25} /> : <Plus size={20} color={t.muted} />}</View>
            </Pressable>
          );
        }}
      />
      <View style={{ padding: 16, paddingTop: 12, paddingBottom: 12 + bottom, borderTopWidth: 1, borderColor: t.line }}>
        <Btn label={added.size ? `Fill in ${added.size} exercise${added.size === 1 ? '' : 's'}` : 'Back to the day'} onPress={onDone} />
      </View>
    </View>
  );
}
