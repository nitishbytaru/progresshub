import React, { useEffect, useState } from 'react';
import { Animated, Easing, Text, View } from 'react-native';
import Svg, { Circle, Defs, Path, Text as SvgText, TextPath } from 'react-native-svg';
import { muscleLabel, type Muscle } from '../../src/lib/fit-units';
import { PLATE } from './fit-kit';
import { useReduceMotion } from './motion';
import { STEEL, useTheme } from './theme';
import { Muted } from './ui';

const GROOVE = 'rgba(0,0,0,0.28)';
/** Baselines for the stamps: over the hub, and under it running the other way so both read upright. */
const OVER = 'M34 100A66 66 0 0 1 166 100';
const UNDER = 'M18.5 100A81.5 81.5 0 0 0 181.5 100';
/** Midway between the rim and the wider hole a number sits in. */
const OVER_WIDE = 'M37 100A63 63 0 0 1 163 100';
const UNDER_WIDE = 'M14.5 100A85.5 85.5 0 0 0 185.5 100';
const BOLTS = [0, 1, 2, 3, 4, 5].map(i => (i * Math.PI) / 3 + Math.PI / 6);

/**
 * The next session as a bumper plate seen from the front, stamped around its rim like a real one. It rolls in from the
 * right and stops with its stamps upright. No muscle yet: an empty steel rim. `hung`: on a rack's peg, which fills its hole.
 */
export function NextPlate({ muscle, stamps, size, hung, type = 23, hub, delay = 0 }: { muscle: Muscle | null; /** Over and under the hub. */ stamps?: [string, string] | null; size: number; hung?: boolean; /** The stamps' size, on a plate 200 wide. */ type?: number; /** A number in a wide open hole, instead of the steel hub. */ hub?: string; delay?: number }) {
  const t = useTheme();
  const reduce = useReduceMotion();
  const [roll] = useState(() => new Animated.Value(1));
  useEffect(() => {
    if (reduce) {
      roll.setValue(0);
      return;
    }
    const run = Animated.timing(roll, { toValue: 0, duration: 1000, delay, easing: Easing.out(Easing.exp), useNativeDriver: true });
    run.start();
    return () => run.stop();
  }, [roll, reduce, delay]);
  const from = size * 1.5;
  // As far as a wheel this size turns over that distance.
  const turn = `${Math.round((from / (size / 2)) * (180 / Math.PI))}deg`;
  return (
    <Animated.View
      style={{
        width: size,
        height: size,
        transform: [{ translateX: roll.interpolate({ inputRange: [0, 1], outputRange: [0, from] }) }, { rotate: roll.interpolate({ inputRange: [0, 1], outputRange: ['0deg', turn] }) }],
      }}>
      <Svg width={size} height={size} viewBox="0 0 200 200">
        <Defs>
          <Path id="next-over" d={hub === undefined ? OVER : OVER_WIDE} />
          <Path id="next-under" d={hub === undefined ? UNDER : UNDER_WIDE} />
        </Defs>
        <Circle cx={100} cy={100} r={muscle ? 98 : 96} fill={muscle ? PLATE[muscle].fill : t.bg} stroke={STEEL} strokeWidth={muscle ? 0 : 4} />
        {muscle ? (
          <>
            <Circle cx={100} cy={100} r={94} fill="none" stroke={GROOVE} strokeWidth={8} />
            <Circle cx={100} cy={100} r={51} fill="none" stroke={GROOVE} strokeWidth={5} />
          </>
        ) : null}
        {/* The steel hub, its bolts and the hole for the bar. */}
        {hub === undefined ? (
          <>
            <Circle cx={100} cy={100} r={44} fill={STEEL} />
            <Circle cx={100} cy={100} r={41} fill="none" stroke={GROOVE} strokeWidth={2} />
            {BOLTS.map(a => <Circle key={a} cx={100 + 31.5 * Math.sin(a)} cy={100 - 31.5 * Math.cos(a)} r={3.6} fill="rgba(0,0,0,0.55)" />)}
            <Circle cx={100} cy={100} r={20} fill={hung ? '#d5dade' : t.bg} stroke={hung ? 'rgba(0,0,0,0.55)' : GROOVE} strokeWidth={6} />
          </>
        ) : (
          <>
            <Circle cx={100} cy={100} r={55} fill={t.bg} stroke={STEEL} strokeWidth={6} />
            <SvgText x={100} y={124} fill={t.text} fontFamily={t.num} fontSize={68} textAnchor="middle">{hub}</SvgText>
          </>
        )}
        {stamps?.map((s, i) => (
          <SvgText key={i} fill={muscle ? PLATE[muscle].ink : t.text} fontFamily={t.display} fontSize={Math.min(type, 175 / (s.length * 0.47))} letterSpacing={i ? 2 : 0.6} textAnchor="middle">
            <TextPath href={i ? '#next-under' : '#next-over'} startOffset="50%">{s.toUpperCase()}</TextPath>
          </SvgText>
        ))}
      </Svg>
    </Animated.View>
  );
}

/** Two muscles or more: a plate for each, hung down a rack's steel upright, its name big beside it and how long it has rested. */
export function NextRack({ items, wide }: { items: { muscle: Muscle; rested: string }[]; wide: boolean }) {
  const t = useTheme();
  const [width, setWidth] = useState(0);
  const size = items.length > 3 ? 60 : wide ? 92 : 76;
  const longest = Math.max(...items.map(m => muscleLabel(m.muscle).length));
  // One size for every name, small enough for the longest.
  const type = Math.min(wide ? 56 : 48, size * 0.62, (width - size - 16) / (longest * 0.52));
  return (
    <View onLayout={e => setWidth(e.nativeEvent.layout.width)} style={{ gap: 8, paddingVertical: 8 }}>
      <View style={{ position: 'absolute', left: size / 2 - 9, top: 0, bottom: 0, width: 18, borderRadius: 3, backgroundColor: t.track, alignItems: 'center', justifyContent: 'space-evenly' }}>
        {Array.from({ length: items.length * 5 }, (_, i) => <View key={i} style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: t.bg }} />)}
      </View>
      {width ? items.map(({ muscle, rested }, i) => (
        <View key={muscle} style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
          <NextPlate muscle={muscle} size={size} hung delay={i * 110} />
          <View style={{ flex: 1 }}>
            <Text numberOfLines={1} allowFontScaling={false} style={{ color: t.text, fontFamily: t.display, fontSize: type, lineHeight: type * 1.05, includeFontPadding: false, textTransform: 'uppercase' }}>{muscleLabel(muscle)}</Text>
            <Muted lines={1}>{rested}</Muted>
          </View>
        </View>
      )) : null}
    </View>
  );
}
