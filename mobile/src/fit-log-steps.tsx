import React, { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type ScrollViewInstance } from 'react-native';
import Svg, { G, Path, Rect, Text as SvgText } from 'react-native-svg';
import type { WeightVerdict } from '../../src/lib/fit-verdict';
import type { Unit } from '../../src/lib/fit-units';
import { Big, toneColor, type GoalDir } from './fit-kit';
import { ArrowLeftRight, Minus, Plus } from './icons';
import { useReduceMotion } from './motion';
import { useTheme } from './theme';
import { Btn, IconBtn } from './ui';

const TICK = 9;
/** The ruler's height. Top to bottom: the last weigh-in's day, the numbers, the marks, the coloured stretch. */
const TALL = 112;
/** A scale's dial: scroll it sideways, or flick it, and the ruler rolls under the needle and stops on a 0.1 mark. The last weigh-in is marked on it, the way from there to now coloured. */
function Dial({ value, unit, min, max, last, onChange }: { value: number; unit: Unit; min: number; max: number; last: { at: number; day: string; tone: string } | null; onChange: (v: number) => void }) {
  const t = useTheme();
  const at = Math.round(value * 10);
  const lo = Math.ceil(min * 10);
  const hi = Math.floor(max * 10);
  const [width, setWidth] = useState(0);
  // Where the finger or a flick has the ruler, between two marks; null follows the value.
  const [pos, setPos] = useState<number | null>(null);
  const view = useRef<ScrollViewInstance>(null);
  // Only a finger may change the weight: the ruler also scrolls by itself after − + and typing.
  const byHand = useRef(false);
  const rest = useRef<ReturnType<typeof setTimeout> | null>(null);
  const wait = () => { if (rest.current) clearTimeout(rest.current); rest.current = null; };
  const line = () => view.current?.scrollTo({ x: (at - lo) * TICK, animated: false });
  const stop = () => { wait(); byHand.current = false; setPos(null); line(); };
  useEffect(() => { if (!byHand.current) line(); }, [at, lo, width]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => wait, []);
  const roll = (x: number) => {
    if (!byHand.current) return;
    const next = Math.min(hi, Math.max(lo, lo + x / TICK));
    setPos(next);
    if (Math.round(next) !== at) onChange(Math.round(next) / 10);
  };
  const p = pos ?? at;
  const reach = Math.ceil(width / TICK / 2) + 1;
  const marks = Array.from({ length: reach * 2 + 1 }, (_, i) => Math.round(p) + i - reach);
  const x = (m: number) => width / 2 + (m - p) * TICK;
  // Off the ruler, the last weigh-in waits at its edge.
  const was = last ? Math.min(width - 1, Math.max(1, x(last.at * 10))) : null;
  const lines = (keep: (m: number) => boolean, h: number) => marks.filter(keep).map(m => `M${x(m).toFixed(1)} ${TALL - 10}v${-h}`).join('');
  return (
    <View
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel="Scale"
      accessibilityValue={{ text: `${value.toFixed(1)} ${unit}` }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={e => onChange(Math.min(max, Math.max(min, (at + (e.nativeEvent.actionName === 'increment' ? 1 : -1)) / 10)))}
      onLayout={e => setWidth(e.nativeEvent.layout.width)}
      style={{ flex: 1, height: TALL + 2, overflow: 'hidden', borderRadius: 16, borderWidth: 1, borderColor: t.line }}>
      {width ? (
        <Svg width={width} height={TALL}>
          <Path d={lines(m => m % 5 !== 0, 12)} stroke={t.muted} strokeOpacity={0.6} strokeWidth={1} />
          <Path d={lines(m => m % 5 === 0 && m % 10 !== 0, 20)} stroke={t.muted} strokeWidth={1} />
          <Path d={lines(m => m % 10 === 0, 32)} stroke={t.text} strokeWidth={1.5} />
          <G>
            {marks.filter(m => m % 10 === 0).map(m => <SvgText key={m} x={x(m)} y={52} fill={t.muted} fontFamily={t.num} fontSize={16} textAnchor="middle">{String(m / 10)}</SvgText>)}
          </G>
          {was === null || !last ? null : (
            <>
              <Path d={`M${was.toFixed(1)} ${TALL - 4}H${(width / 2).toFixed(1)}`} stroke={last.tone} strokeWidth={8} />
              <Path d={`M${was.toFixed(1)} 26V${TALL}`} stroke={last.tone} strokeWidth={2} strokeDasharray="4 4" />
              <SvgText x={Math.min(width - 8, Math.max(8, was))} y={18} fill={t.muted} fontFamily={t.bold} fontSize={13} textAnchor={was < 60 ? 'start' : was > width - 60 ? 'end' : 'middle'}>{last.day}</SvgText>
            </>
          )}
          <Rect x={width / 2 - 2} y={60} width={4} height={TALL - 60} rx={2} fill={t.accent} />
        </Svg>
      ) : null}
      {/* The phone's own scrolling, over a ruler that draws only the marks in sight. */}
      {width ? (
        <ScrollView
          ref={view}
          horizontal
          nestedScrollEnabled
          keyboardShouldPersistTaps="handled"
          showsHorizontalScrollIndicator={false}
          overScrollMode="never"
          snapToInterval={TICK}
          decelerationRate="fast"
          contentOffset={{ x: (at - lo) * TICK, y: 0 }}
          scrollEventThrottle={16}
          onScrollBeginDrag={() => { wait(); byHand.current = true; }}
          onScroll={e => roll(e.nativeEvent.contentOffset.x)}
          onScrollEndDrag={() => { rest.current = setTimeout(stop, 150); }}
          onMomentumScrollBegin={wait}
          onMomentumScrollEnd={stop}
          style={StyleSheet.absoluteFill}>
          <View style={{ width: (hi - lo) * TICK + width, height: TALL }} />
        </ScrollView>
      ) : null}
    </View>
  );
}

type ScaleProps = {
  text: string;
  value: number;
  unit: Unit;
  min: number;
  max: number;
  revealed: boolean;
  verdict: WeightVerdict;
  /** Change since the last weigh-in in this unit, and the day it was. */
  delta: number | null;
  since: string | null;
  dir: GoalDir;
  onText: (s: string) => void;
  onValue: (v: number) => void;
  onUnit: (u: Unit) => void;
  onEnter: () => void;
};
/** The scale: a big number that can be typed, the ruler under it, then the change beside the button that saves. */
export function ScaleStep({ text, value, unit, min, max, revealed, verdict, delta, since, dir, onText, onValue, onUnit, onEnter }: ScaleProps) {
  const t = useTheme();
  const reduce = useReduceMotion();
  const [bounce] = useState(() => new Animated.Value(1));
  useEffect(() => {
    if (!revealed || reduce) return;
    bounce.setValue(verdict === 'away' ? 0.9 : 1.08);
    const run = Animated.spring(bounce, { toValue: 1, stiffness: 220, damping: 9, mass: 1, useNativeDriver: true });
    run.start();
    return () => run.stop();
  }, [revealed, reduce, verdict, bounce]);
  const other: Unit = unit === 'kg' ? 'lb' : 'kg';
  const move = (d: number) => onValue(Math.min(max, Math.max(min, Math.round(value * 10 + d) / 10)));
  return (
    <View style={{ alignItems: 'center', gap: 14 }}>
      <Animated.View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, transform: [{ scale: bounce }] }}>
        <TextInput disableFullscreenUI
          accessibilityLabel={`Body weight in ${unit}`}
          value={text}
          placeholder="0.0"
          placeholderTextColor={t.muted}
          keyboardType="decimal-pad"
          returnKeyType="done"
          selectTextOnFocus
          selectionColor={t.muted}
          cursorColor={t.accent}
          maxFontSizeMultiplier={1.1}
          onSubmitEditing={onEnter}
          onChangeText={v => onText(v.replace(/[^\d.,]/g, '').slice(0, 6))}
          style={{ minWidth: 190, padding: 0, textAlign: 'center', color: t.text, fontFamily: t.num, fontSize: 88, includeFontPadding: false, fontVariant: ['tabular-nums'] }}
        />
        <Pressable accessibilityRole="button" accessibilityLabel={`Unit: ${unit}. Change to ${other}`} onPress={() => onUnit(other)} android_ripple={{ color: t.soft }} style={{ minWidth: 72, height: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderRadius: 24, borderWidth: 1, borderColor: t.line, overflow: 'hidden' }}>
          <Text maxFontSizeMultiplier={1.2} style={{ color: t.text, fontFamily: t.bold, fontSize: 16 }}>{unit}</Text>
          <ArrowLeftRight size={14} color={t.muted} />
        </Pressable>
      </Animated.View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'stretch' }}>
        <IconBtn label={`0.1 ${unit} less`} onPress={() => move(-1)}><Minus size={22} color={t.text} /></IconBtn>
        <Dial value={value} unit={unit} min={min} max={max} last={delta && since ? { at: value - delta, day: since, tone: toneColor(delta, dir) } : null} onChange={onValue} />
        <IconBtn label={`0.1 ${unit} more`} onPress={() => move(1)}><Plus size={22} color={t.text} /></IconBtn>
      </View>
      {/* The change beside the button, never on top of it. */}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16, alignSelf: 'stretch', marginTop: 8 }}>
        {delta !== null && since ? (
          <View accessible accessibilityLiveRegion="polite" accessibilityLabel={`${delta > 0 ? 'Up' : delta < 0 ? 'Down' : 'No change:'} ${Math.abs(delta).toFixed(1)} ${unit} since ${since}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minWidth: 104 }}>
            <Text maxFontSizeMultiplier={1.2} style={{ color: toneColor(delta, dir), fontSize: 18 }}>{delta > 0 ? '▲' : delta < 0 ? '▼' : '='}</Text>
            <Big size={34} unit={unit}>{Math.abs(delta).toFixed(1)}</Big>
          </View>
        ) : null}
        <View style={{ flex: 1 }}><Btn label="Weigh in" onPress={onEnter} /></View>
      </View>
    </View>
  );
}
