import React, { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import type { Exercise } from '../../src/lib/fit-exercises';
import { SAY_MAX, matchExercise, saidBlock, saidText, type SaidSet } from '../../src/lib/fit-say';
import type { Block } from '../../src/lib/fit-sheet';
import type { Unit } from '../../src/lib/fit-units';
import { readWorkout } from './api';
import { OFFLINE } from './data';
import { Big, ExercisePic } from './fit-kit';
import { X } from './icons';
import { useTheme } from './theme';
import { Btn, IconBtn, Muted, Pair, Sheet, Txt } from './ui';

type Item = { id: number; name: string; ex: Exercise | null; near: Exercise[]; sets: SaidSet[] };

/**
 * "Say it or paste it", the website's window (`say-workout.tsx`) on the phone, where speaking is the keyboard's own
 * microphone. What was understood is checked here first; an exercise that isn't clear is asked about, never guessed.
 */
export function SaySheet({ unit, all, onAdd, onClose }: { unit: Unit; all: Exercise[]; onAdd: (blocks: Block[]) => void; onClose: () => void }) {
  const t = useTheme();
  const [text, setText] = useState('');
  const [items, setItems] = useState<Item[] | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const read = async () => {
    setNote(null);
    setBusy(true);
    try {
      const said = await readWorkout(text.trim(), unit);
      setItems(said.map((s, id) => ({ id, name: s.name, sets: s.sets, ...matchExercise(s, all) })));
    } catch (e) {
      setNote(e instanceof Error && !/network/i.test(e.message) ? e.message : OFFLINE);
    }
    setBusy(false);
  };
  const edit = (id: number, patch: Partial<Item> | null) => setItems(cur => (cur ?? []).flatMap(i => (i.id !== id ? [i] : patch && (patch.sets?.length ?? 1) ? [{ ...i, ...patch }] : [])));
  // Only whole sets go on the day here: one without its weight is logged by hand.
  const blocks = (items ?? []).flatMap(i => (i.ex ? [saidBlock(i.sets, i.ex, unit)] : [])).map(b => ({ ...b, rows: b.rows.filter(r => r.done) })).filter(b => b.rows.length);
  const count = blocks.reduce((n, b) => n + b.rows.length, 0);
  const left = (items ?? []).reduce((n, i) => n + i.sets.length, 0) - count;
  return (
    <Sheet title={items ? 'Check it' : 'Say it or paste it'} onClose={onClose}>
      {!items ? (
        <TextInput disableFullscreenUI multiline autoFocus editable={!busy} accessibilityLabel="Your workout in your own words" value={text} onChangeText={setText} maxLength={SAY_MAX} textAlignVertical="top"
          placeholder={'Bench press 3x10 at 40 kg\nIncline dumbbell 20x12, 22.5x10\nPlank 45 seconds'} placeholderTextColor={t.muted} selectionColor={t.accent} cursorColor={t.accent}
          style={{ minHeight: 150, borderWidth: 1, borderColor: t.line, borderRadius: 16, padding: 14, color: t.text, fontFamily: t.body, fontSize: 17, lineHeight: 26 }} />
      ) : (
        <View>
          {items.map((i, at) => (
            <View key={i.id} style={{ gap: 10, paddingVertical: 12, borderTopWidth: at ? 1 : 0, borderColor: t.line }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                {i.ex ? <ExercisePic ex={i.ex} width={44} height={44} round /> : <View style={{ width: 44, height: 44, borderRadius: 22, borderWidth: 2, borderStyle: 'dashed', borderColor: t.muted, alignItems: 'center', justifyContent: 'center' }}><Big size={22}>?</Big></View>}
                <View style={{ flex: 1 }}>
                  <Txt style={{ fontFamily: t.bold }}>{i.ex?.name ?? 'Which one?'}</Txt>
                  {i.ex?.name.toLowerCase() === i.name.toLowerCase() ? null : <Muted lines={1}>{`“${i.name}”`}</Muted>}
                </View>
                {i.ex && i.near.length > 1 ? <Pressable accessibilityRole="button" accessibilityLabel={`Change ${i.ex.name}`} onPress={() => edit(i.id, { ex: null })} style={{ minHeight: 48, justifyContent: 'center', paddingHorizontal: 8 }}><Text maxFontSizeMultiplier={1.3} style={{ color: t.muted, fontFamily: t.bold, fontSize: 14 }}>Change</Text></Pressable> : null}
                <IconBtn label={`Leave out ${i.ex?.name ?? i.name}`} onPress={() => edit(i.id, null)}><X size={18} color={t.muted} /></IconBtn>
              </View>
              {i.ex ? null : (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  {i.near.map(e => (
                    <Pressable key={e.key} accessibilityRole="button" onPress={() => edit(i.id, { ex: e })} android_ripple={{ color: t.soft }} style={{ minHeight: 48, justifyContent: 'center', paddingHorizontal: 16, borderRadius: 24, borderWidth: 1, borderColor: t.line, overflow: 'hidden' }}>
                      <Text maxFontSizeMultiplier={1.3} style={{ color: t.text, fontFamily: t.bold, fontSize: 14 }}>{e.name}</Text>
                    </Pressable>
                  ))}
                  {i.near.length ? null : <Muted>Not in the list. Add it as your own exercise.</Muted>}
                </View>
              )}
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {i.sets.map((x, n) => (
                  <Pressable key={n} accessibilityRole="button" accessibilityLabel={`Set ${n + 1}: ${saidText(x, unit, i.ex)}. Leave it out`} onPress={() => edit(i.id, { sets: i.sets.filter((_, k) => k !== n) })} android_ripple={{ color: t.soft }} style={{ minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, borderRadius: 24, borderWidth: 1, borderColor: t.line, overflow: 'hidden' }}>
                    <Big size={18}>{saidText(x, unit, i.ex)}</Big>
                    <X size={13} color={t.muted} />
                  </Pressable>
                ))}
              </View>
            </View>
          ))}
        </View>
      )}
      {note ? <Txt style={{ fontFamily: t.bold }}>{note}</Txt> : null}
      {items && left > 0 ? <Muted>{`${left} ${left === 1 ? 'set needs' : 'sets need'} an exercise or a weight, and won't be added`}</Muted> : null}
      {items ? (
        <Pair>
          <Btn kind="outline" label="Back" onPress={() => setItems(null)} />
          <Btn label={`Add ${count} ${count === 1 ? 'set' : 'sets'}`} disabled={!count} onPress={() => onAdd(blocks)} />
        </Pair>
      ) : (
        <Btn label="Read it" busy={busy} disabled={!text.trim()} onPress={read} />
      )}
    </Sheet>
  );
}
