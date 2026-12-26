import React, { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { numText, versus, type DoneSet } from '../../src/lib/fit-sheet';
import { e1rm, type Exercise } from '../../src/lib/fit-exercises';
import type { Unit } from '../../src/lib/fit-units';
import { setText } from './fit-log-set';
import { ArrowDown, ArrowUp } from './icons';
import { VIZ, useTheme } from './theme';
import { useLayout } from './ui';

/** How far a set has come towards the same set last time, 0 to 1. It is full exactly when `versus` says it is as good. */
function reach(now: DoneSet[] | undefined, was: DoneSet[] | undefined, by: number, timed?: boolean) {
  if (!now) return 0;
  if (!was || by >= 0) return 1;
  const worth = (s: DoneSet[]) => (timed || !s[0].kg ? s.reduce((n, p) => n + (p.kg || 1) * p.reps, 0) : e1rm(s[0].kg, s[0].reps));
  return Math.min(0.88, Math.max(0.12, worth(now) / Math.max(1, worth(was))));
}

/** Room above last time's line for a set that beats it. */
const OVER = 16;
/** Black or white, whichever reads better on this colour. */
function inkOn(hex: string) {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.179 ? '#000000' : '#ffffff';
}

/** The lowest block that still holds its weight. */
const LOW = 40;
/**
 * One set as a solid block in the exercise's colour with its weight on it and its reps under it. A set finished with less
 * weight is a step: its pieces stand side by side, each as wide as its share of the reps and as high as its weight.
 */
function Block({ parts, high, ghost, big, w, box, ex, unit }: {
  /** A set that is done. Without it the block has no words. */ parts?: DoneSet[]; /** Height of its first piece. */ high: number;
  /** Faint up to last time's line. */ ghost: boolean; /** The set on the dial. */ big: boolean; w: number; /** Height of that line. */ box: number; ex: Exercise; unit: Unit;
}) {
  const t = useTheme();
  const ink = inkOn(ex.color);
  const pieces = parts ?? [{ kg: 0, reps: 1 }];
  const word = (n: string, unitWord: string, color: string, soft: string, size: number) => (
    <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6} allowFontScaling={false} style={{ color, fontFamily: t.num, fontSize: size, includeFontPadding: false, textAlign: 'center', fontVariant: ['tabular-nums'] }}>
      {n}<Text style={{ color: soft, fontFamily: t.bold, fontSize: size * 0.58 }}>{` ${unitWord}`}</Text>
    </Text>
  );
  const total = pieces.reduce((n, p) => n + p.reps, 0) || 1;
  // A piece of one or two reps still needs room for its numbers.
  const share = pieces.map(p => Math.max(0.42, p.reps / total));
  const size = pieces.length > 1 ? 19 : 24;
  return (
    <View style={{ width: w, gap: 8 }}>
      <View style={{ height: box + OVER, justifyContent: 'flex-end' }}>
        {ghost ? <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: box, borderRadius: 12, backgroundColor: ex.color, opacity: 0.24 }} /> : null}
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 2 }}>
          {pieces.map((p, i) => {
            const h = i && pieces[0].kg > 0 ? Math.max(LOW - 8, Math.min(high - 8, (high * p.kg) / pieces[0].kg)) : high;
            return (
              <View key={i} style={{ flex: share[i], height: h, justifyContent: 'flex-end', paddingHorizontal: 3, paddingBottom: 7, overflow: 'hidden', backgroundColor: ex.color, borderTopLeftRadius: i ? 4 : 12, borderBottomLeftRadius: i ? 4 : 12, borderTopRightRadius: i === pieces.length - 1 ? 12 : 4, borderBottomRightRadius: i === pieces.length - 1 ? 12 : 4 }}>
                {parts && (p.kg > 0 || !(ex.bodyweight || ex.timed)) ? word(`${ex.bodyweight ? '+' : ''}${numText(p.kg, unit)}`, unit, ink, ink, size) : null}
              </View>
            );
          })}
        </View>
        {/* The set on the dial has a chalk edge, like everything you can change. */}
        {big ? <View style={{ position: 'absolute', left: -4, right: -4, bottom: -4, height: Math.max(box, high) + 8, borderRadius: 16, borderWidth: 2, borderColor: t.text }} /> : null}
      </View>
      {parts ? (
        <View style={{ flexDirection: 'row', gap: 2 }}>
          {parts.map((p, i) => <View key={i} style={{ flex: share[i] }}>{word(String(p.reps), ex.timed ? 'sec' : p.reps === 1 ? 'rep' : 'reps', t.text, t.muted, size)}</View>)}
        </View>
      ) : null}
    </View>
  );
}

/**
 * Today's sets, and the ones to beat: one block per set (user request, 2026-12-26: four lines of numbers under a thin mark
 * looked bad). With an earlier session the blocks are faint until done, with a chalk line across them at last time's level;
 * the set on the dial fills as the plate turns and says "Beat 11.5 kg 15 reps". Without one, height is the weight, against
 * the heaviest set. A tap on a done set opens it, to put it right.
 */
