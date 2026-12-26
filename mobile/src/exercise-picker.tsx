import React, { useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, Linking, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { EXERCISE_INK, type Exercise } from '../../src/lib/fit-exercises';
import { numText, type DaySheet } from '../../src/lib/fit-sheet';
import { MUSCLES, muscleLabel, withArmParts, type Muscle, type Unit } from '../../src/lib/fit-units';
import { Big, ExercisePic, PLATE } from './fit-kit';
import { ArrowLeft, ChevronRight, Search, X } from './icons';
import { holdText } from './fit-log-set';
import { useTheme } from './theme';
import { Btn, IconBtn, Muted } from './ui';
import { Empty } from './visual';

type Filter = Muscle | 'all' | 'picked';
/** Letters and digits only, so "pull down", "pull-down" and "pulldown" are the same search. */
const flat = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
/** "raises" finds "raise", "crunches" finds "crunch". Names are matched by part, so "press" still finds "press". */
const one = (word: string) => (word.length > 3 ? word.replace(/(ch|sh|ss|x)es$|s$/, '$1') : word);

/** Every exercise: search it, or look through a muscle. A tap opens that one. */
export function ExercisePicker({ all, unit, muscles, start, last, order, sets, onPick, onDone, bottom }: { all: Exercise[]; unit: Unit; muscles: Muscle[]; /** The one muscle picked on the workout page. */ start?: Muscle | null; last: DaySheet['last']; /** The ones you do most first. */ order: (a: Exercise, b: Exercise) => number; /** Sets logged today, per exercise. */ sets: Map<string, number>; onPick: (e: Exercise) => void; onDone: () => void; bottom: number }) {
  const t = useTheme();
  const [filter, setFilter] = useState<Filter>(start ?? (muscles.length ? 'picked' : 'all'));
  const [q, setQ] = useState('');
  const list = useMemo(() => {
    const words = q.split(/\s+/).map(flat).filter(Boolean).map(one);
    const inFilter = (e: Exercise) => filter === 'all' || withArmParts(filter === 'picked' ? muscles : [filter]).includes(e.muscle);
    if (!q.trim()) return all.filter(inFilter).sort(order);
    const hits = words.length ? all.filter(e => words.every(w => flat(e.name).includes(w))) : [];
    const inside = hits.filter(inFilter);
    // A muscle you chose stays chosen. "Today's" was chosen for you, so it gives way when it has nothing.
    return (filter === 'picked' && !inside.length ? hits : inside).sort(order);
    // Opened once per pick: `order` is a new function each time, the ranking behind it isn't.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [all, q, filter, muscles, last]);
  // Another list starts at its top, where the ones you do most are.
  const scroll = useRef<FlatList<Exercise>>(null);
  useEffect(() => scroll.current?.scrollToOffset({ offset: 0, animated: false }), [filter, q]);
  const mine = q ? 0 : list.filter(e => last[e.key]).length;
  const chip = (f: Filter, label: string, fill?: string) => {
    const on = filter === f;
    return (
      <Pressable key={f} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={label} onPress={() => setFilter(f)} style={{ minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, borderRadius: 24, borderWidth: 1, borderColor: on ? t.accent : t.line, backgroundColor: on ? t.accent : 'transparent' }}>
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
          <TextInput disableFullscreenUI accessibilityLabel="Search exercises" value={q} onChangeText={setQ} maxLength={60} placeholder="Search exercises" placeholderTextColor={t.muted} selectionColor={t.muted} cursorColor={t.accent} autoCorrect={false} returnKeyType="search" style={{ flex: 1, paddingVertical: 8, color: t.text, fontFamily: t.body, fontSize: 16 }} />
          {q ? <View style={{ marginRight: -12 }}><IconBtn label="Clear search" onPress={() => setQ('')}><X size={18} color={t.muted} /></IconBtn></View> : null}
        </View>
      </View>
      {/* They stay during a search, which looks only inside the picked one. */}
      <ScrollView horizontal keyboardShouldPersistTaps="handled" showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, flexShrink: 0, borderBottomWidth: 1, borderColor: t.line }} contentContainerStyle={{ gap: 8, paddingHorizontal: 16, paddingBottom: 12 }}>
        {muscles.length ? chip('picked', "Today's") : null}
        {chip('all', 'All')}
        {MUSCLES.map(m => chip(m, muscleLabel(m), PLATE[m].fill))}
      </ScrollView>
      <FlatList showsVerticalScrollIndicator={false}
        ref={scroll}
        data={list}
        extraData={sets}
        keyExtractor={e => e.key}
        keyboardShouldPersistTaps="handled"
        initialNumToRender={10}
        contentContainerStyle={{ width: '100%', maxWidth: 760, alignSelf: 'center', paddingBottom: bottom }}
        ListEmptyComponent={<View style={{ padding: 24 }}>{filter !== 'all' && filter !== 'picked' ? <Empty Icon={Search} title={`Not in ${muscleLabel(filter)}`} say={`No ${muscleLabel(filter)} exercise by that name.`}><Btn kind="outline" label="Search all muscles" onPress={() => setFilter('all')} /></Empty> : <Empty Icon={Search} title="No exercise by that name" say="No exercise by that name. You can make your own on fit.progresshub.space."><Btn kind="outline" label="Make your own on the website" onPress={() => Linking.openURL('https://fit.progresshub.space')} /></Empty>}</View>}
        renderItem={({ item: e, index }) => {
          const head = mine && index === 0 ? 'Most used' : mine && index === mine ? 'More exercises' : null;
          const n = sets.get(e.key) ?? 0;
          const done = last[e.key]?.sets ?? [];
          const top = Math.max(0, ...done.map(s => s.kg));
          const reps = Math.max(0, ...done.map(s => s.reps));
          return (
            <>
            {head ? <Text accessibilityRole="header" style={{ color: t.muted, fontFamily: t.bold, fontSize: 14, paddingHorizontal: 16, paddingTop: index ? 24 : 14, paddingBottom: 6 }}>{head}</Text> : null}
            <Pressable accessibilityRole="button" accessibilityLabel={`${e.name}, ${muscleLabel(e.muscle)}${n ? `, ${n} done today` : ''}${top ? `, last time ${numText(top, unit)} ${unit}` : reps ? `, last time ${e.timed ? holdText(reps) : `${reps} reps`}` : ''}`} onPress={() => onPick(e)} android_ripple={{ color: t.soft }} style={{ minHeight: 72, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 10, borderBottomWidth: 1, borderColor: t.line }}>
              <ExercisePic ex={e} width={66} height={44} />
              <View style={{ flex: 1 }}>
                <Text style={{ color: t.text, fontFamily: t.bold, fontSize: 16, lineHeight: 21 }}>{e.name}</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: PLATE[e.muscle].fill }} />
                  <Muted>{muscleLabel(e.muscle)}</Muted>
                </View>
              </View>
              {top ? <Big size={20} unit={unit}>{numText(top, unit)}</Big> : reps ? <Big size={20} unit={e.timed ? undefined : 'reps'}>{e.timed ? holdText(reps) : String(reps)}</Big> : null}
              {n ? <View style={{ minWidth: 32, height: 32, borderRadius: 16, paddingHorizontal: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: e.color }}><Big size={18} color={EXERCISE_INK}>{String(n)}</Big></View> : <ChevronRight size={20} color={t.muted} />}
            </Pressable>
            </>
          );
        }}
      />
    </View>
  );
}
