import React, { useEffect, useState } from 'react';
import { Animated, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import type { FitProfile } from '../../src/lib/fit-nutrition';
import { fmtWeight, fromKg, type Unit } from '../../src/lib/fit-units';
import { Big } from './fit-kit';
import { useReduceMotion } from './motion';
import { PLATE_BODY, STEEL, useTheme } from './theme';
import { More, Muted, TapCard } from './ui';
import { CalendarDays } from './icons';

const BELL = { w: 116, h: 134 };
const HANDLE = 'M29 58L23 27Q20 9 38 9H62Q80 9 77 27L71 58';
const BALL = 'M50 37C79 37 95 55 95 77C95 94 86 107 74 113H26C14 107 5 94 5 77C5 55 21 37 50 37Z';

/** A kettlebell with a weight on its face. `solid`: yours, in chalk. Dashed when there is no number yet. */
function Bell({ label, value, unit, solid }: { label: string; value: string | null; unit: Unit; solid?: boolean }) {
  const t = useTheme();
  const full = solid && value !== null;
  const body = full ? t.accent : value === null ? t.bg : PLATE_BODY;
  const edge = full ? t.accent : STEEL;
  const ink = full ? t.accentInk : t.text;
  const dash = value === null ? '5 5' : undefined;
  return (
    <View style={{ width: BELL.w, height: BELL.h }}>
      <Svg width={BELL.w} height={BELL.h} viewBox="0 0 100 115.5" style={{ position: 'absolute' }}>
        <Path d={HANDLE} fill="none" stroke={edge} strokeWidth={value === null ? 2 : 12} strokeLinejoin="round" strokeDasharray={dash} />
        {full || value === null ? null : <Path d={HANDLE} fill="none" stroke={PLATE_BODY} strokeWidth={8} strokeLinejoin="round" />}
        <Path d={BALL} fill={body} stroke={edge} strokeWidth={2} strokeDasharray={dash} />
      </Svg>
      <View style={{ position: 'absolute', left: 6, right: 6, top: BELL.h * 0.36, bottom: BELL.h * 0.06, alignItems: 'center', justifyContent: 'center' }}>
        <Text allowFontScaling={false} style={{ color: ink, fontFamily: t.bold, fontSize: 13 }}>{label}</Text>
        <Text allowFontScaling={false} numberOfLines={1} style={{ color: ink, fontFamily: t.num, fontSize: (value?.length ?? 0) > 4 ? 33 : 38, includeFontPadding: false, fontVariant: ['tabular-nums'] }}>{value ?? '–'}</Text>
        {value === null ? null : <Text allowFontScaling={false} style={{ color: ink, fontFamily: t.bold, fontSize: 13 }}>{unit}</Text>}
      </View>
    </View>
  );
}

const DROP = 20;
const TOP = 34;
/**
 * Now and target as two kettlebells on a balance. The heavier one hangs lower, by more the further apart they are, and
 * the beam comes level when you reach the target.
 */
export function Balance({ kg, perWeek, profile, unit, onPress }: { kg: number | null; /** Kilos the daily target really moves in a week. */ perWeek: number; profile: FitProfile | null; unit: Unit; onPress: () => void }) {
  const t = useTheme();
  const reduce = useReduceMotion();
  const [width, setWidth] = useState(0);
  const target = profile?.target_kg ?? null;
  const diff = target === null || kg === null ? 0 : target - kg;
  const left = Math.abs(fromKg(diff, unit));
  const both = target !== null && kg !== null;
  const done = both && (left < 0.05 || (profile?.goal === 'lose' && diff > 0) || (profile?.goal === 'gain' && diff < 0));
  const weeks = both && !done && profile && profile.goal !== 'maintain' && perWeek > 0.01 ? Math.ceil(Math.abs(diff) / perWeek) : null;
  // Below zero the left side hangs lower.
  const tilt = done || (kg === null && target === null) ? 0 : !both ? (kg === null ? 1 : -1) : Math.sign(diff) * Math.min(1, 0.35 + Math.abs(diff) / 14);

  const [swing] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (reduce) {
      swing.setValue(tilt);
      return;
    }
    // Loose, like a real beam finding its rest.
    const run = Animated.spring(swing, { toValue: tilt, stiffness: 46, damping: 5, mass: 1, useNativeDriver: true });
    run.start();
    return () => run.stop();
  }, [tilt, reduce, swing]);

  const w = Math.min(width, 440);
  const arm = Math.max(1, w / 2 - BELL.w / 2);
  const deg = (Math.asin(Math.min(1, DROP / arm)) * 180) / Math.PI;
  const range = { inputRange: [-2, 2], extrapolate: 'clamp' as const };
  const say = kg === null ? 'No weigh-in yet' : target === null ? `Now ${fmtWeight(kg, unit)} ${unit}. No target set` : `Now ${fmtWeight(kg, unit)} ${unit}, target ${fmtWeight(target, unit)} ${unit}. ${done ? 'Target reached' : `${left.toFixed(1)} ${unit} to ${diff < 0 ? 'take off' : 'load on'}${weeks === null ? '' : `, about ${weeks} ${weeks === 1 ? 'week' : 'weeks'}`}`}`;
  const height = TOP + 6 + BELL.h + DROP;
  const hang = (side: -1 | 1, bell: React.ReactNode) => (
    <Animated.View style={{ position: 'absolute', top: TOP, left: side < 0 ? 0 : w - BELL.w, width: BELL.w, alignItems: 'center', transform: [{ translateY: swing.interpolate({ ...range, outputRange: side < 0 ? [2 * DROP, -2 * DROP] : [-2 * DROP, 2 * DROP] }) }] }}>
      <View style={{ width: 4, height: 14, backgroundColor: STEEL }} />
      <View style={{ marginTop: -8 }}>{bell}</View>
    </Animated.View>
  );
  return (
    <TapCard label={`${say}. Change your goal`} onPress={onPress}>
      <View importantForAccessibility="no-hide-descendants" onLayout={e => setWidth(e.nativeEvent.layout.width)} style={{ height, alignItems: 'center' }}>
        {width ? (
          <View style={{ width: w, height }}>
            <Svg width={w} height={height} style={{ position: 'absolute' }}>
              {/* The stand, wider at the foot. */}
              <Path d={`M${w / 2 - 4} ${TOP}L${w / 2 - 8} ${height - 10}H${w / 2 + 8}L${w / 2 + 4} ${TOP}Z`} fill={STEEL} />
              <Path d={`M${w / 2 - 36} ${height}Q${w / 2 - 34} ${height - 12} ${w / 2 - 18} ${height - 12}H${w / 2 + 18}Q${w / 2 + 34} ${height - 12} ${w / 2 + 36} ${height}Z`} fill={STEEL} />
            </Svg>
            {hang(-1, <Bell solid label="Now" value={kg === null ? null : fmtWeight(kg, unit)} unit={unit} />)}
            {hang(1, <Bell label="Target" value={target === null ? null : fmtWeight(target, unit)} unit={unit} />)}
            <Animated.View style={{ position: 'absolute', top: TOP - 5, left: w / 2 - arm - 8, width: arm * 2 + 16, height: 10, borderRadius: 5, backgroundColor: STEEL, transform: [{ rotate: swing.interpolate({ ...range, outputRange: [`${-2 * deg}deg`, `${2 * deg}deg`] }) }] }} />
            <View style={{ position: 'absolute', top: TOP - 12, left: w / 2 - 12, width: 24, height: 24, borderRadius: 12, borderWidth: 5, borderColor: STEEL, backgroundColor: t.bg }} />
          </View>
        ) : null}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <View style={{ flexShrink: 1 }}>
          {!both ? <Muted>{kg === null ? 'No weigh-in yet' : 'No target yet'}</Muted> : done ? <Big size={24}>Target reached</Big> : <Big key={width} size={30} unit={`${unit} to ${diff < 0 ? 'take off' : 'load on'}`}>{left.toFixed(1)}</Big>}
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>{weeks === null ? null : <><CalendarDays size={16} color={t.muted} /><Muted>{` ~${weeks} ${weeks === 1 ? 'week' : 'weeks'}`}</Muted></>}<More /></View>
      </View>
    </TapCard>
  );
}
