import React, { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { fmtDateShort } from '../../src/lib/format';
import { versus, type DoneSet } from '../../src/lib/fit-sheet';
import type { Exercise } from '../../src/lib/fit-exercises';
import type { Unit } from '../../src/lib/fit-units';
import { setText } from './fit-log-set';
import { ArrowDown, ArrowUp } from './icons';
import { VIZ, useTheme } from './theme';
import { More } from './ui';

const ROW = 30;
/**
 * Last time over today, set by set. The set being filled in stands in a frame and moves with the dial, so you see what
 * beats last time before you log it. A tap opens today's sets, to put one right.
 */
export function LastTime({ last, done, live, at, ex, unit, onPress, doneLabel }: {
  last: { day: string; sets: DoneSet[][] }; done: DoneSet[][]; /** The set on the dial, or null when there is none. */ live: DoneSet[] | null; /** Its place. */ at: number;
  ex: Exercise; unit: Unit; onPress?: () => void; /** What the tap opens, for screen readers. */ doneLabel?: string;
}) {
  const t = useTheme();
  const road = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const [xs, setXs] = useState<Record<number, number>>({});
  const x = xs[at];
  useEffect(() => { if (x !== undefined) road.current?.scrollTo({ x: Math.max(0, x - 90), animated: true }); }, [x]);
  const text = (s: DoneSet[]) => s.map(p => setText(p, unit, ex)).join(' + ');
  const n = Math.max(last.sets.length, done.length, live ? at + 1 : 0);
  const cols = Array.from({ length: n }, (_, i) => {
    const now = live && i === at ? live : done[i];
    return { was: last.sets[i], now, on: Boolean(live) && i === at, by: now && last.sets[i] ? versus(now, last.sets[i], ex.timed) : 0 };
  });
  const say = cols.map((c, i) => `Set ${i + 1}: last time ${c.was ? text(c.was) : 'none'}, ${c.on ? 'now on the dial' : 'today'} ${c.now ? `${text(c.now)}${c.was ? `, ${c.by > 0 ? 'better' : c.by < 0 ? 'less' : 'the same'}` : ''}` : 'not yet'}`).join('. ');
  const label = (s: string, bright?: boolean) => <Text numberOfLines={1} maxFontSizeMultiplier={1.1} style={{ height: ROW, lineHeight: ROW, color: bright ? t.text : t.muted, fontFamily: t.bold, fontSize: 13 }}>{s}</Text>;
  return (
    <View style={{ flexDirection: 'row', paddingLeft: 16, gap: 10 }}>
      <View importantForAccessibility="no-hide-descendants" style={{ paddingVertical: 4 }}>{label(fmtDateShort(last.day))}{label('Now', true)}</View>
      <ScrollView ref={road} horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingRight: 16 }} style={{ flex: 1 }}>
        <Pressable accessibilityRole={onPress ? 'button' : undefined} accessibilityLabel={`${say}${onPress ? `. ${doneLabel}` : ''}`} disabled={!onPress} onPress={onPress} style={{ flexDirection: 'row', gap: 4 }}>
          {cols.map((c, i) => (
            <View key={i} onLayout={e => { const left = e.nativeEvent.layout.x; setXs(all => (all[i] === left ? all : { ...all, [i]: left })); }} style={{ minWidth: 62, alignItems: 'center', paddingHorizontal: 8, paddingVertical: 2, borderWidth: 2, borderRadius: 12, borderColor: c.on ? t.accent : 'transparent' }}>
              <Text allowFontScaling={false} style={{ height: ROW, lineHeight: ROW, color: t.muted, fontFamily: t.num, fontSize: 19, includeFontPadding: false }}>{c.was ? text(c.was) : '–'}</Text>
              <View style={{ height: ROW, flexDirection: 'row', alignItems: 'center', gap: 3 }}>
                <Text allowFontScaling={false} style={{ color: c.now ? t.text : t.muted, fontFamily: t.num, fontSize: 19, includeFontPadding: false }}>{c.now ? text(c.now) : '–'}</Text>
                {c.by > 0 ? <ArrowUp size={14} color={VIZ.good} strokeWidth={3.5} /> : c.by < 0 ? <ArrowDown size={14} color={t.muted} strokeWidth={3.5} /> : null}
              </View>
            </View>
          ))}
        </Pressable>
      </ScrollView>
      {onPress ? <Pressable importantForAccessibility="no" accessible={false} onPress={onPress} hitSlop={8} style={{ justifyContent: 'center', paddingRight: 16 }}><More /></Pressable> : null}
    </View>
  );
}
