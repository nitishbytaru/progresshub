import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, PanResponder, Pressable, Text, TextInput, View } from 'react-native';
import Svg, { G, Path, Rect, Text as SvgText } from 'react-native-svg';
import type { Mood, WeightVerdict } from '../../src/lib/fit-mascot';
import type { Unit } from '../../src/lib/fit-units';
import { Dumbo } from './dumbo';
import { Big, Stamp, Tap, toneColor, type GoalDir } from './fit-kit';
import { Minus, Moon, Plus } from './icons';
import { useReduceMotion } from './motion';
import { useTheme } from './theme';
import { IconBtn } from './ui';

/** The steps along the top. Each bar fills with what has really been entered; the open one is outlined. */
export function StepBar({ steps, at, onGo }: { steps: { name: string; fill: number }[]; at: number; onGo: (i: number) => void }) {
  const t = useTheme();
  return (
    <View accessibilityRole="tablist" style={{ flexDirection: 'row', gap: 8, paddingHorizontal: 16 }}>
      {steps.map(({ name, fill }, i) => (
        <Pressable key={name} accessibilityRole="tab" accessibilityLabel={`${name}, ${fill >= 1 ? 'done' : fill > 0 ? `${Math.round(fill * 100)}% done` : 'not filled in'}`} accessibilityState={{ selected: i === at }} onPress={() => onGo(i)} style={{ flex: 1, minHeight: 48, justifyContent: 'center', gap: 5 }}>
          <View style={{ padding: 2, borderRadius: 8, borderWidth: 2, borderColor: i === at ? t.accent : 'transparent' }}>
            <View style={{ height: 8, borderRadius: 4, overflow: 'hidden', backgroundColor: t.track }}><Fill to={Math.min(1, fill)} /></View>
          </View>
          <Text maxFontSizeMultiplier={1.2} numberOfLines={1} style={{ color: i === at ? t.text : t.muted, fontFamily: t.bold, fontSize: 12, textAlign: 'center' }}>{name}</Text>
        </Pressable>
      ))}
    </View>
  );
}

function Fill({ to }: { to: number }) {
  const t = useTheme();
  const reduce = useReduceMotion();
  const [width, setWidth] = useState(0);
  const [v] = useState(() => new Animated.Value(to));
  useEffect(() => {
    const run = Animated.timing(v, { toValue: to, duration: reduce ? 0 : 420, easing: Easing.bezier(0.16, 1, 0.3, 1), useNativeDriver: true });
    run.start();
    return () => run.stop();
  }, [to, reduce, v]);
  return (
    <View style={{ height: 8 }} onLayout={e => setWidth(e.nativeEvent.layout.width)}>
      <Animated.View style={{ width, height: 8, borderRadius: 4, backgroundColor: t.accent, transform: [{ translateX: v.interpolate({ inputRange: [0, 1], outputRange: [-width - 1, 0] }) }] }} />
    </View>
  );
}

/** Dumbo and what he says. Large while a question is asked, beside the table once there are sets to fill in. */
export function DumboSays({ mood, tint, text, small }: { mood: Mood; tint?: string; text: string; small: boolean }) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: small ? 'row' : 'column', alignItems: 'center', gap: small ? 14 : 8, paddingHorizontal: 16, paddingTop: small ? 6 : 10 }}>
      <Dumbo key={small ? 's' : 'l'} mood={mood} tint={tint} size={small ? 84 : 164} />
      <View accessibilityLiveRegion="polite" style={{ minHeight: 44, justifyContent: 'center', flexShrink: 1 }}>
        <View style={{ borderWidth: 1, borderColor: t.line, borderRadius: 16, paddingHorizontal: 16, paddingVertical: 9 }}>
          <Text maxFontSizeMultiplier={1.3} style={{ color: t.text, fontFamily: t.bold, fontSize: small ? 14 : 16, lineHeight: small ? 19 : 22, textAlign: small ? 'left' : 'center' }}>{text}</Text>
        </View>
      </View>
    </View>
  );
}

/** Gym or rest: two big plates. Picking one moves on by itself. */
export function GymStep({ gym, gymDay, onPick }: { gym: boolean | null; gymDay: number; onPick: (g: boolean) => void }) {
  const t = useTheme();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel="Gym or rest day" style={{ flexDirection: 'row', gap: 12 }}>
      {[
        { v: true, label: 'Gym', sub: `Gym day ${gymDay}` },
        { v: false, label: 'Rest', sub: 'No gym today' },
      ].map(({ v, label, sub }) => {
        const on = gym === v;
        const ink = on ? t.accentInk : t.text;
        return (
          <Tap key={label} on={on} label={`${label}. ${sub}`} onPress={() => onPick(v)} style={{ flex: 1, height: 156 }}>
            <View style={{ flex: 1, justifyContent: 'space-between', padding: 16, borderRadius: 24, borderWidth: 1, borderColor: on ? t.accent : t.line, backgroundColor: on ? t.accent : 'transparent' }}>
              {v ? (
                <Svg width={36} height={36} viewBox="0 0 32 32">
                  {[6, 13, 20].map((x, i) => <Rect key={x} x={x} y={4 + i * 2} width={5} height={24 - i * 4} rx={1.5} fill={ink} opacity={1 - i * 0.25} />)}
                  <Rect x={2} y={15} width={28} height={2} rx={1} fill={ink} />
                </Svg>
              ) : (
                <Moon size={34} color={ink} />
              )}
              <View style={{ gap: 2 }}>
                <Stamp size={30} color={ink}>{label}</Stamp>
                <Text maxFontSizeMultiplier={1.2} style={{ color: on ? ink : t.muted, fontFamily: t.body, fontSize: 14 }}>{sub}</Text>
              </View>
            </View>
          </Tap>
        );
      })}
    </View>
  );
}