export function LastTime({ last, done, live, at, ex, unit, onSet }: {
  last: DoneSet[][]; done: DoneSet[][];
  /** The set on the dial, or null when there is none. */ live: DoneSet[] | null; /** Its place. */ at: number;
  ex: Exercise; unit: Unit; /** Opens one of today's sets, from 0. */ onSet: (i: number) => void;
}) {
  const t = useTheme();
  const road = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const [xs, setXs] = useState<Record<number, number>>({});
  const x = xs[at];
  useEffect(() => { if (x !== undefined) road.current?.scrollTo({ x: Math.max(0, x - 150), animated: true }); }, [x]);
  const text = (s: DoneSet[]) => s.map(p => setText(p, unit, ex)).join(' + ');
  const beat = last.length > 0;
  const n = Math.max(last.length, done.length, beat && live ? at + 1 : 0);
  const cols = Array.from({ length: n }, (_, i) => {
    const on = beat && Boolean(live) && i === at;
    const now = on && live ? live : done[i];
    return { was: last[i], now, on, by: now && last[i] ? versus(now, last[i], ex.timed) : 0 };
  });
  const say = (c: (typeof cols)[number], i: number) => (beat
    ? `Set ${i + 1}: last time ${c.was ? text(c.was) : 'none'}, ${c.on ? 'now on the dial' : 'today'} ${c.now ? `${text(c.now)}${c.was ? `, ${c.by > 0 ? 'better' : c.by < 0 ? 'less' : 'the same'}` : ''}` : 'not yet'}`
    : `Set ${i + 1}: ${text(done[i])}`);
  const on = cols.find(c => c.on);
  const { width, height } = useLayout();
  const [room, setRoom] = useState(width);
  const box = height >= 760 ? 88 : 60;
  const top = Math.max(0, ...done.flat().map(p => p.kg));
  // Few sets spread out, many scroll.
  const col = Math.max(done.some(d => d.length > 1) ? 112 : 88, Math.min(120, (room - 32) / Math.max(1, n)));
  return (
    <View onLayout={e => setRoom(e.nativeEvent.layout.width)} style={{ alignItems: 'center', gap: 10 }}>
      <ScrollView ref={road} horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', paddingHorizontal: 16 }} style={{ flexGrow: 0, alignSelf: 'stretch' }}>
        <View style={{ flexDirection: 'row', paddingTop: 6 }}>
          {cols.map((c, i) => {
            const mine = c.on ? undefined : done[i];
            return (
              <Pressable
                key={i} accessible accessibilityRole={mine ? 'button' : undefined} accessibilityLabel={say(c, i)} accessibilityHint={mine ? 'Opens this set to change it' : undefined}
                disabled={!mine} onPress={() => onSet(i)} onLayout={e => { const left = e.nativeEvent.layout.x; setXs(all => (all[i] === left ? all : { ...all, [i]: left })); }}
                style={({ pressed }) => ({ width: col, alignItems: 'center', gap: 10, opacity: pressed ? 0.6 : 1 })}>
                <Block
                  parts={mine} ghost={beat && Boolean(c.was)} big={c.on} w={col - 14} box={box} ex={ex} unit={unit}
                  high={beat
                    ? (c.by > 0 ? box + OVER : Math.max(mine ? LOW : 0, box * reach(c.now, c.was, c.by, ex.timed)))
                    : Math.max(LOW, top ? (box * done[i][0].kg) / top : box)}
                />
                {beat ? <View style={{ height: 18, justifyContent: 'center' }}>{c.by > 0 ? <ArrowUp size={16} color={VIZ.good} strokeWidth={3.5} /> : c.by < 0 && !c.on ? <ArrowDown size={16} color={t.muted} strokeWidth={3.5} /> : null}</View> : null}
              </Pressable>
            );
          })}
          {beat ? <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 6 + OVER - 1, width: col * last.length, borderTopWidth: 2, borderStyle: 'dashed', borderColor: t.text, opacity: 0.8 }} /> : null}
        </View>
      </ScrollView>
      {/* Said by the marks already, so it is only for the eye. */}
      {on ? (
        <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'baseline', columnGap: 12, paddingHorizontal: 16 }}>
          <Text allowFontScaling={false} style={{ color: t.muted, fontFamily: t.bold, fontSize: 17 }}>{on.was ? 'Beat' : 'Extra set'}</Text>
          {on.was ? <SetWords parts={on.was} ex={ex} unit={unit} size={on.was.length > 1 ? 22 : 32} /> : null}
        </View>
      ) : null}
    </View>
  );
}

/** A set with its weight and its reps apart, each with its word: "11.5 kg  15 reps", never "11.5×15" (user request, 2026-12-26). */
export function SetWords({ parts, ex, unit, size, color }: { parts: DoneSet[]; ex: Exercise; unit: Unit; size: number; color?: string }) {
  const t = useTheme();
  const one = (n: string, word: string) => (
    <Text allowFontScaling={false} style={{ color: color ?? t.text, fontFamily: t.num, fontSize: size, includeFontPadding: false, fontVariant: ['tabular-nums'] }}>
      {n}<Text style={{ color: t.muted, fontFamily: t.bold, fontSize: Math.max(13, size * 0.48) }}>{` ${word}`}</Text>
    </Text>
  );
  return (
    <>
      {parts.map((p, i) => (
        <View key={i} style={{ flexDirection: 'row', alignItems: 'baseline', gap: size * 0.45 }}>
          {i ? <Text allowFontScaling={false} style={{ color: t.muted, fontFamily: t.bold, fontSize: size * 0.6 }}>+</Text> : null}
          {p.kg > 0 ? one(`${ex.bodyweight ? '+' : ''}${numText(p.kg, unit)}`, unit) : null}
          {ex.timed ? one(String(p.reps), 'sec') : one(String(p.reps), p.reps === 1 ? 'rep' : 'reps')}
        </View>
      ))}
    </>
  );
}
