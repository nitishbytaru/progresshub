import React, { useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import type { ChevronRight } from './icons';
import { PLATE_BODY, STEEL, useTheme } from './theme';

/** One end of the bar. `label` is what it does in full; `short` is the word on the plate. */
export type Plate = { Icon: typeof ChevronRight; label: string; short: string; onPress: () => void };

function PlateBtn({ plate: { Icon, label, short, onPress }, size }: { plate: Plate; size: number }) {
  const t = useTheme();
  const small = size < 60;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} hitSlop={4} style={({ pressed }) => ({ width: size, height: size, alignItems: 'center', justifyContent: 'center', transform: [{ scale: pressed ? 0.94 : 1 }] })}>
      <Svg width={size} height={size} viewBox="0 0 64 64" style={{ position: 'absolute' }}>
        <Circle cx={32} cy={32} r={30.5} fill={PLATE_BODY} stroke={STEEL} strokeWidth={2.5} />
        <Circle cx={32} cy={32} r={25.5} fill="none" stroke="#000000" strokeWidth={2} />
      </Svg>
      <Icon size={small ? 20 : 19} color={t.text} strokeWidth={2.4} />
      {small ? null : <Text allowFontScaling={false} numberOfLines={1} style={{ color: t.text, fontFamily: t.bold, fontSize: 11, lineHeight: 13 }}>{short}</Text>}
    </Pressable>
  );
}

function Shaft({ label, onPress, quiet, busy, tight }: { label: string; onPress: () => void; quiet?: boolean; busy?: boolean; tight: boolean }) {
  const t = useTheme();
  const ink = quiet ? t.text : t.accentInk;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ busy: Boolean(busy) }} disabled={busy} onPress={onPress} android_ripple={{ color: 'rgba(127,127,127,0.35)' }} style={{ flex: 1, minHeight: 54, borderRadius: 14, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', paddingHorizontal: tight ? 4 : 10, backgroundColor: quiet ? t.bg : t.accent, borderWidth: 2, borderColor: quiet ? STEEL : t.accent }}>
      {busy ? <ActivityIndicator color={ink} /> : <Text maxFontSizeMultiplier={1.4} style={{ color: ink, fontFamily: t.bold, fontSize: tight ? 15 : 17, textAlign: 'center' }}>{label}</Text>}
    </Pressable>
  );
}

/**
 * Every action of a workout screen on one barbell: the main one is the bar, the others are the plates on its ends. So
 * buttons never pile up on each other. An end without a plate shows the bare sleeve.
 */
export function LoadBar({ label, onPress, quiet, busy, left, right }: { label: string; onPress: () => void; /** Not the thing to do next. */ quiet?: boolean; busy?: boolean; left?: Plate; right?: Plate }) {
  const [wide, setWide] = useState(360);
  const tight = wide < 280;
  const size = tight ? 48 : 64;
  const steel = (w: number, end?: 'left' | 'right') => <View style={{ width: w, height: 10, backgroundColor: STEEL, borderTopLeftRadius: end === 'left' ? 3 : 0, borderBottomLeftRadius: end === 'left' ? 3 : 0, borderTopRightRadius: end === 'right' ? 3 : 0, borderBottomRightRadius: end === 'right' ? 3 : 0 }} />;
  return (
    <View onLayout={e => setWide(e.nativeEvent.layout.width)} style={{ flexDirection: 'row', alignItems: 'center', minHeight: size, width: '100%', maxWidth: 560, alignSelf: 'center' }}>
      {steel(5, 'left')}
      {left ? <><PlateBtn plate={left} size={size} />{steel(5)}</> : null}
      <Shaft label={label} onPress={onPress} quiet={quiet} busy={busy} tight={tight} />
      {right ? <>{steel(5)}<PlateBtn plate={right} size={size} /></> : null}
      {steel(5, 'right')}
    </View>
  );
}