const TICK = 9;
/** A scale's dial: drag it sideways and the ruler rolls under the needle in 0.1 steps. */
function Dial({ value, unit, min, max, onChange }: { value: number; unit: Unit; min: number; max: number; onChange: (v: number) => void }) {
  const t = useTheme();
  const at = Math.round(value * 10);
  const [width, setWidth] = useState(0);
  // Where the finger has the ruler between two marks; null follows the value.
  const [pos, setPos] = useState<number | null>(null);
  const live = useRef({ at, onChange, min, max, from: at });
  live.current = { ...live.current, at, onChange, min, max };
  const [pan] = useState(() =>
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_e, g) => Math.abs(g.dx) > 4 && Math.abs(g.dx) > Math.abs(g.dy),
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => {
        live.current.from = live.current.at;
      },
      onPanResponderMove: (_e, g) => {
        const { from, min: lo, max: hi } = live.current;
        const next = Math.min(hi * 10, Math.max(lo * 10, from - g.dx / TICK));
        setPos(next);
        if (Math.round(next) !== live.current.at) live.current.onChange(Math.round(next) / 10);
      },
      onPanResponderRelease: () => setPos(null),
      onPanResponderTerminate: () => setPos(null),
    }),
  );
  const p = pos ?? at;
  const reach = Math.ceil(width / TICK / 2) + 1;
  const marks = Array.from({ length: reach * 2 + 1 }, (_, i) => Math.round(p) + i - reach);
  const x = (m: number) => width / 2 + (m - p) * TICK;
  const lines = (keep: (m: number) => boolean, h: number) => marks.filter(keep).map(m => `M${x(m).toFixed(1)} 80v${-h}`).join('');
  return (
    <View
      {...pan.panHandlers}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel="Scale"
      accessibilityValue={{ text: `${value.toFixed(1)} ${unit}` }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={e => onChange(Math.min(max, Math.max(min, (at + (e.nativeEvent.actionName === 'increment' ? 1 : -1)) / 10)))}
      onLayout={e => setWidth(e.nativeEvent.layout.width)}
      style={{ flex: 1, height: 82, overflow: 'hidden', borderRadius: 16, borderWidth: 1, borderColor: t.line }}>
      {width ? (
        <Svg width={width} height={80}>
          <Path d={lines(m => m % 5 !== 0, 12)} stroke={t.muted} strokeOpacity={0.6} strokeWidth={1} />
          <Path d={lines(m => m % 5 === 0 && m % 10 !== 0, 20)} stroke={t.muted} strokeWidth={1} />
          <Path d={lines(m => m % 10 === 0, 32)} stroke={t.text} strokeWidth={1.5} />
          <G>
            {marks.filter(m => m % 10 === 0).map(m => <SvgText key={m} x={x(m)} y={36} fill={t.muted} fontFamily={t.num} fontSize={16} textAnchor="middle">{String(m / 10)}</SvgText>)}
          </G>
          <Rect x={width / 2 - 2} y={8} width={4} height={64} rx={2} fill={t.accent} />
        </Svg>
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
/** The scale: a big number that can be typed, the dial under it, and the verdict once you weigh in. */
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
  const good = verdict === 'toward';
  const move = (d: number) => onValue(Math.min(max, Math.max(min, Math.round(value * 10 + d) / 10)));
  return (
    <View style={{ alignItems: 'center', gap: 14 }}>
      <Animated.View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, transform: [{ scale: bounce }] }}>
        <TextInput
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
        <View accessibilityRole="radiogroup" accessibilityLabel="Weight unit" style={{ overflow: 'hidden', borderRadius: 12, borderWidth: 1, borderColor: t.line }}>
          {(['kg', 'lb'] as const).map(u => (
            <Pressable key={u} accessibilityRole="radio" accessibilityState={{ checked: unit === u }} accessibilityLabel={u} onPress={() => onUnit(u)} style={{ width: 52, height: 48, alignItems: 'center', justifyContent: 'center', backgroundColor: unit === u ? t.accent : 'transparent' }}>
              <Text maxFontSizeMultiplier={1.2} style={{ color: unit === u ? t.accentInk : t.muted, fontFamily: t.bold, fontSize: 14 }}>{u}</Text>
            </Pressable>
          ))}
        </View>
      </Animated.View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'stretch' }}>
        <IconBtn label={`0.1 ${unit} less`} onPress={() => move(-1)}><Minus size={22} color={t.text} /></IconBtn>
        <Dial value={value} unit={unit} min={min} max={max} onChange={onValue} />
        <IconBtn label={`0.1 ${unit} more`} onPress={() => move(1)}><Plus size={22} color={t.text} /></IconBtn>
      </View>
      <View accessibilityLiveRegion="polite" style={{ minHeight: 46, justifyContent: 'center' }}>
        {revealed && delta !== null && since ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 16, paddingVertical: 7, borderRadius: 24, borderWidth: 1, borderColor: good ? t.accent : t.line, backgroundColor: good ? t.accent : 'transparent' }}>
            {/* On the chalk pill the arrow is ink: green on chalk can't be read. */}
            <Text maxFontSizeMultiplier={1.2} style={{ color: good ? t.accentInk : toneColor(delta, dir), fontSize: 16 }}>{delta > 0 ? '▲' : delta < 0 ? '▼' : '='}</Text>
            <Big size={24} color={good ? t.accentInk : t.text}>{`${Math.abs(delta).toFixed(1)} ${unit}`}</Big>
            <Text maxFontSizeMultiplier={1.2} style={{ color: good ? t.accentInk : t.muted, fontFamily: t.body, fontSize: 14 }}>{`since ${since}`}</Text>
          </View>
        ) : null}
      </View>
    </View>
  );
}
